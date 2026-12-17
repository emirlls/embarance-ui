import { http } from '@/shared/api/http';

export interface PlatformSettings {
  isOrganizationSignUpEnabled: boolean;
}

const base = '/api/app/platform-settings';

export const getPlatformSettings = async () => (await http.get<PlatformSettings>(base)).data;
export const updatePlatformSettings = async (input: PlatformSettings) => (await http.put<PlatformSettings>(base, input)).data;

export const platformSettingsKey = ['platform-settings'] as const;
