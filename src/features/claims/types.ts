export interface ClaimRow {
  id: string;
  claimNumber: string;
  externalReference: string | null;
  policyNumber: string | null;
  insuredName: string | null;
  plateNumber: string | null;
  incidentDate: string | null;
  status: number;
  priority: number;
  slaDueAt: string | null;
  assignedUserId: string | null;
  creationTime: string;
  missingDocumentCount: number;
  needsReview: boolean;
}

export interface ClaimDetail extends ClaimRow {
  incidentLocation: string | null;
  description: string | null;
  creatorId: string | null;
  lastModificationTime: string | null;
}

export interface ClaimListFilter {
  filter?: string;
  status?: number;
  priority?: number;
  assignedUserId?: string;
  sorting?: string;
  page: number;
}

export interface ClaimInput {
  externalReference: string | null;
  policyNumber: string | null;
  insuredName: string | null;
  plateNumber: string | null;
  incidentDate: string | null;
  incidentLocation: string | null;
  description: string | null;
  priority: number;
  slaDueAt: string | null;
}

export interface TimelineEntry {
  at: string;
  type: number;
  userId: string | null;
  text: string | null;
  /** Null on the entry that records the claim being opened. */
  fromStatus: number | null;
  toStatus: number;
  claimDocumentId: string | null;
  versionNumber: number | null;
  fileName: string | null;
  fieldKey: string | null;
  fieldDecision: number;
  value: string | null;
  findingId: string | null;
  ruleCode: string | null;
  findingReviewStatus: number;
  noteId: string | null;
  taskId: string | null;
}
