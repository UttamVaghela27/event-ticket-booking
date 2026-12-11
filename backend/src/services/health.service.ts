import { IHealthRepository } from '../repositories/health.repository';

export interface HealthStatus {
  status: 'ok' | 'error';
  database: 'connected' | 'disconnected';
  timestamp: string;
}

/**
 * Business logic for evaluating application health.
 */
export class HealthService {
  constructor(private readonly healthRepository: IHealthRepository) {}

  async getHealthStatus(): Promise<HealthStatus> {
    const isConnected = await this.healthRepository.isDatabaseConnected();

    return {
      status: isConnected ? 'ok' : 'error',
      database: isConnected ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    };
  }
}
