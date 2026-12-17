import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { EvidenceItem } from './Evidence';

const base = { claimDocumentId: null, documentVersionId: null, extractedFieldId: null, category: 0, pageNumber: null, sourceText: null };

describe('EvidenceItem', () => {
  it('shows a claim record date in the user language instead of ISO form', () => {
    renderWithProviders(<EvidenceItem evidence={{ ...base, value: '2026-03-01T00:00:00Z', isClaimRecord: true }} />);

    expect(screen.queryByText(/2026-03-01/)).toBeNull();
    expect(screen.getByText('1 Mar 2026')).toBeInTheDocument();
  });

  it('shows a document date in the user language instead of ISO form', () => {
    renderWithProviders(<EvidenceItem evidence={{ ...base, claimDocumentId: 'd1', value: '2026-03-01', isClaimRecord: false }} />);

    expect(screen.getByText('1 Mar 2026')).toBeInTheDocument();
  });
});
