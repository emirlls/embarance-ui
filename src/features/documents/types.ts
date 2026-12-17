export interface DocumentVersion {
  id: string;
  versionNumber: number;
  fileName: string;
  fileType: number;
  contentType: string;
  sizeInBytes: number;
  sha256: string;
  uploadedByUserId: string | null;
  uploadedAt: string;
}

export interface DocumentProcessing {
  versionNumber: number;
  stage: number;
  status: number;
  attemptCount: number;
  nextAttemptAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  lastErrorCode: string | null;
}

export interface ClaimDocument {
  id: string;
  claimFileId: string;
  category: number;
  isCategoryConfirmed: boolean;
  status: number;
  currentVersionNumber: number;
  rejectionReason: string | null;
  creationTime: string;
  processing: DocumentProcessing | null;
  versions: DocumentVersion[];
}

export interface FieldBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TextBlock extends FieldBox {
  text: string;
  confidence: number;
}

export interface DocumentPage {
  pageNumber: number;
  method: number;
  text: string;
  ocrConfidence: number | null;
  blocks: TextBlock[];
}

export interface ExtractedField {
  id: string;
  key: string;
  type: number;
  value: string | null;
  normalizedValue: string | null;
  confidence: number;
  pageNumber: number;
  sourceText: string | null;
  boundingBox: FieldBox | null;
  method: number;
  isSensitive: boolean;
  isMasked: boolean;
  needsReview: boolean;
  reviewReason: number;
}

export interface ClaimExtractedField extends ExtractedField {
  claimDocumentId: string;
  documentCategory: number;
  versionNumber: number;
  fileName: string;
}

export interface FieldDecision {
  id: string;
  kind: number;
  value: string | null;
  normalizedValue: string | null;
  note: string | null;
  decidedByUserId: string | null;
  decidedAt: string;
}

export interface ReviewedField {
  key: string;
  type: number;
  value: string | null;
  normalizedValue: string | null;
  confidence: number;
  extractedFieldId: string | null;
  modelValue: string | null;
  modelNormalizedValue: string | null;
  pageNumber: number | null;
  sourceText: string | null;
  boundingBox: FieldBox | null;
  isSensitive: boolean;
  isMasked: boolean;
  needsReview: boolean;
  reviewReason: number;
  /** Meaningful only when `decisions` is not empty. */
  decision: number;
  decisions: FieldDecision[];
}

export interface DocumentReview {
  claimDocumentId: string;
  versionNumber: number;
  status: number;
  category: number;
  isCategoryConfirmed: boolean;
  categoryNeedsReview: boolean;
  reviewCompletedAt: string | null;
  reviewCompletedByUserId: string | null;
  fields: ReviewedField[];
}
