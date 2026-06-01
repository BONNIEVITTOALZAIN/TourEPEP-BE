import { supabase } from '../utils/supabase.js';
import { logger } from '../utils/logger.js';

export class MatchService {
  /**
   * Create a new match
   */
  async create({ match_number }) {
    // Check for duplicate match number
    const { data: existing } = await supabase
      .from('matches')
      .select('id')
      .eq('match_number', match_number)
      .single();

    if (existing) {
      throw new Error(`Match ${match_number} sudah ada`);
    }

    const { data, error } = await supabase
      .from('matches')
      .insert({ match_number })
      .select()
      .single();

    if (error) {
      logger.error('Failed to create match', { error: error.message });
      throw new Error(`Gagal membuat match: ${error.message}`);
    }

    return data;
  }

  /**
   * Get all matches
   */
  async getAll() {
    const { data, error } = await supabase
      .from('matches')
      .select('*')
      .order('match_number', { ascending: true });

    if (error) {
      logger.error('Failed to fetch matches', { error: error.message });
      throw new Error(`Gagal mengambil data match: ${error.message}`);
    }

    return data;
  }

  /**
   * Get a single match by ID
   */
  async getById(id) {
    const { data, error } = await supabase
      .from('matches')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      logger.error('Failed to fetch match', { error: error.message, id });
      throw new Error(`Match tidak ditemukan`);
    }

    return data;
  }

  /**
   * Update a match
   */
  async update(id, updates) {
    if (updates.match_number) {
      const { data: existing } = await supabase
        .from('matches')
        .select('id')
        .eq('match_number', updates.match_number)
        .neq('id', id)
        .single();

      if (existing) {
        throw new Error(`Match ${updates.match_number} sudah ada`);
      }
    }

    const { data, error } = await supabase
      .from('matches')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      logger.error('Failed to update match', { error: error.message, id });
      throw new Error(`Gagal mengupdate match: ${error.message}`);
    }

    return data;
  }

  /**
   * Delete a match
   */
  async delete(id) {
    const { error } = await supabase
      .from('matches')
      .delete()
      .eq('id', id);

    if (error) {
      logger.error('Failed to delete match', { error: error.message, id });
      throw new Error(`Gagal menghapus match: ${error.message}`);
    }

    return true;
  }
}

export const matchService = new MatchService();
