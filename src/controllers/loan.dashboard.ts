import { Request, Response } from 'express';
import { getDashboardMetrics } from '../repositories/prisma-catalog.repository';

export const loandashboard = {
  async getResumenDashboard(_req: Request, res: Response) {
    res.json({ success: true, data: await getDashboardMetrics() });
  }
};
