import { Request, Response } from 'express';
import { DomainError } from '../errors/domain.error';
import {
  choice, fields, invalid, isPositiveBigInt, optional, requiredText, uuid
} from '../middlewares/catalog-input';
import { incidents } from '../repositories/prisma-catalog.repository';

const states = ['PENDIENTE', 'EN_PROCESO', 'RESUELTA'] as const;
const priorities = ['BAJA', 'MEDIA', 'ALTA'] as const;
const status = (value: unknown) => choice(value, 'estado', states);
const priority = (value: unknown) => choice(value, 'prioridad', priorities);
const equipmentId = (value: unknown) => uuid(value, 'equipmentId');
const roomId = (value: unknown) => uuid(value, 'roomId');
const incidentId = (id: string) => isPositiveBigInt(id)
  ? BigInt(id)
  : invalid('El identificador de la novedad debe ser un entero positivo.');

export const loannovedades = {
  async getNovedades(req: Request, res: Response) {
    const roomFilter = optional(req.query.roomId, roomId);
    const data = await incidents.list({
      estado: optional(req.query.estado, status),
      prioridad: optional(req.query.prioridad, priority),
      equipmentId: optional(req.query.equipmentId, equipmentId),
      OR: roomFilter ? [{ roomId: roomFilter }, { equipment: { roomId: roomFilter } }] : undefined
    });
    res.json({ success: true, data });
  },

  async getNovedadById(req: Request<{ id: string }>, res: Response) {
    res.json({ success: true, data: await incidents.find(incidentId(req.params.id)) });
  },

  async createNovedad(req: Request, res: Response) {
    if (!req.user) {
      throw new DomainError('UNAUTHORIZED', 'Debes iniciar sesión para continuar.');
    }
    const body = fields(req.body, ['equipmentId', 'roomId', 'descripcion', 'prioridad']);
    if ((body.equipmentId === undefined) === (body.roomId === undefined)) {
      invalid('Indica exactamente uno de equipmentId o roomId.');
    }
    const data = await incidents.create({
      equipmentId: optional(body.equipmentId, equipmentId),
      roomId: optional(body.roomId, roomId),
      descripcion: requiredText(body.descripcion, 'descripcion', 4000),
      prioridad: priority(body.prioridad),
      reportedBy: req.user.id
    });
    res.status(201).json({ success: true, data });
  },

  async patchEstadoNovedad(req: Request<{ id: string }>, res: Response) {
    const body = fields(req.body, ['estado']);
    const data = await incidents.update(incidentId(req.params.id), status(body.estado));
    res.json({ success: true, data });
  }
};
