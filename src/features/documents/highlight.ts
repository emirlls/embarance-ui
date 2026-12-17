export interface TextSegment {
  text: string;
  marked: boolean;
}

/** One comparable character: lower case with Turkish rules, dotless ı folded into i, any whitespace as a space. */
const fold = (char: string) => (/\s/.test(char) ? ' ' : char.toLocaleLowerCase('tr').replace('ı', 'i'));

/** The text folded with whitespace runs collapsed, and for each folded character the index it came from. */
const normalize = (text: string) => {
  let folded = '';
  const origin: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const char = fold(text[i]!);
    if (char === ' ' && (folded.length === 0 || folded.endsWith(' '))) continue;
    folded += char;
    origin.push(i);
  }
  return { folded, origin };
};

/**
 * Splits page text so the quote a value was read from can be marked. OCR and models space and case text
 * differently, so the comparison ignores both; the marked part keeps the page's own spelling.
 */
export const highlightQuote = (text: string, quote: string | null | undefined): TextSegment[] => {
  if (!text) return [];
  const needle = quote ? normalize(quote).folded.trim() : '';
  if (!needle) return [{ text, marked: false }];

  const { folded, origin } = normalize(text);
  const at = folded.indexOf(needle);
  if (at < 0) return [{ text, marked: false }];

  const start = origin[at]!;
  const end = origin[at + needle.length - 1]! + 1;
  return [
    { text: text.slice(0, start), marked: false },
    { text: text.slice(start, end), marked: true },
    { text: text.slice(end), marked: false },
  ].filter((s) => s.text.length > 0);
};
