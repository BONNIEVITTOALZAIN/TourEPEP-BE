import { Router } from 'express';
import { resultController } from '../controllers/resultController.js';

const router = Router();

router.get('/', resultController.getLeaderboard.bind(resultController));

export default router;
