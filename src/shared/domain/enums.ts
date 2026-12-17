/** Enums as the API sends them (numbers); names are the keys used in translations. */
const enumOf = <const T extends readonly string[]>(names: T, first = 0) =>
  Object.fromEntries(names.map((name, index) => [name, index + first])) as { [K in T[number]]: number };

export const ClaimStatus = enumOf([
  'Draft', 'Submitted', 'DocumentsPending', 'Processing', 'ReviewRequired', 'InReview', 'WaitingForInformation',
  'ReadyForDecision', 'Completed', 'Cancelled', 'ProcessingFailed',
] as const);
export const ClaimPriority = enumOf(['Low', 'Normal', 'High', 'Urgent'] as const);
export const ClaimAnalysisStatus = enumOf(['Pending', 'Running', 'Completed', 'Failed'] as const);
export const ClaimTaskStatus = enumOf(['Open', 'Completed', 'Cancelled'] as const);
export const DocumentCategory = enumOf([
  'Unknown', 'AccidentReport', 'VehicleRegistration', 'DriverLicense', 'PolicyDocument', 'DamagePhoto', 'ExpertReport',
  'RepairEstimate', 'Invoice', 'IdentityDocument', 'Other',
] as const);
export const DocumentStatus = enumOf([
  'Uploaded', 'Queued', 'Processing', 'Processed', 'NeedsReview', 'Failed', 'Rejected', 'Archived',
] as const);
export const FieldDecisionKind = enumOf(['Confirmed', 'Corrected', 'Rejected'] as const);
export const FieldReviewReason = enumOf(['None', 'LowConfidence', 'InvalidValue', 'SourceNotFound'] as const);
export const FieldType = enumOf([
  'Text', 'Identifier', 'Date', 'Time', 'Money', 'Currency', 'PlateNumber', 'Vin', 'NationalId', 'Year',
] as const, 1);
export const FindingKind = enumOf(['MissingDocument', 'MissingField', 'UnreadableDocument', 'Inconsistency'] as const, 1);
export const FindingReviewStatus = enumOf(['Open', 'Confirmed', 'Dismissed'] as const);
export const FindingSeverity = enumOf(['Low', 'Medium', 'High'] as const, 1);
export const ProcessingJobStatus = enumOf(['Pending', 'Running', 'Succeeded', 'Failed'] as const);
export const ProcessingStage = enumOf(['TextExtraction', 'Analysis'] as const, 1);
export const TimelineEntryType = enumOf([
  'StatusChanged', 'DocumentUploaded', 'DocumentVersionUploaded', 'DocumentRejected', 'DocumentReviewCompleted',
  'FieldDecided', 'FindingReviewed', 'NoteAdded', 'TaskCreated', 'TaskCompleted', 'TaskCancelled',
] as const);
export const PageExtractionMethod = enumOf(['TextLayer', 'Ocr'] as const, 1);

/** The translation key of an enum value: `enum.ClaimStatus.Draft`. Unknown values fall back to the number. */
export const enumKey = (enumObject: Record<string, number>, enumName: string, value: number) => {
  const name = Object.keys(enumObject).find((key) => enumObject[key] === value);
  return name ? `enum.${enumName}.${name}` : String(value);
};

export const enumValues = (enumObject: Record<string, number>) => Object.values(enumObject);

const ClosedStatuses = [ClaimStatus.Completed, ClaimStatus.Cancelled];

/** Mirrors the API's transition policy, to offer only statuses the server will accept. */
const WorkflowTransitions: Record<number, number[]> = {
  [ClaimStatus.Draft]: [ClaimStatus.Submitted],
  [ClaimStatus.Submitted]: [ClaimStatus.DocumentsPending, ClaimStatus.Processing],
  [ClaimStatus.DocumentsPending]: [ClaimStatus.Processing],
  [ClaimStatus.Processing]: [ClaimStatus.ReviewRequired, ClaimStatus.ProcessingFailed],
  [ClaimStatus.ProcessingFailed]: [ClaimStatus.Processing],
  [ClaimStatus.ReviewRequired]: [ClaimStatus.InReview],
  [ClaimStatus.InReview]: [ClaimStatus.WaitingForInformation, ClaimStatus.ReadyForDecision],
  [ClaimStatus.WaitingForInformation]: [ClaimStatus.InReview, ClaimStatus.Processing],
  [ClaimStatus.ReadyForDecision]: [ClaimStatus.Completed, ClaimStatus.InReview],
};

export const isClaimClosed = (status: number) => ClosedStatuses.includes(status);

export const nextClaimStatuses = (status: number): number[] =>
  isClaimClosed(status) ? [] : [...(WorkflowTransitions[status] ?? []), ClaimStatus.Cancelled];
