import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import '@/shared/i18n';
import { FieldReviewReason, FieldType } from '@/shared/domain/enums';
import type { ReviewedField } from '../types';
import { FieldPanel } from './FieldPanel';

vi.mock('@/features/users/userLookup', () => ({ useUserName: () => () => null }));

const field = (over: Partial<ReviewedField>): ReviewedField => ({
  key: 'DeductibleAmount', type: FieldType.Money, value: 'iki bin beş yüz', normalizedValue: null, confidence: 0.8,
  extractedFieldId: 'f1', modelValue: 'iki bin beş yüz', modelNormalizedValue: null, pageNumber: 1, sourceText: null,
  boundingBox: null, isSensitive: false, isMasked: false, needsReview: true, reviewReason: FieldReviewReason.InvalidValue,
  decision: 0, decisions: [], ...over,
});

const renderPanel = (fields: ReviewedField[]) => render(
  <FieldPanel fields={fields} selectedKey={fields[0]!.key} onSelect={vi.fn()} editable busy={false} category={4} onDecide={vi.fn()} />,
);

describe('FieldPanel', () => {
  // "Invalid value" alone does not tell the reviewer what to type instead.
  it('says what a valid value looks like when the read value is not one', () => {
    renderPanel([field({})]);
    expect(screen.getByRole('note')).toHaveTextContent('Beklenen biçim: Tutar, örneğin 2.500,00 veya 2.500,00 TL');
  });

  it('shows the expected format while correcting the value', async () => {
    renderPanel([field({ key: 'IncidentDate', type: FieldType.Date, value: 'dün' })]);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Düzelt' }));
    expect(screen.getByText('Gün.ay.yıl, örneğin 14.12.2026')).toBeInTheDocument();
  });

  it('says nothing about format for free text', () => {
    renderPanel([field({ key: 'IncidentLocation', type: FieldType.Text, value: 'x', reviewReason: FieldReviewReason.LowConfidence })]);
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });
});
