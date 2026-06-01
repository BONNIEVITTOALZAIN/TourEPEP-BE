import { resultService } from '../services/resultService.js';
import { logger } from '../utils/logger.js';

export class ResultController {
  async upload(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'Screenshot wajib diupload',
        });
      }

      const { team_id, match_id } = req.body;

      const result = await resultService.uploadAndProcess({
        matchId: match_id,
        file: req.file,
        userId: req.user?.id || 'system',
      });

      logger.info('Result uploaded and processed', { processedCount: result.processedCount });

      res.status(201).json({
        success: true,
        message: 'Hasil berhasil diproses',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async correct(req, res, next) {
    try {
      const { placement, kills } = req.body;

      const result = await resultService.correctResult({
        resultId: req.params.id,
        placement,
        kills,
        userId: req.user?.id || 'system',
      });

      logger.info('Result corrected', { resultId: result.id });

      res.json({
        success: true,
        message: 'Hasil berhasil dikoreksi',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAll(req, res, next) {
    try {
      const { team_id, match_id, start_date, end_date } = req.query;

      const results = await resultService.getAll({
        teamId: team_id,
        matchId: match_id,
        startDate: start_date,
        endDate: end_date,
      });

      res.json({
        success: true,
        data: results,
      });
    } catch (error) {
      next(error);
    }
  }

  async delete(req, res, next) {
    try {
      await resultService.delete(req.params.id);
      logger.info('Result deleted', { resultId: req.params.id });

      res.json({
        success: true,
        message: 'Hasil berhasil dihapus',
      });
    } catch (error) {
      next(error);
    }
  }

  async getLeaderboard(req, res, next) {
    try {
      const leaderboard = await resultService.getLeaderboard();
      res.json({
        success: true,
        data: leaderboard,
      });
    } catch (error) {
      next(error);
    }
  }

  async getDashboardStats(req, res, next) {
    try {
      const stats = await resultService.getDashboardStats();
      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const resultController = new ResultController();
