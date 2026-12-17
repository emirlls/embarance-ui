import { http } from '@/shared/api/http';

export interface SignUpStatus {
  isEnabled: boolean;
}

export interface SignUpInput {
  organizationCode: string;
  userName: string;
  emailAddress: string;
  password: string;
}

export interface SignUpResult {
  organizationId: string;
  organizationCode: string;
  userName: string;
}

const base = '/api/app/organization-sign-up';

export const getSignUpStatus = async () => (await http.get<SignUpStatus>(`${base}/status`)).data;

export const signUp = async (input: SignUpInput) => (await http.post<SignUpResult>(base, input)).data;

export const signUpStatusKey = ['sign-up-status'] as const;
