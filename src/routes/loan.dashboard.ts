import { Router } from 'express';
import { loandashboard } from '../controllers/loan.dashboard';
import { authenticate, authorize } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate, authorize('ADMIN'));
router.get('/', loandashboard.getResumenDashboard);
router.get('/resumen', loandashboard.getResumenDashboard);
router.get('/metrics', loandashboard.getResumenDashboard);
router.get('/stats', loandashboard.getResumenDashboard);

export default router;
