import { http } from '@/shared/api/http';

/** The web client's name for the API; the reset link in the mail always leads back here. */
const appName = 'Embarance';

export interface NewPassword {
  userId: string;
  resetToken: string;
  password: string;
}

/** The server answers the same for every address, so the page cannot tell whether an account exists either. */
export const sendPasswordResetLink = async (email: string) => {
  await http.post('/api/account/send-password-reset-code', { email, appName });
};

/** False for a link that expired, was already used or was never valid. */
export const verifyPasswordResetLink = async (userId: string, resetToken: string) =>
  (await http.post<boolean>('/api/account/verify-password-reset-token', { userId, resetToken })).data;

export const resetPassword = async (input: NewPassword) => {
  await http.post('/api/account/reset-password', input);
};
