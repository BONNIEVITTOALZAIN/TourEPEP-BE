import { Router } from 'express';
import { teamController } from '../controllers/teamController.js';
import { upload } from '../middlewares/upload.js';
import { validate } from '../middlewares/errorHandler.js';
import { createTeamSchema, updateTeamSchema } from '../validators/schemas.js';

const router = Router();

router.post('/', upload.single('logo'), (req, res, next) => {
  // Parse JSON fields from multipart form data
  try {
    if (typeof req.body.name === 'string') {
      const parsed = createTeamSchema.parse({
        name: req.body.name,
        captain: req.body.captain,
      });
      req.body = parsed;
    }
    next();
  } catch (error) {
    next(error);
  }
}, teamController.create.bind(teamController));

router.get('/', teamController.getAll.bind(teamController));

router.get('/:id', teamController.getById.bind(teamController));

router.put('/:id', upload.single('logo'), (req, res, next) => {
  try {
    const parsed = updateTeamSchema.parse({
      name: req.body.name || undefined,
      captain: req.body.captain || undefined,
    });
    req.body = parsed;
    next();
  } catch (error) {
    next(error);
  }
}, teamController.update.bind(teamController));

router.delete('/:id', teamController.delete.bind(teamController));

export default router;
