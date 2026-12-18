import { FieldType } from '@/shared/domain/enums';

/**
 * The text that tells a reviewer what a valid value of a field type looks like, matching what the API's
 * FieldValueNormalizer accepts. Free text and identifiers take any value, so they have none.
 */
const formatKeys: Partial<Record<number, string>> = {
  [FieldType.Date]: 'fieldFormat.date',
  [FieldType.Time]: 'fieldFormat.time',
  [FieldType.Money]: 'fieldFormat.money',
  [FieldType.Currency]: 'fieldFormat.currency',
  [FieldType.PlateNumber]: 'fieldFormat.plateNumber',
  [FieldType.Vin]: 'fieldFormat.vin',
  [FieldType.NationalId]: 'fieldFormat.nationalId',
  [FieldType.Year]: 'fieldFormat.year',
};

export const formatHintKey = (type: number): string | null => formatKeys[type] ?? null;
