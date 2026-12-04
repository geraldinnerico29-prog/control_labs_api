import { Prisma } from '@prisma/client';
import { prisma } from '../db/prisma';
import { DomainError } from '../errors/domain.error';

async function write<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      switch (error.code) {
        case 'P2002':
          throw new DomainError('CONFLICT', 'Ya existe un registro con ese valor único.');
        case 'P2003':
          throw new DomainError('VALIDATION_ERROR', 'La referencia indicada no existe.');
        case 'P2025':
          throw new DomainError('NOT_FOUND', 'No se encontró el registro solicitado.');
      }
    }
    throw error;
  }
}

async function lookup<T>(run: PromiseLike<T | null>): Promise<T> {
  const record = await run;
  if (!record) {
    throw new DomainError('NOT_FOUND', 'No se encontró el registro solicitado.');
  }
  return record;
}

const userFields = {
  id: true, nombre: true, email: true, rol: true, activo: true, createdAt: true
} satisfies Prisma.UserSelect;

export const users = {
  list: () => prisma.user.findMany({ select: userFields, orderBy: { nombre: 'asc' } }),
  find: (id: string) => lookup(prisma.user.findUnique({ where: { id }, select: userFields })),
  create: (data: Prisma.UserCreateInput) =>
    write(() => prisma.user.create({ data, select: userFields })),
  update: (id: string, data: Prisma.UserUpdateInput) =>
    write(() => prisma.user.update({ where: { id }, data, select: userFields }))
};

export const rooms = {
  list: (where: Prisma.RoomWhereInput) => prisma.room.findMany({ where, orderBy: { nombre: 'asc' } }),
  find: (id: string) => lookup(prisma.room.findUnique({ where: { id } })),
  create: (data: Prisma.RoomCreateInput) => write(() => prisma.room.create({ data })),
  update: (id: string, data: Prisma.RoomUpdateInput) =>
    write(() => prisma.room.update({ where: { id }, data }))
};

export const equipment = {
  list: (where: Prisma.EquipmentWhereInput) =>
    prisma.equipment.findMany({ where, orderBy: { codigoActivo: 'asc' } }),
  find: (id: string) => lookup(prisma.equipment.findUnique({ where: { id } })),
  create: (data: Prisma.EquipmentUncheckedCreateInput) =>
    write(() => prisma.equipment.create({ data })),
  update: (id: string, data: Prisma.EquipmentUncheckedUpdateInput) =>
    write(() => prisma.equipment.update({ where: { id }, data }))
};

function serializeIncident<T extends { id: bigint }>(record: T) {
  return { ...record, id: record.id.toString() };
}

export const incidents = {
  list: async (where: Prisma.IncidentWhereInput) =>
    (await prisma.incident.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] }))
      .map(serializeIncident),
  find: async (id: bigint) =>
    serializeIncident(await lookup(prisma.incident.findUnique({ where: { id } }))),
  create: async (data: Prisma.IncidentUncheckedCreateInput) =>
    serializeIncident(await write(() => prisma.incident.create({ data }))),
  update: async (id: bigint, estado: string) =>
    serializeIncident(await write(() => prisma.incident.update({ where: { id }, data: { estado } })))
};

export async function getDashboardMetrics() {
  const [usuarios, ambientesActivos, equiposOperativos, novedadesCriticasSinResolver] =
    await prisma.$transaction([
      prisma.user.count(),
      prisma.room.count({ where: { estado: 'OPERATIVO' } }),
      prisma.equipment.count({ where: { estado: 'OPERATIVO' } }),
      prisma.incident.count({ where: { prioridad: 'ALTA', estado: { not: 'RESUELTA' } } })
    ], { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  return { usuarios, ambientesActivos, equiposOperativos, novedadesCriticasSinResolver };
}
