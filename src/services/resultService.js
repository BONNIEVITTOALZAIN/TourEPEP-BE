import { supabase } from '../utils/supabase.js';
import { logger } from '../utils/logger.js';
import { calculatePoints } from '../utils/points.js';
import { generateFileHash } from '../utils/hash.js';
import { analyzeScreenshot } from './visionService.js';

export class ResultService {
  /**
   * Upload screenshot, analyze with AI, and create result
   */
  async uploadAndProcess({ matchId, file, userId }) {
    // 1. Check for duplicate image using hash
    const imageHash = generateFileHash(file.buffer);

    const { data: existingResult } = await supabase
      .from('results')
      .select('id')
      .eq('image_hash', imageHash)
      .limit(1)
      .single();

    if (existingResult) {
      throw new Error('Screenshot ini sudah pernah diupload sebelumnya (duplikat terdeteksi)');
    }

    // 2. Fetch all registered teams
    const { data: teamsList, error: teamsError } = await supabase
      .from('teams')
      .select('id, name');
      
    if (teamsError || !teamsList || teamsList.length === 0) {
      throw new Error('Gagal mengambil daftar tim atau belum ada tim yang terdaftar');
    }

    // 3. Upload image to Supabase Storage
    const fileName = `screenshots/${Date.now()}_${file.originalname}`;
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('tournament')
      .upload(fileName, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (uploadError) {
      logger.error('Failed to upload screenshot', { error: uploadError.message });
      throw new Error(`Gagal mengupload screenshot: ${uploadError.message}`);
    }

    const { data: { publicUrl } } = supabase.storage
      .from('tournament')
      .getPublicUrl(uploadData.path);

    // 4. Analyze with AI Vision
    const aiResults = await analyzeScreenshot(file.buffer, file.mimetype, teamsList);
    
    if (!aiResults || aiResults.length === 0) {
      throw new Error('AI tidak dapat mendeteksi satupun tim dalam screenshot ini');
    }

    const savedResults = [];

    // 5. Process and insert results for each detected team
    for (const aiResult of aiResults) {
      // Check if result already exists for this team+match combo
      const { data: existingCombo } = await supabase
        .from('results')
        .select('id')
        .eq('team_id', aiResult.team_id)
        .eq('match_id', matchId)
        .single();

      if (existingCombo) {
        logger.warn('Skipping existing team result', { teamId: aiResult.team_id, matchId });
        continue;
      }

      // Calculate points
      const points = calculatePoints(aiResult.placement, aiResult.kills);

      // Save result to database
      const { data: result, error: insertError } = await supabase
        .from('results')
        .insert({
          team_id: aiResult.team_id,
          match_id: matchId,
          placement: aiResult.placement,
          kills: aiResult.kills,
          placement_points: points.placementPoints,
          kill_points: points.killPoints,
          total_points: points.totalPoints,
          confidence: aiResult.confidence,
          image_url: publicUrl,
          image_hash: imageHash,
        })
        .select(`
          *,
          teams:team_id (id, name, logo),
          matches:match_id (id, match_number)
        `)
        .single();

      if (insertError) {
        logger.error('Failed to save result for a team', { error: insertError.message, teamId: aiResult.team_id });
        continue;
      }

      savedResults.push(result);

      // Create audit log
      await this.createAuditLog({
        userId,
        action: 'UPLOAD_RESULT_BATCH',
        resultId: result.id,
        aiResult,
        finalResult: {
          placement: aiResult.placement,
          kills: aiResult.kills,
          totalPoints: points.totalPoints,
        },
      });
    }

    return {
      matchId,
      processedCount: savedResults.length,
      detectedCount: aiResults.length,
      results: savedResults,
      imageUrl: publicUrl,
    };
  }

  /**
   * Correct/update a result (admin override)
   */
  async correctResult({ resultId, placement, kills, userId }) {
    const points = calculatePoints(placement, kills);

    const { data: oldResult } = await supabase
      .from('results')
      .select('*')
      .eq('id', resultId)
      .single();

    const { data, error } = await supabase
      .from('results')
      .update({
        placement,
        kills,
        placement_points: points.placementPoints,
        kill_points: points.killPoints,
        total_points: points.totalPoints,
      })
      .eq('id', resultId)
      .select(`
        *,
        teams:team_id (id, name, logo),
        matches:match_id (id, match_number)
      `)
      .single();

    if (error) {
      logger.error('Failed to correct result', { error: error.message });
      throw new Error(`Gagal mengoreksi hasil: ${error.message}`);
    }

    // Audit log for correction
    await this.createAuditLog({
      userId,
      action: 'CORRECT_RESULT',
      resultId,
      aiResult: {
        placement: oldResult?.placement,
        kills: oldResult?.kills,
        confidence: oldResult?.confidence,
      },
      finalResult: {
        placement,
        kills,
        totalPoints: points.totalPoints,
      },
    });

    return data;
  }

  /**
   * Get all results with filters
   */
  async getAll({ teamId, matchId, startDate, endDate } = {}) {
    let query = supabase
      .from('results')
      .select(`
        *,
        teams:team_id (id, name, logo, captain),
        matches:match_id (id, match_number)
      `)
      .order('created_at', { ascending: false });

    if (teamId) query = query.eq('team_id', teamId);
    if (matchId) query = query.eq('match_id', matchId);
    if (startDate) query = query.gte('created_at', startDate);
    if (endDate) query = query.lte('created_at', endDate);

    const { data, error } = await query;

    if (error) {
      logger.error('Failed to fetch results', { error: error.message });
      throw new Error(`Gagal mengambil data hasil: ${error.message}`);
    }

    return data;
  }

  /**
   * Delete a result
   */
  async delete(id) {
    const { error } = await supabase
      .from('results')
      .delete()
      .eq('id', id);

    if (error) {
      logger.error('Failed to delete result', { error: error.message, id });
      throw new Error(`Gagal menghapus hasil: ${error.message}`);
    }

    return true;
  }

  /**
   * Get leaderboard
   */
  async getLeaderboard() {
    const { data: results, error } = await supabase
      .from('results')
      .select(`
        team_id,
        kills,
        total_points,
        match_id,
        teams:team_id (id, name, logo, captain)
      `);

    if (error) {
      logger.error('Failed to fetch leaderboard', { error: error.message });
      throw new Error(`Gagal mengambil leaderboard: ${error.message}`);
    }

    // Aggregate per team
    const teamMap = {};
    for (const row of results) {
      const tid = row.team_id;
      if (!teamMap[tid]) {
        teamMap[tid] = {
          team: row.teams,
          total_kills: 0,
          total_points: 0,
          match_count: 0,
          match_ids: new Set(),
        };
      }
      teamMap[tid].total_kills += row.kills || 0;
      teamMap[tid].total_points += row.total_points || 0;
      teamMap[tid].match_ids.add(row.match_id);
    }

    // Convert to sorted array
    const leaderboard = Object.values(teamMap)
      .map((entry) => ({
        ...entry,
        match_count: entry.match_ids.size,
        match_ids: undefined,
      }))
      .sort((a, b) => {
        if (b.total_points !== a.total_points) return b.total_points - a.total_points;
        return b.total_kills - a.total_kills;
      })
      .map((entry, index) => ({
        rank: index + 1,
        ...entry,
      }));

    return leaderboard;
  }

  /**
   * Get dashboard stats
   */
  async getDashboardStats() {
    const [
      { count: totalTeams },
      { count: totalMatches },
      { data: results },
    ] = await Promise.all([
      supabase.from('teams').select('*', { count: 'exact', head: true }),
      supabase.from('matches').select('*', { count: 'exact', head: true }),
      supabase.from('results').select('kills, total_points'),
    ]);

    const totalKills = results?.reduce((sum, r) => sum + (r.kills || 0), 0) || 0;
    const totalPoints = results?.reduce((sum, r) => sum + (r.total_points || 0), 0) || 0;

    return {
      totalTeams: totalTeams || 0,
      totalMatches: totalMatches || 0,
      totalKills,
      totalPoints,
    };
  }

  /**
   * Create audit log entry
   */
  async createAuditLog({ userId, action, resultId, aiResult, finalResult }) {
    try {
      await supabase.from('audit_logs').insert({
        user_id: userId,
        action,
        result_id: resultId,
        ai_result: aiResult,
        final_result: finalResult,
      });
    } catch (error) {
      logger.error('Failed to create audit log', { error: error.message });
      // Don't throw - audit log failure shouldn't break the main flow
    }
  }
}

export const resultService = new ResultService();
