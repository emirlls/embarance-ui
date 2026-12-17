/** The rules the API enforces: lowercase ASCII letters, digits and inner hyphens, 3 to 64 characters. */
const CodePattern = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
export const OrganizationCodeMaxLength = 64;

const turkish: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };

/**
 * What someone types, as a code: Turkish letters to their plain forms, anything else to a hyphen. A trailing
 * hyphen stays while typing, so "leylek " can become "leylek-sigorta".
 */
export const toOrganizationCode = (raw: string) =>
  raw
    .toLocaleLowerCase('tr')
    .replace(/[çğıöşü]/g, (letter) => turkish[letter] ?? letter)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .replace(/-{2,}/g, '-')
    .slice(0, OrganizationCodeMaxLength);

export const isOrganizationCode = (code: string) =>
  code.length >= 3 && code.length <= OrganizationCodeMaxLength && CodePattern.test(code);
