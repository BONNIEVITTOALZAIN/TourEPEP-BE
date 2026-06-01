import { Router } from 'express';
import { resultController } from '../controllers/resultController.js';
import { upload } from '../middlewares/upload.js';
import { validate } from '../middlewares/errorHandler.js';
import { uploadResultSchema, correctionSchema } from '../validators/schemas.js';

const router = Router();

router.post(
  '/upload',
  upload.single('screenshot'),
  (req, res, next) => {
    try {
      const parsed = uploadResultSchema.parse({
        match_id: req.body.match_id,
      });
      req.body = { ...req.body, ...parsed };
      next();
    } catch (error) {
      next(error);
    }
  },
  resultController.upload.bind(resultController)
);

router.put('/:id/correct', validate(correctionSchema), resultController.correct.bind(resultController));
router.get('/', resultController.getAll.bind(resultController));
router.delete('/:id', resultController.delete.bind(resultController));

export default router;
