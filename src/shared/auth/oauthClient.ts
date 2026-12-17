import axios from 'axios';
import { env } from '@/shared/config/env';

export interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}

/** A separate client for the token endpoint: it must not carry the bearer token or retry on 401. */
const oauth = axios.create({ baseURL: env.apiUrl, timeout: 30_000 });

const post = async (form: Record<string, string>, tenantId: string | null) => {
  const response = await oauth.post<TokenResponse>('/connect/token', new URLSearchParams(form), {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      ...(tenantId ? { __tenant: tenantId } : {}),
    },
  });
  return response.data;
};

export const requestPasswordToken = (userName: string, password: string, tenantId: string | null) =>
  post({ grant_type: 'password', client_id: env.clientId, scope: env.scope, username: userName, password }, tenantId);

export const requestRefreshToken = (refreshToken: string, tenantId: string | null) =>
  post({ grant_type: 'refresh_token', client_id: env.clientId, refresh_token: refreshToken }, tenantId);
