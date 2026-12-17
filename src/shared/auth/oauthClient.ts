import axios from 'axios';
import { env } from '@/shared/config/env';

export interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
}

/**
 * A separate client for the token endpoint: it must not carry the bearer token or retry on 401. Accounts belong to
 * the platform, so a token never names an organization: requests pick one with a header.
 */
const oauth = axios.create({ baseURL: env.apiUrl, timeout: 30_000 });

const post = async (form: Record<string, string>) =>
  (await oauth.post<TokenResponse>('/connect/token', new URLSearchParams(form), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  })).data;

export const requestPasswordToken = (userNameOrEmail: string, password: string) =>
  post({ grant_type: 'password', client_id: env.clientId, scope: env.scope, username: userNameOrEmail, password });

export const requestRefreshToken = (refreshToken: string) =>
  post({ grant_type: 'refresh_token', client_id: env.clientId, refresh_token: refreshToken });
