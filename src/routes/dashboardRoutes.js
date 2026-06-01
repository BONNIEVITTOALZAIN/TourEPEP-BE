import { Router } from 'express';
import { resultController } from '../controllers/resultController.js';

const router = Router();

router.get('/stats', resultController.getDashboardStats.bind(resultController));

export default router;
