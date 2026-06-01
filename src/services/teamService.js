import { supabase } from '../utils/supabase.js';
import { logger } from '../utils/logger.js';

export class TeamService {
  /**
   * Create a new team
   */
  async create({ name, captain, logoUrl }) {
    const { data, error } = await supabase
      .from('teams')
      .insert({ name, captain, logo: logoUrl || null })
      .select()
      .single();

    if (error) {
      logger.error('Failed to create team', { error: error.message });
      throw new Error(`Gagal membuat tim: ${error.message}`);
    }

    return data;
  }

  /**
   * Get all teams with their aggregated stats
   */
  async getAll() {
    const { data: teams, error } = await supabase
      .from('teams')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      logger.error('Failed to fetch teams', { error: error.message });
      throw new Error(`Gagal mengambil data tim: ${error.message}`);
    }

    // Get aggregated stats for each team
    const { data: stats, error: statsError } = await supabase
      .from('results')
      .select('team_id, kills, total_points');

    if (statsError) {
      logger.error('Failed to fetch team stats', { error: statsError.message });
      throw new Error(`Gagal mengambil statistik tim: ${statsError.message}`);
    }

    // Aggregate stats per team
    const statsMap = {};
    if (stats) {
      for (const row of stats) {
        if (!statsMap[row.team_id]) {
          statsMap[row.team_id] = { totalKills: 0, totalPoints: 0 };
        }
        statsMap[row.team_id].totalKills += row.kills || 0;
        statsMap[row.team_id].totalPoints += row.total_points || 0;
      }
    }

    return teams.map((team) => ({
      ...team,
      total_kills: statsMap[team.id]?.totalKills || 0,
      total_points: statsMap[team.id]?.totalPoints || 0,
    }));
  }

  /**
   * Get a single team by ID
   */
  async getById(id) {
    const { data, error } = await supabase
      .from('teams')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      logger.error('Failed to fetch team', { error: error.message, id });
      throw new Error(`Tim tidak ditemukan`);
    }

    return data;
  }

  /**
   * Update a team
   */
  async update(id, updates) {
    const { data, error } = await supabase
      .from('teams')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      logger.error('Failed to update team', { error: error.message, id });
      throw new Error(`Gagal mengupdate tim: ${error.message}`);
    }

    return data;
  }

  /**
   * Delete a team
   */
  async delete(id) {
    const { error } = await supabase
      .from('teams')
      .delete()
      .eq('id', id);

    if (error) {
      logger.error('Failed to delete team', { error: error.message, id });
      throw new Error(`Gagal menghapus tim: ${error.message}`);
    }

    return true;
  }

  /**
   * Upload team logo to Supabase Storage
   */
  async uploadLogo(file) {
    const fileName = `logos/${Date.now()}_${file.originalname}`;
    const { data, error } = await supabase.storage
      .from('tournament')
      .upload(fileName, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (error) {
      logger.error('Failed to upload logo', { error: error.message });
      throw new Error(`Gagal mengupload logo: ${error.message}`);
    }

    const { data: { publicUrl } } = supabase.storage
      .from('tournament')
      .getPublicUrl(data.path);

    return publicUrl;
  }
}

export const teamService = new TeamService();
