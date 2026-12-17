import { describe, expect, it } from 'vitest';
import { highlightQuote } from './highlight';

const marked = (text: string, quote: string | null) =>
  highlightQuote(text, quote).map((s) => (s.marked ? `[${s.text}]` : s.text)).join('');

describe('highlightQuote', () => {
  it('marks the quote where it stands in the page text', () => {
    expect(marked('Tutanak no: 1234\nPlaka: 34 ABC 128\nTarih', 'Plaka: 34 ABC 128')).toBe('Tutanak no: 1234\n[Plaka: 34 ABC 128]\nTarih');
  });

  it('ignores differences in spacing, line breaks and letter case between the quote and the page', () => {
    expect(marked('PLAKA:  34 ABC\n128 sonra', 'plaka: 34 abc 128')).toBe('[PLAKA:  34 ABC\n128] sonra');
  });

  it('matches Turkish letters case-insensitively', () => {
    expect(marked('SİGORTALI: İLKER IŞIK', 'sigortalı: ilker ışık')).toBe('[SİGORTALI: İLKER IŞIK]');
  });

  it('leaves the text unmarked when the quote is missing or not on the page', () => {
    expect(marked('Plaka: 34 ABC 128', null)).toBe('Plaka: 34 ABC 128');
    expect(marked('Plaka: 34 ABC 128', 'Şasi no')).toBe('Plaka: 34 ABC 128');
    expect(highlightQuote('', 'x')).toEqual([]);
  });
});
