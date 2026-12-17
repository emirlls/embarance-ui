import { describe, expect, it } from 'vitest';
import { isOrganizationCode, toOrganizationCode } from './organizationCode';

describe('organization code', () => {
  it('turns what people type into a code they can sign in with', () => {
    expect(toOrganizationCode('Demo Sigorta')).toBe('demo-sigorta');
    expect(toOrganizationCode('Güneş Çağrı Şirketi')).toBe('gunes-cagri-sirketi');
    expect(toOrganizationCode('İSTANBUL  ışık')).toBe('istanbul-isik');
    expect(toOrganizationCode('acme_co.2')).toBe('acme-co-2');
  });

  it('keeps a trailing hyphen while typing so the next word can follow', () => {
    expect(toOrganizationCode('demo ')).toBe('demo-');
    expect(toOrganizationCode('--demo')).toBe('demo');
  });

  it('accepts only what the server accepts', () => {
    expect(isOrganizationCode('demo-sigorta')).toBe(true);
    expect(isOrganizationCode('a1b')).toBe(true);
    expect(isOrganizationCode('ab')).toBe(false);
    expect(isOrganizationCode('demo-')).toBe(false);
    expect(isOrganizationCode('Demo')).toBe(false);
    expect(isOrganizationCode('a'.repeat(65))).toBe(false);
  });
});
