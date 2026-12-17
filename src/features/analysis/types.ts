export interface Evidence {
  claimDocumentId: string | null;
  documentVersionId: string | null;
  extractedFieldId: string | null;
  category: number;
  pageNumber: number | null;
  sourceText: string | null;
  value: string | null;
  isClaimRecord: boolean;
}

export interface FindingReviewEntry {
  status: number;
  note: string | null;
  userId: string | null;
  at: string;
}

export interface ClaimFinding {
  id: string;
  claimFileId: string;
  kind: number;
  ruleCode: string;
  fieldKey: string | null;
  category: number;
  severity: number;
  confidence: number;
  evidence: Evidence[];
  isActive: boolean;
  detectedAt: string;
  retiredAt: string | null;
  reviewStatus: number;
  reviewNote: string | null;
  reviewedByUserId: string | null;
  reviewedAt: string | null;
  reviewHistory: FindingReviewEntry[];
}

export interface SummaryStatement {
  text: string;
  isVerified: boolean;
  sources: Evidence[];
}

export interface KeyFact {
  key: string;
  value: string | null;
  normalizedValue: string | null;
  sources: Evidence[];
}

export interface ReviewPoint {
  findingId: string | null;
  claimDocumentId: string | null;
  reason: string;
  severity: number;
}

export interface ChecklistItem {
  category: number;
  isPresent: boolean;
  fields: { key: string; isPresent: boolean }[];
}

export interface ClaimAnalysis {
  claimFileId: string;
  status: number;
  requestedAt: string | null;
  completedAt: string | null;
  lastErrorCode: string | null;
  incidentSummary: SummaryStatement[];
  summaryModel: string | null;
  summaryPromptVersion: string | null;
  summaryWarning: string | null;
  documents: { id: string; fileName: string; category: number; status: number }[];
  keyFacts: KeyFact[];
  missingItems: ClaimFinding[];
  inconsistencies: ClaimFinding[];
  reviewPoints: ReviewPoint[];
  checklist: ChecklistItem[];
}

export interface ReviewQueueItem {
  claimFileId: string;
  claimNumber: string;
  status: number;
  priority: number;
  slaDueAt: string | null;
  assignedUserId: string | null;
  openFindingCount: number;
  highestSeverity: number | null;
  documentsInReview: number;
}

export interface RequirementSet {
  isDefault: boolean;
  documents: { category: number; requiredFields: string[] }[];
}
