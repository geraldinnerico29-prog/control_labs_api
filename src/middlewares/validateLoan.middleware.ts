import { Request, Response, NextFunction } from 'express';
import { ICreateLoanRequestDTO } from '../dtos/loan.dto';
import { isPositiveBigInt, isUuid } from './catalog-input';

const isCreateLoanDTO = (value: unknown): value is ICreateLoanRequestDTO => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const loan = value as Record<string, unknown>;
  const allowedFields = new Set([
    'roomId',
    'instructorId',
    'numeroPc'
  ]);
  return (
    Object.keys(loan).every((key) => allowedFields.has(key)) &&
    isUuid(loan.roomId) &&
    isUuid(loan.instructorId) &&
    typeof loan.numeroPc === 'number' &&
    Number.isInteger(loan.numeroPc) && loan.numeroPc > 0 && loan.numeroPc <= 2147483647
  );
};

export const validateLoanPayload = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const body: unknown = req.body;

  if (!isCreateLoanDTO(body)) {
    res.status(400).json({
      success: false,
      error: 'Datos del préstamo inválidos.'
    });
    return;
  }

  next();
};

export const validateLoanIdParameter = (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
): void => {
  const { id } = req.params;
  if (!isPositiveBigInt(id)) {
    res.status(400).json({
      success: false,
      code: 'VALIDATION_ERROR',
      error: 'El identificador del préstamo debe ser un entero positivo.'
    });
    return;
  }

  next();
};
