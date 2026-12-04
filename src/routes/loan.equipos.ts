import { Router } from 'express';
import { loanequipos } from '../controllers/loan.equipos';
import { authenticate, authorize } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate);
router.get('/', loanequipos.getEquipos);
router.get('/search', loanequipos.getEquipos);
router.get('/:id', loanequipos.getEquipoById);
router.post('/', authorize('ADMIN'), loanequipos.createEquipo);
router.patch('/:id', authorize('ADMIN'), loanequipos.patchEstadoEquipo);

export default router;
