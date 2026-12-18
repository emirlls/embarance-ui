import axios, { AxiosHeaders, type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import i18n from '@/shared/i18n';
import { env } from '@/shared/config/env';
import { tokenManager } from '@/shared/auth/tokenManager';
import { getOrganization, useSessionStore } from '@/shared/auth/sessionStore';

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

/**
 * Calls about the account itself, its organizations and opening one belong to the platform side: they never carry
 * the organization, and the API would not find the account inside one.
 */
const PlatformSidePaths = ['/api/account/', '/connect/', '/api/app/my-organizations', '/api/app/organization-sign-up', '/api/app/platform/'];

const belongsToPlatformSide = (url: string | undefined) => PlatformSidePaths.some((path) => url?.startsWith(path));

/** The one client for API calls: adds the token, language and organization, and retries once after a refused token. */
export const http = axios.create({
  baseURL: env.apiUrl,
  timeout: 60_000,
  // ABP binds lists as repeated keys: ids=a&ids=b.
  paramsSerializer: { indexes: null },
});

http.interceptors.request.use(async (config) => {
  const headers = AxiosHeaders.from(config.headers);
  const token = await tokenManager.getAccessToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  headers.set('Accept-Language', i18n.language);
  const organization = getOrganization();
  if (organization && !belongsToPlatformSide(config.url)) headers.set('__tenant', organization.id);
  config.headers = headers;
  return config;
});

http.interceptors.response.use(undefined, async (error: AxiosError) => {
  const config = error.config as RetriableConfig | undefined;
  if (error.response?.status !== 401 || !config || config._retried) throw error;

  config._retried = true;
  const token = await tokenManager.forceRefresh();
  if (!token) {
    useSessionStore.getState().clear();
    throw error;
  }
  return http(config);
});

/** Downloads a file the API serves (a document preview) as a blob. */
export const downloadBlob = async (url: string) =>
  (await http.get<Blob>(url, { responseType: 'blob', headers: { Accept: '*/*' } })).data;
