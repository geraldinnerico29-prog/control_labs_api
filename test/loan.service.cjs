const assert = require('node:assert/strict');
const test = require('node:test');
const { LoanService } = require('../dist/src/services/loan.service');

class InMemoryLoanRepository {
  records = new Map();

  async isActiveInstructor(id) {
    return id === 'instructor';
  }

  async create(input) {
    const loan = {
      ...input,
      id: String(this.records.size + 1),
      estado: 'PENDIENTE_APROBACION',
      createdAt: new Date().toISOString(),
      acceptedAt: null
    };
    this.records.set(loan.id, loan);
    return loan;
  }

  async findAll({ roomId } = {}) {
    return [...this.records.values()].filter((loan) => !roomId || loan.roomId === roomId);
  }

  async findById(id) {
    return this.records.get(id) ?? null;
  }

  async updateStatus(id, expected, estado) {
    const current = this.records.get(id);
    if (current?.estado !== expected) return null;
    const updated = { ...current, estado, acceptedAt: new Date().toISOString() };
    this.records.set(id, updated);
    return updated;
  }
}

test('Sesión 4: el servicio admite un repositorio en memoria y controla la aceptación', async () => {
  const service = new LoanService(new InMemoryLoanRepository());
  const input = { roomId: 'sala', instructorId: 'instructor', guardaId: 'guarda', numeroPc: 1 };
  await assert.rejects(service.createLoan({ ...input, instructorId: 'desconocido' }), { code: 'VALIDATION_ERROR' });
  assert.deepEqual(await service.getLoans(), []);
  const loan = await service.createLoan(input);
  assert.equal(loan.estado, 'PENDIENTE_APROBACION');
  assert.deepEqual(await service.getLoans({ roomId: 'otra' }), []);
  assert.deepEqual(await service.getLoans({ roomId: 'sala' }), [loan]);
  await assert.rejects(service.getLoanDetail('999'), { code: 'NOT_FOUND' });
  await assert.rejects(service.acceptLoan(loan.id, 'otro'), { code: 'FORBIDDEN' });
  assert.equal((await service.acceptLoan(loan.id, 'instructor')).estado, 'APROBADO_Y_FIRMADO');
  await assert.rejects(service.acceptLoan(loan.id, 'instructor'), { code: 'CONFLICT' });
  assert.deepEqual(await new LoanService(new InMemoryLoanRepository()).getLoans(), []);
});
