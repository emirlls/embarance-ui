import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { TimelineTab } from './TimelineTab';

vi.mock('@/features/users/userLookup', () => ({ useUserName: () => () => 'admin' }));
vi.mock('../queries', () => ({
  useClaimTimeline: () => ({
    isPending: false,
    isError: false,
    data: [
      { at: '2026-12-17T15:08:00Z', type: 0, userId: 'u1', text: null, fromStatus: null, toStatus: 0, claimDocumentId: null, versionNumber: null, fileName: null, fieldKey: null, fieldDecision: 0, value: null, findingId: null, ruleCode: null, findingReviewStatus: 0, noteId: null, taskId: null },
      { at: '2026-12-17T16:00:00Z', type: 0, userId: 'u1', text: null, fromStatus: 0, toStatus: 1, claimDocumentId: null, versionNumber: null, fileName: null, fieldKey: null, fieldDecision: 0, value: null, findingId: null, ruleCode: null, findingReviewStatus: 0, noteId: null, taskId: null },
    ],
  }),
}));

describe('TimelineTab', () => {
  it('describes the first status as the claim being opened', () => {
    renderWithProviders(<TimelineTab claimId="c1" />);
    expect(screen.getByText('Dosya Taslak olarak açıldı')).toBeInTheDocument();
    expect(screen.getByText('Durum Taslak → Gönderildi')).toBeInTheDocument();
    expect(screen.queryByText(/null/)).not.toBeInTheDocument();
  });
});
