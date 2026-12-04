import { DomainError } from '../errors/domain.error';

export const invalid = (message: string): never => {
  throw new DomainError('VALIDATION_ERROR', message);
};

export function fields(
  value: unknown,
  allowed: readonly string[]
): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return invalid('Envía un objeto JSON.');
  }
  const keys = Object.keys(value);
  if (keys.length === 0 || keys.some((key) => !allowed.includes(key))) {
    return invalid('Envía al menos un campo permitido, sin campos adicionales.');
  }
  return value as Record<string, unknown>;
}

export function requiredText(value: unknown, field: string, max: number): string {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
    return invalid(field + ' debe ser texto de 1 a ' + max + ' caracteres.');
  }
  return value.trim();
}

export function choice<T extends string>(
  value: unknown, field: string, options: readonly T[]
): T {
  const selected = options.find((option) => option === value);
  return selected ?? invalid(field + ' debe ser uno de: ' + options.join(', ') + '.');
}

export const isUuid = (value: unknown): value is string =>
  typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export const uuid = (value: unknown, field: string): string =>
  isUuid(value) ? value : invalid(field + ' debe ser un UUID válido.');

export const isPositiveBigInt = (id: string): boolean =>
  /^[1-9]\d*$/.test(id) && id.length <= 19 && BigInt(id) <= 9223372036854775807n;

export const integer = (value: unknown, field: string, minimum: number): number =>
  typeof value === 'number' && Number.isInteger(value) && value >= minimum && value <= 2147483647
    ? value
    : invalid(field + ' debe ser un entero válido mayor o igual a ' + minimum + '.');

export const optional = <T>(value: unknown, parse: (input: unknown) => T): T | undefined =>
  value === undefined ? undefined : parse(value);
