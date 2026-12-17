import { http } from '@/shared/api/http';

export interface Profile {
  userName: string;
  email: string;
  name: string | null;
  surname: string | null;
  phoneNumber: string | null;
  concurrencyStamp: string;
}

export interface ProfileUpdate {
  userName: string;
  email: string;
  name: string | null;
  surname: string | null;
  phoneNumber: string | null;
  concurrencyStamp: string;
}

const base = '/api/account/my-profile';

export const getProfile = async () => (await http.get<Profile>(base)).data;
export const updateProfile = async (input: ProfileUpdate) => (await http.put<Profile>(base, input)).data;
export const changePassword = async (currentPassword: string, newPassword: string) =>
  void (await http.post(`${base}/change-password`, { currentPassword, newPassword }));

export const profileKey = ['my-profile'] as const;
