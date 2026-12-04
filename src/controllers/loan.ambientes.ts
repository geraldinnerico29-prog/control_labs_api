import { Request, Response } from 'express';
import { choice, fields, integer, optional, requiredText, uuid } from '../middlewares/catalog-input';
import { rooms } from '../repositories/prisma-catalog.repository';

const states = ['OPERATIVO', 'MANTENIMIENTO', 'INACTIVO'] as const;
const status = (value: unknown) => choice(value, 'estado', states);
const name = (value: unknown) => requiredText(value, 'nombre', 100);
const block = (value: unknown) => requiredText(value, 'bloque', 50);
const capacity = (value: unknown) => integer(value, 'capacidadPcs', 0);

export const Loanambientes = {
  async getcontrolLabs(req: Request, res: Response) {
    const estado = optional(req.query.estado, status);
    res.json({ success: true, data: await rooms.list({ estado }) });
  },

  async getById(req: Request<{ id: string }>, res: Response) {
    res.json({ success: true, data: await rooms.find(uuid(req.params.id, 'id')) });
  },

  async postcreatelabs(req: Request, res: Response) {
    const body = fields(req.body, ['nombre', 'bloque', 'capacidadPcs', 'estado']);
    const room = await rooms.create({
      nombre: name(body.nombre),
      bloque: block(body.bloque),
      capacidadPcs: capacity(body.capacidadPcs),
      estado: optional(body.estado, status)
    });
    res.status(201).json({ success: true, data: room });
  },

  async patchlabs(req: Request<{ id: string }>, res: Response) {
    const body = fields(req.body, ['nombre', 'bloque', 'capacidadPcs', 'estado']);
    const room = await rooms.update(uuid(req.params.id, 'id'), {
      nombre: optional(body.nombre, name),
      bloque: optional(body.bloque, block),
      capacidadPcs: optional(body.capacidadPcs, capacity),
      estado: optional(body.estado, status)
    });
    res.json({ success: true, data: room });
  }
};
