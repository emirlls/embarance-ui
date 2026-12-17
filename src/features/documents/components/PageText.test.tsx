import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import '@/shared/i18n';
import { PageText } from './DocumentViewer';

vi.mock('pdfjs-dist', () => ({ getDocument: vi.fn(), GlobalWorkerOptions: {} }));
vi.mock('pdfjs-dist/build/pdf.worker.min.mjs?url', () => ({ default: '' }));

const page = { pageNumber: 1, method: 1, text: 'Kaza yeri: Kadikoy Moda Caddesi No 12', ocrConfidence: null, blocks: [] };

describe('PageText', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn();
  });

  it('marks the quote in the page text', () => {
    render(<PageText page={page} quote="Moda Caddesi" />);
    expect(screen.getByText('Moda Caddesi').tagName).toBe('MARK');
  });

  // Newer browsers return a promise from scrollIntoView; the effect must not hand it to React as a cleanup.
  it('unmounts cleanly when scrolling to the quote returns a promise', () => {
    Element.prototype.scrollIntoView = vi.fn(() => Promise.resolve()) as unknown as Element['scrollIntoView'];
    const { rerender, unmount } = render(<PageText page={page} quote="Moda Caddesi" />);
    rerender(<PageText page={page} quote="Kadikoy" />);
    expect(() => unmount()).not.toThrow();
  });
});
