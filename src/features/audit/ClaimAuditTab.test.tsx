import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { auditApi } from './api';
import { ClaimAuditTab } from './ClaimAuditTab';

const change = (entityType: string, propertyChanges: { propertyName: string; originalValue: string | null; newValue: string | null }[]) => ({
  id: entityType, changeTime: '2026-12-17T15:11:00Z', changeType: 'Updated', entityType, entityId: null, userName: 'admin', propertyChanges,
});

describe('ClaimAuditTab', () => {
  it('shows only fields a person can read, with enum values by name', async () => {
    vi.spyOn(auditApi, 'claimChanges').mockResolvedValue([
      change('ClaimFile', [
        { propertyName: 'Status', originalValue: '0', newValue: '4' },
        { propertyName: 'TenantId', originalValue: null, newValue: '"3a25"' },
      ]),
      change('ClaimDocument', [
        { propertyName: 'Category', originalValue: '0', newValue: '1' },
        { propertyName: 'StorageKey', originalValue: null, newValue: '"claims/x"' },
        { propertyName: 'IsCategoryConfirmed', originalValue: 'null', newValue: 'false' },
      ]),
    ]);

    renderWithProviders(<ClaimAuditTab claimId="c1" />);

    expect(await screen.findByText('İnceleme gerekli')).toBeInTheDocument();
    expect(screen.getByText('Kaza tespit tutanağı')).toBeInTheDocument();
    expect(screen.getByText('Hayır')).toBeInTheDocument();
    expect(screen.queryByText('false')).not.toBeInTheDocument();
    expect(screen.queryByText('null')).not.toBeInTheDocument();
    expect(screen.queryByText('TenantId')).not.toBeInTheDocument();
    expect(screen.queryByText('StorageKey')).not.toBeInTheDocument();
  });
});
