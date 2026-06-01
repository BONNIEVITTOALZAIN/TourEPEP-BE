import { Router } from 'express';
import { matchController } from '../controllers/matchController.js';
import { validate } from '../middlewares/errorHandler.js';
import { createMatchSchema, updateMatchSchema } from '../validators/schemas.js';

const router = Router();

router.post('/', validate(createMatchSchema), matchController.create.bind(matchController));
router.get('/', matchController.getAll.bind(matchController));
router.get('/:id', matchController.getById.bind(matchController));
router.put('/:id', validate(updateMatchSchema), matchController.update.bind(matchController));
router.delete('/:id', matchController.delete.bind(matchController));

export default router;
