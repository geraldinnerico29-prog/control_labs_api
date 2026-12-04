import { Router } from 'express';
import { loanusuarios } from '../controllers/loan.usuarios';
import { authenticate, authorize } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate, authorize('ADMIN'));
router.get('/', loanusuarios.getregisteredusers);
router.get('/search', loanusuarios.getregisteredusers);
router.post('/', loanusuarios.createusers);
router.patch('/:id/accept', loanusuarios.patchuserupdated);
router.get('/:id', loanusuarios.getusersById);
router.patch('/:id', loanusuarios.patchuserupdated);
router.delete('/:id', loanusuarios.deactivate);

export default router;
