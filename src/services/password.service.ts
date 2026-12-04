import bcrypt from 'bcryptjs';
import { DomainError } from '../errors/domain.error';

export function hashPassword(password: unknown): Promise<string> {
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new DomainError('VALIDATION_ERROR', 'La contraseña debe tener al menos 8 caracteres y hasta 72 bytes.');
  }
  return bcrypt.hash(password, 12);
}
