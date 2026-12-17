/** Runtime settings, read once from the Vite environment. */
export const env = {
  /** Base address of the API, without a trailing slash; empty means the same origin. */
  apiUrl: (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, ''),
  clientId: 'Embarance_Web',
  scope: 'Embarance offline_access',
} as const;
