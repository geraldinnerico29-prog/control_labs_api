import { Request, Response } from 'express';
import { USER_ROLES } from '../auth/roles';
import { choice, fields, invalid, optional, requiredText, uuid } from '../middlewares/catalog-input';
import { users } from '../repositories/prisma-catalog.repository';
import { hashPassword } from '../services/password.service';

function email(value: unknown): string {
  const address = requiredText(value, 'email', 255).toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address) ? address : invalid('El correo no es válido.');
}

const active = (value: unknown): boolean =>
  typeof value === 'boolean' ? value : invalid('activo debe ser booleano.');

export const loanusuarios = {
  async getregisteredusers(_req: Request, res: Response) {
    res.json({ success: true, data: await users.list() });
  },

  async createusers(req: Request, res: Response) {
    const body = fields(req.body, ['email', 'nombre', 'rol', 'password', 'activo']);
    const user = await users.create({
      email: email(body.email),
      nombre: requiredText(body.nombre, 'nombre', 150),
      rol: choice(body.rol, 'rol', USER_ROLES),
      activo: optional(body.activo, active),
      passwordHash: await hashPassword(body.password)
    });
    res.status(201).json({ success: true, data: user });
  },

  async getusersById(req: Request<{ id: string }>, res: Response) {
    res.json({ success: true, data: await users.find(uuid(req.params.id, 'id')) });
  },

  async patchuserupdated(req: Request<{ id: string }>, res: Response) {
    const id = uuid(req.params.id, 'id');
    const body = fields(req.body, ['rol', 'activo', 'password']);
    const user = await users.update(id, {
      rol: optional(body.rol, (value) => choice(value, 'rol', USER_ROLES)),
      activo: optional(body.activo, active),
      passwordHash: body.password === undefined ? undefined : await hashPassword(body.password)
    });
    res.json({ success: true, data: user });
  },

  async deactivate(req: Request<{ id: string }>, res: Response) {
    await users.update(uuid(req.params.id, 'id'), { activo: false });
    res.status(204).end();
  }
};
