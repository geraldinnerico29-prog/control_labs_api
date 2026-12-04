import { Request, Response } from 'express';
import { choice, fields, optional, requiredText, uuid } from '../middlewares/catalog-input';
import { equipment } from '../repositories/prisma-catalog.repository';

const states = ['OPERATIVO', 'MANTENIMIENTO', 'FUERA_DE_SERVICIO'] as const;
const types = ['COMPUTADOR', 'MOUSE', 'TECLADO', 'CARGADOR', 'TELEVISOR', 'CONTROL_TV'] as const;
const status = (value: unknown) => choice(value, 'estado', states);
const room = (value: unknown) => uuid(value, 'roomId');

export const loanequipos = {
  async getEquipos(req: Request, res: Response) {
    const data = await equipment.list({
      roomId: optional(req.query.roomId ?? req.query.ambienteId, room),
      estado: optional(req.query.estado, status)
    });
    res.json({ success: true, data });
  },

  async getEquipoById(req: Request<{ id: string }>, res: Response) {
    res.json({ success: true, data: await equipment.find(uuid(req.params.id, 'id')) });
  },

  async createEquipo(req: Request, res: Response) {
    const body = fields(req.body, ['placaSena', 'codigoActivo', 'tipo', 'roomId', 'estado']);
    const data = await equipment.create({
      placaSena: requiredText(body.placaSena, 'placaSena', 50),
      codigoActivo: requiredText(body.codigoActivo, 'codigoActivo', 100),
      tipo: choice(body.tipo, 'tipo', types),
      roomId: room(body.roomId),
      estado: optional(body.estado, status)
    });
    res.status(201).json({ success: true, data });
  },

  async patchEstadoEquipo(req: Request<{ id: string }>, res: Response) {
    const body = fields(req.body, ['estado', 'roomId']);
    const data = await equipment.update(uuid(req.params.id, 'id'), {
      estado: optional(body.estado, status),
      roomId: optional(body.roomId, room)
    });
    res.json({ success: true, data });
  }
};
