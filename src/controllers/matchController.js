import { matchService } from '../services/matchService.js';
import { logger } from '../utils/logger.js';

export class MatchController {
  async create(req, res, next) {
    try {
      const match = await matchService.create(req.body);
      logger.info('Match created', { matchId: match.id, matchNumber: match.match_number });

      res.status(201).json({
        success: true,
        message: 'Match berhasil dibuat',
        data: match,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAll(req, res, next) {
    try {
      const matches = await matchService.getAll();
      res.json({
        success: true,
        data: matches,
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const match = await matchService.getById(req.params.id);
      res.json({
        success: true,
        data: match,
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const match = await matchService.update(req.params.id, req.body);
      logger.info('Match updated', { matchId: match.id });

      res.json({
        success: true,
        message: 'Match berhasil diupdate',
        data: match,
      });
    } catch (error) {
      next(error);
    }
  }

  async delete(req, res, next) {
    try {
      await matchService.delete(req.params.id);
      logger.info('Match deleted', { matchId: req.params.id });

      res.json({
        success: true,
        message: 'Match berhasil dihapus',
      });
    } catch (error) {
      next(error);
    }
  }
}

export const matchController = new MatchController();
