import { describe, expect, it } from 'vitest';
import { resolveApiBaseUrl } from '../client';

describe('resolveApiBaseUrl', () => {
  it('uses provided VITE_API_URL without trailing slash', () => {
    expect(resolveApiBaseUrl('https://api.example.com/', 'production')).toBe(
      'https://api.example.com',
    );
  });

  it('falls back to Render backend in production when VITE_API_URL is empty or unset', () => {
    expect(resolveApiBaseUrl('', 'production')).toBe(
      'https://event-ticket-booking-eaf3.onrender.com',
    );
    expect(resolveApiBaseUrl(undefined, 'production')).toBe(
      'https://event-ticket-booking-eaf3.onrender.com',
    );
  });

  it('returns empty string in development/test when VITE_API_URL is unset so Vite proxy works', () => {
    expect(resolveApiBaseUrl('', 'development')).toBe('');
    expect(resolveApiBaseUrl(undefined, 'test')).toBe('');
  });
});
