import { DocumentCategory } from './enums';

/**
 * The fields each document category can carry, as the API's document schemas define them. The API is still the judge:
 * it refuses a field a category does not have.
 */
export const FieldsByCategory: Record<number, readonly string[]> = {
  [DocumentCategory.AccidentReport]: ['IncidentDate', 'IncidentTime', 'IncidentLocation', 'IncidentDescription', 'ReportNumber', 'PlateNumber', 'PolicyNumber'],
  [DocumentCategory.VehicleRegistration]: ['PlateNumber', 'Make', 'Model', 'ModelYear', 'ChassisNumber', 'FullName', 'NationalIdNumber'],
  [DocumentCategory.DriverLicense]: ['FullName', 'NationalIdNumber', 'DriverLicenseNumber'],
  [DocumentCategory.PolicyDocument]: ['PolicyNumber', 'PlateNumber', 'FullName', 'DeductibleAmount', 'Currency'],
  [DocumentCategory.ExpertReport]: ['ReportNumber', 'PlateNumber', 'IncidentDate', 'EstimatedRepairCost', 'Currency'],
  [DocumentCategory.RepairEstimate]: ['PlateNumber', 'EstimatedRepairCost', 'Currency'],
  [DocumentCategory.Invoice]: ['InvoiceAmount', 'Currency', 'PlateNumber'],
  [DocumentCategory.IdentityDocument]: ['FullName', 'NationalIdNumber'],
};

export const fieldsOf = (category: number): readonly string[] => FieldsByCategory[category] ?? [];
