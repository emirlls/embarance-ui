import { useCallback } from 'react';
import { useNavigate } from 'react-router';
import { useSelectOrganization } from '@/features/organizations/useSelectOrganization';

/**
 * The platform admin opens an organization with the screens its members use, read-only, or leaves it again.
 * The API admits them and grants the read-only permissions; the flag only drives the reminder banner.
 */
export const useVisitOrganization = () => {
  const select = useSelectOrganization();
  const navigate = useNavigate();
  const visit = useCallback((organization: { id: string; name: string }) => {
    select({ id: organization.id, code: organization.name, visiting: true });
    navigate('/');
  }, [select, navigate]);
  const leave = useCallback(() => {
    select(null);
    navigate('/admin/overview');
  }, [select, navigate]);
  return { visit, leave };
};
