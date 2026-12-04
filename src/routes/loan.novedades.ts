import { Router } from 'express';
import { loannovedades } from '../controllers/loan.novedades';
import { authenticate, authorize } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate);
router.get('/', loannovedades.getNovedades);
router.get('/search', loannovedades.getNovedades);
router.get('/:id', loannovedades.getNovedadById);
router.post('/', loannovedades.createNovedad);
router.patch('/:id', authorize('ADMIN'), loannovedades.patchEstadoNovedad);
router.patch('/:id/estado', authorize('ADMIN'), loannovedades.patchEstadoNovedad);

export default router;
