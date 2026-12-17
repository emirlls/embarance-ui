import { describe, expect, it } from 'vitest';
import { ClaimStatus, enumKey, nextClaimStatuses } from './enums';

describe('nextClaimStatuses', () => {
  it('offers nothing for a completed or cancelled claim', () => {
    expect(nextClaimStatuses(ClaimStatus.Completed)).toEqual([]);
    expect(nextClaimStatuses(ClaimStatus.Cancelled)).toEqual([]);
  });

  it('follows the workflow and always allows cancelling an open claim', () => {
    expect(nextClaimStatuses(ClaimStatus.Draft)).toEqual([ClaimStatus.Submitted, ClaimStatus.Cancelled]);
    expect(nextClaimStatuses(ClaimStatus.ReadyForDecision)).toEqual([ClaimStatus.Completed, ClaimStatus.InReview, ClaimStatus.Cancelled]);
  });
});

describe('enumKey', () => {
  it('names the translation of a member, or falls back to the number', () => {
    expect(enumKey(ClaimStatus, 'ClaimStatus', ClaimStatus.InReview)).toBe('enum.ClaimStatus.InReview');
    expect(enumKey(ClaimStatus, 'ClaimStatus', 99)).toBe('99');
  });
});
