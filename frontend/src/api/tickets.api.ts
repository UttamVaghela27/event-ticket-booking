import { VerifyTicketResponse } from '../types/ticket.types';
import { apiClient } from './client';

export const ticketsApi = {
  async verifyTicket(token: string): Promise<VerifyTicketResponse> {
    const { data } = await apiClient.post<VerifyTicketResponse>('/api/tickets/verify', {
      token,
    });
    return data;
  },
};
