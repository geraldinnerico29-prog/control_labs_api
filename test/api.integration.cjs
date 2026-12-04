const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const test = require('node:test');

test('ControlLabs: catálogos, validación, persistencia y autorización', async (t) => {
  const app = require('../dist/src/app').default;
  const { prisma } = require('../dist/src/db/prisma');
  const { hashPassword } = require('../dist/src/services/password.service');
  const server = app.listen(0, '127.0.0.1');
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await prisma.$disconnect();
  });
  await once(server, 'listening');
  const root = 'http://127.0.0.1:' + server.address().port;
  const suffix = randomUUID().slice(0, 8);
  const password = randomUUID();
  const adminEmail = 'admin-' + suffix + '@example.test';
  await prisma.user.create({
    data: { email: adminEmail, nombre: 'Admin de prueba', rol: 'ADMIN', passwordHash: await hashPassword(password) }
  });

  async function request(method, path, status, { token, body, raw } = {}) {
    const response = await fetch(root + path, {
      method,
      headers: {
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(body !== undefined || raw !== undefined ? { 'Content-Type': 'application/json' } : {})
      },
      body: raw ?? (body === undefined ? undefined : JSON.stringify(body))
    });
    const json = response.status === 204 ? undefined : await response.json();
    assert.equal(response.status, status, JSON.stringify(json));
    return json;
  }

  const call = (method, path, status, options) => request(method, '/api/v1' + path, status, options);
  const login = async (email, expected = 200, candidate = password) =>
    (await call('POST', '/auth/login', expected, { body: { email, password: candidate } })).data?.accessToken;
  await call('GET', '/health', 200);
  await call('GET', '/usuarios', 401);
  const adminToken = await login(adminEmail);
  const createUser = async (rol, label) => {
    const email = label + '-' + suffix + '@example.test';
    const body = { nombre: label, rol, email, password };
    const user = (await call('POST', '/usuarios', 201, { token: adminToken, body })).data;
    assert.equal(user.email, email);
    assert.ok(!('passwordHash' in user));
    return user;
  };

  const guard = await createUser('GUARDA', 'guarda');
  const instructor = await createUser('INSTRUCTOR', 'instructor');
  const other = await createUser('INSTRUCTOR', 'otro');
  const guardToken = await login(guard.email);
  const instructorToken = await login(instructor.email);
  const otherToken = await login(other.email);
  await call('GET', '/usuarios', 403, { token: guardToken });
  await call('GET', '/usuarios/' + guard.id, 200, { token: adminToken });
  await call('GET', '/usuarios', 200, { token: adminToken });
  const alternatePassword = randomUUID();
  await call('PATCH', '/usuarios/' + other.id, 200, {
    token: adminToken, body: { password: alternatePassword }
  });
  await login(other.email, 401);
  await login(other.email, 200, alternatePassword);
  await call('POST', '/usuarios', 409, {
    token: adminToken, body: { nombre: 'Duplicado', rol: 'GUARDA', email: guard.email, password }
  });

  const roomBody = { nombre: 'Sala ' + suffix, bloque: 'Pruebas', capacidadPcs: 10 };
  const { data: room } = await call('POST', '/ambientes', 201, { token: adminToken, body: roomBody });
  const { data: destination } = await call('POST', '/ambientes', 201, {
    token: adminToken, body: { ...roomBody, nombre: 'Destino ' + suffix }
  });
  const { data: patchedRoom } = await call('PATCH', '/ambientes/' + room.id, 200, {
    token: adminToken, body: { capacidadPcs: 18 }
  });
  assert.equal(patchedRoom.bloque, roomBody.bloque);
  assert.equal(patchedRoom.capacidadPcs, 18);
  await call('PATCH', '/ambientes/' + room.id, 400, { token: adminToken, body: {} });
  await call('GET', '/ambientes?estado=OPERATIVO', 200, { token: guardToken });

  const equipmentBody = {
    roomId: room.id, placaSena: 'P-' + suffix, codigoActivo: 'A-' + suffix, tipo: 'COMPUTADOR'
  };
  const { data: equipment } = await call('POST', '/equipos', 201, { token: adminToken, body: equipmentBody });
  await call('POST', '/equipos', 400, {
    token: adminToken,
    body: { ...equipmentBody, roomId: randomUUID(), placaSena: 'PX-' + suffix, codigoActivo: 'AX-' + suffix }
  });
  const { data: equipmentList } = await call('GET', '/equipos?roomId=' + room.id, 200, { token: guardToken });
  assert.ok(equipmentList.some(({ id }) => id === equipment.id));
  const { data: moved } = await call('PATCH', '/equipos/' + equipment.id, 200, {
    token: adminToken, body: { estado: 'MANTENIMIENTO', roomId: destination.id }
  });
  assert.equal(moved.roomId, destination.id);

  const { data: metricsBefore } = await call('GET', '/dashboard/metrics', 200, { token: adminToken });
  const report = { descripcion: 'Revisión pendiente', prioridad: 'ALTA' };
  const { data: incident } = await call('POST', '/novedades', 201, {
    token: guardToken, body: { ...report, equipmentId: equipment.id }
  });
  assert.equal(incident.reportedBy, guard.id);
  const { data: roomIncident } = await call('POST', '/novedades', 201, {
    token: guardToken, body: { ...report, roomId: destination.id }
  });
  await call('POST', '/novedades', 400, {
    token: guardToken, body: { ...report, equipmentId: equipment.id, roomId: room.id }
  });
  const { data: incidentList } = await call('GET', '/novedades?roomId=' + destination.id, 200, { token: guardToken });
  assert.deepEqual(new Set(incidentList.map(({ id }) => id)), new Set([incident.id, roomIncident.id]));
  await call('PATCH', '/novedades/' + incident.id, 403, { token: guardToken, body: { estado: 'RESUELTA' } });
  await call('PATCH', '/novedades/' + incident.id, 200, { token: adminToken, body: { estado: 'EN_PROCESO' } });
  await call('PATCH', '/novedades/' + incident.id, 200, { token: adminToken, body: { estado: 'RESUELTA' } });
  const { data: metricsAfter } = await call('GET', '/dashboard/metrics', 200, { token: adminToken });
  assert.equal(metricsAfter.novedadesCriticasSinResolver, metricsBefore.novedadesCriticasSinResolver + 1);

  const loanBody = { roomId: room.id, instructorId: instructor.id, numeroPc: 3 };
  await call('POST', '/loans', 401, { body: loanBody });
  await call('POST', '/loans', 400, { token: guardToken, body: { ...loanBody, numeroPc: '3' } });
  await call('POST', '/loans', 400, { token: guardToken, body: { ...loanBody, numeroPc: 0 } });
  await call('POST', '/loans', 400, { token: guardToken, body: { roomId: room.id, numeroPc: 3 } });
  assert.deepEqual((await call('GET', '/loans/search?roomId=' + room.id, 200, { token: guardToken })).data, []);
  await call('POST', '/loans', 400, { token: guardToken, raw: '{' });
  const { data: loan } = await call('POST', '/loans', 201, { token: guardToken, body: loanBody });
  assert.equal(loan.guardaId, guard.id);
  const day = loan.createdAt.slice(0, 10);
  const { data: history } = await call('GET', '/loans/history?room=' + suffix + '&startDate=' + day + '&endDate=' + day, 200, {
    token: instructorToken
  });
  assert.deepEqual(history.map(({ id }) => id), [loan.id]);
  await call('GET', '/loans/history?endDate=2026-02-30', 400, { token: adminToken });
  await call('GET', '/loans/abc', 400, { token: instructorToken });
  await call('GET', '/loans/9223372036854775807', 404, { token: instructorToken });
  const acceptPath = '/loans/' + loan.id + '/accept';
  await call('PUT', acceptPath, 403, { token: guardToken });
  await call('PUT', acceptPath, 403, { token: otherToken });
  const { data: accepted } = await call('PUT', acceptPath, 200, { token: instructorToken });
  assert.equal(accepted.estado, 'APROBADO_Y_FIRMADO');
  await call('PUT', acceptPath, 409, { token: instructorToken });
  await prisma.$disconnect();
  assert.equal((await call('GET', '/loans/' + loan.id, 200, { token: instructorToken })).data.estado, accepted.estado);

  await call('DELETE', '/usuarios/' + other.id, 204, { token: adminToken });
  assert.equal((await call('GET', '/usuarios/' + other.id, 200, { token: adminToken })).data.activo, false);
  await login(other.email, 401, alternatePassword);
  if (process.env.NODE_ENV !== 'production') {
    const error = await request('GET', '/__test/error', 500);
    assert.equal(error.status, 'error');
    assert.ok(!JSON.stringify(error).includes('Error de prueba'));
    assert.ok(!('stack' in error));
  }
});
