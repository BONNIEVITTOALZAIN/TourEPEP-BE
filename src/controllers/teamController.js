import { teamService } from '../services/teamService.js';
import { logger } from '../utils/logger.js';

export class TeamController {
  async create(req, res, next) {
    try {
      const { name, captain } = req.body;
      let logoUrl = null;

      if (req.file) {
        logoUrl = await teamService.uploadLogo(req.file);
      }

      const team = await teamService.create({ name, captain, logoUrl });
      logger.info('Team created', { teamId: team.id, name });

      res.status(201).json({
        success: true,
        message: 'Tim berhasil dibuat',
        data: team,
      });
    } catch (error) {
      next(error);
    }
  }

  async getAll(req, res, next) {
    try {
      const teams = await teamService.getAll();
      res.json({
        success: true,
        data: teams,
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const team = await teamService.getById(req.params.id);
      res.json({
        success: true,
        data: team,
      });
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const updates = { ...req.body };

      if (req.file) {
        updates.logo = await teamService.uploadLogo(req.file);
      }

      const team = await teamService.update(req.params.id, updates);
      logger.info('Team updated', { teamId: team.id });

      res.json({
        success: true,
        message: 'Tim berhasil diupdate',
        data: team,
      });
    } catch (error) {
      next(error);
    }
  }

  async delete(req, res, next) {
    try {
      await teamService.delete(req.params.id);
      logger.info('Team deleted', { teamId: req.params.id });

      res.json({
        success: true,
        message: 'Tim berhasil dihapus',
      });
    } catch (error) {
      next(error);
    }
  }
}

export const teamController = new TeamController();
