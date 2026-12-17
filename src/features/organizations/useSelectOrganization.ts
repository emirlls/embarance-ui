import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useSessionStore, type Organization } from '@/shared/auth/sessionStore';

/** Switches the organization the requests work in; everything cached belongs to the previous one. */
export const useSelectOrganization = () => {
  const queryClient = useQueryClient();
  return useCallback((organization: Organization | null) => {
    useSessionStore.getState().selectOrganization(organization);
    queryClient.clear();
  }, [queryClient]);
};
