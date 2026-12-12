import { Request, Response } from 'express';
import { AdminService } from '../services/admin.service';
import {
  adminBookingsQuerySchema,
  adminIdParamSchema,
  adminUsersQuerySchema,
} from '../validators/admin.validator';

/**
 * HTTP controller for ADMIN reporting endpoints.
 */
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  getStats = async (_req: Request, res: Response): Promise<void> => {
    const stats = await this.adminService.getStats();
    res.status(200).json(stats);
  };

  listUsers = async (req: Request, res: Response): Promise<void> => {
    const query = adminUsersQuerySchema.parse(req.query);
    const result = await this.adminService.listUsers(query);
    res.status(200).json(result);
  };

  getUserDetail = async (req: Request, res: Response): Promise<void> => {
    const { id } = adminIdParamSchema.parse(req.params);
    const detail = await this.adminService.getUserDetail(id);
    res.status(200).json(detail);
  };

  getEventAttendees = async (req: Request, res: Response): Promise<void> => {
    const { id } = adminIdParamSchema.parse(req.params);
    const result = await this.adminService.getEventAttendees(id);
    res.status(200).json(result);
  };

  listBookings = async (req: Request, res: Response): Promise<void> => {
    const query = adminBookingsQuerySchema.parse(req.query);
    const result = await this.adminService.listBookings(query);
    res.status(200).json(result);
  };
}
