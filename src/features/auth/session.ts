import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { requestPasswordToken } from '@/shared/auth/oauthClient';
import { useSessionStore } from '@/shared/auth/sessionStore';
import { toSession } from '@/shared/auth/tokenManager';

export interface SignInInput {
  tenant: string;
  userName: string;
  password: string;
}

/** Signs in with the password grant; an empty organization signs in the platform administrator. */
export const useSignIn = () => {
  const queryClient = useQueryClient();
  return useCallback(async ({ tenant, userName, password }: SignInInput) => {
    const tenantName = tenant.trim() || null;
    const token = await requestPasswordToken(userName.trim(), password, tenantName);
    queryClient.clear();
    useSessionStore.getState().set(toSession(token, tenantName));
  }, [queryClient]);
};

export const useSignOut = () => {
  const queryClient = useQueryClient();
  return useCallback(() => {
    useSessionStore.getState().clear('signedOut');
    queryClient.clear();
  }, [queryClient]);
};
