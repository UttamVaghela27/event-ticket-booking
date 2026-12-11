import { LoginPayload, LoginResponse, RegisterPayload, User } from '../types/auth.types';
import { apiClient } from './client';

export const authApi = {
  async register(payload: RegisterPayload): Promise<User> {
    const { data } = await apiClient.post<User>('/api/auth/register', payload);
    return data;
  },

  async login(payload: LoginPayload): Promise<LoginResponse> {
    const { data } = await apiClient.post<LoginResponse>('/api/auth/login', payload);
    return data;
  },
};
