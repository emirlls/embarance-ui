export const MaxFileSizeBytes = 25 * 1024 * 1024;
export const AcceptedTypes = ['application/pdf', 'image/jpeg', 'image/png'];
export const AcceptAttribute = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';

/** Why a file cannot be uploaded, as a translation key; `null` when it can. The server checks the content again. */
export const uploadProblem = (file: File): string | null => {
  if (file.size === 0) return 'documents.upload.empty';
  if (file.size > MaxFileSizeBytes) return 'documents.upload.tooLarge';
  const byName = /\.(pdf|jpe?g|png)$/i.test(file.name);
  if (!AcceptedTypes.includes(file.type) && !byName) return 'documents.upload.wrongType';
  return null;
};
