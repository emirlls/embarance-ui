import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { requestPasswordToken } from '@/shared/auth/oauthClient';
import { useSessionStore } from '@/shared/auth/sessionStore';
import { toSession } from '@/shared/auth/tokenManager';

export interface SignInInput {
  userName: string;
  password: string;
}

/** Signs the account in with the password grant; the organization to work in is picked afterwards. */
export const useSignIn = () => {
  const queryClient = useQueryClient();
  return useCallback(async ({ userName, password }: SignInInput) => {
    const token = await requestPasswordToken(userName.trim(), password);
    queryClient.clear();
    const store = useSessionStore.getState();
    store.selectOrganization(null);
    store.set(toSession(token));
  }, [queryClient]);
};

export const useSignOut = () => {
  const queryClient = useQueryClient();
  return useCallback(() => {
    useSessionStore.getState().clear('signedOut');
    queryClient.clear();
  }, [queryClient]);
};
