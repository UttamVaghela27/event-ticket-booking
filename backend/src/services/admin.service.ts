import { AdminDashboardStats, IAdminRepository } from '../repositories/admin.repository';

/**
 * Business logic layer for admin reporting endpoints.
 */
export class AdminService {
  constructor(private readonly adminRepository: IAdminRepository) {}

  async getStats(): Promise<AdminDashboardStats> {
    return this.adminRepository.getStats();
  }
}

