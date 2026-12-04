import { invalid, optional, requiredText, uuid } from './catalog-input';

function dateOnly(value: unknown, field: string): Date {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return invalid(field + ' debe usar el formato AAAA-MM-DD.');
  }
  const date = new Date(value + 'T00:00:00.000Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value || value.startsWith('0000-')) {
    return invalid(field + ' debe ser una fecha de calendario válida.');
  }
  return date;
}

export function loanSearchFilters(query: Record<string, unknown>) {
  const roomId = optional(query.roomId, (value) => uuid(value, 'roomId'));
  const room = optional(query.room, (value) => requiredText(value, 'room', 100));
  const start = optional(query.startDate, (value) => dateOnly(value, 'startDate'));
  const end = optional(query.endDate, (value) => dateOnly(value, 'endDate'));
  if (start && end && start > end) {
    invalid('startDate debe ser anterior o igual a endDate.');
  }
  if (end) {
    end.setUTCDate(end.getUTCDate() + 1);
  }
  return { roomId, room, createdFrom: start, createdBefore: end };
}
