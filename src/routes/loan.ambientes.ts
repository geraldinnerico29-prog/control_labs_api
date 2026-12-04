import { Router } from 'express';
import { Loanambientes } from '../controllers/loan.ambientes';
import { authenticate, authorize } from '../middlewares/auth.middleware';


const router = Router();

router.use(authenticate);
router.get('/', Loanambientes.getcontrolLabs);
router.get('/search', Loanambientes.getcontrolLabs);
router.get('/:id', Loanambientes.getById);
router.post('/', authorize('ADMIN'), Loanambientes.postcreatelabs);
router.patch('/:id', authorize('ADMIN'), Loanambientes.patchlabs);
router.patch('/:id/accept', authorize('ADMIN'), Loanambientes.patchlabs);

export default router;
