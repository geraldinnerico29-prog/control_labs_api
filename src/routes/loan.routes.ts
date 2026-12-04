import { Router } from 'express';
import { LoanController } from '../controllers/loan.controller';
import {
  validateLoanIdParameter,
  validateLoanPayload
} from '../middlewares/validateLoan.middleware';
import { authenticate, authorize } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate);
router.post('/', authorize('GUARDA'), validateLoanPayload, LoanController.createLoan);
router.get(
  ['/search', '/history'],
  authorize('ADMIN', 'GUARDA', 'INSTRUCTOR'),
  LoanController.getLoansByFilter
);
router.get(
  '/:id',
  authorize('ADMIN', 'GUARDA', 'INSTRUCTOR'),
  validateLoanIdParameter,
  LoanController.getLoanById
);
router.put(
  '/:id/accept',
  authorize('INSTRUCTOR'),
  validateLoanIdParameter,
  LoanController.acceptLoanInventory
);


export default router;
