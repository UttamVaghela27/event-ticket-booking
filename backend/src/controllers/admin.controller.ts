import { Request, Response } from 'express';
import { AdminService } from '../services/admin.service';

/**
 * HTTP controller for ADMIN reporting endpoints.
 */
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  getStats = async (_req: Request, res: Response): Promise<void> => {
    const stats = await this.adminService.getStats();
    res.status(200).json(stats);
  };
}

