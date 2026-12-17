/** Permission names granted by the API (application configuration). */
export const Permissions = {
  Claims: {
    Default: 'Embarance.Claims.Default',
    ViewAll: 'Embarance.Claims.ViewAll',
    Create: 'Embarance.Claims.Create',
    Update: 'Embarance.Claims.Update',
    Assign: 'Embarance.Claims.Assign',
    ChangeStatus: 'Embarance.Claims.ChangeStatus',
    ReviewFindings: 'Embarance.Claims.ReviewFindings',
    ManageRequirements: 'Embarance.Claims.ManageRequirements',
    AddNotes: 'Embarance.Claims.AddNotes',
    ManageTasks: 'Embarance.Claims.ManageTasks',
  },
  Documents: {
    Default: 'Embarance.Documents.Default',
    Upload: 'Embarance.Documents.Upload',
    Download: 'Embarance.Documents.Download',
    Classify: 'Embarance.Documents.Classify',
    Reject: 'Embarance.Documents.Reject',
    Archive: 'Embarance.Documents.Archive',
    Reprocess: 'Embarance.Documents.Reprocess',
    ViewSensitiveData: 'Embarance.Documents.ViewSensitiveData',
    ReviewFields: 'Embarance.Documents.ReviewFields',
  },
  AuditLogs: 'Embarance.AuditLogs.Default',
  Reports: 'Embarance.Reports.Default',
  Tenants: 'AbpTenantManagement.Tenants',
  PlatformSettings: 'Embarance.Platform.Settings',
  TenantsCreate: 'AbpTenantManagement.Tenants.Create',
  TenantsUpdate: 'AbpTenantManagement.Tenants.Update',
  TenantsDelete: 'AbpTenantManagement.Tenants.Delete',
  Users: 'AbpIdentity.Users',
  UsersCreate: 'AbpIdentity.Users.Create',
  UsersUpdate: 'AbpIdentity.Users.Update',
  UsersManageRoles: 'AbpIdentity.Users.Update.ManageRoles',
} as const;

export const FieldKeys = [
  'ClaimNumber', 'PolicyNumber', 'IncidentDate', 'IncidentTime', 'IncidentLocation', 'IncidentDescription',
  'ReportNumber', 'PlateNumber', 'Make', 'Model', 'ModelYear', 'ChassisNumber', 'FullName', 'NationalIdNumber',
  'DriverLicenseNumber', 'Currency', 'EstimatedRepairCost', 'InvoiceAmount', 'DeductibleAmount',
] as const;
