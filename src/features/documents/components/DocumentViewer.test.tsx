import { render, screen, waitFor } from '@testing-library/react';
import { getDocument } from 'pdfjs-dist';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '@/shared/i18n';
import { DocumentViewer } from './DocumentViewer';

vi.mock('pdfjs-dist', () => ({ getDocument: vi.fn(), GlobalWorkerOptions: {} }));
vi.mock('pdfjs-dist/build/pdf.worker.min.mjs?url', () => ({ default: '' }));

const focus = { box: null, quote: null };
const props = { pageNumber: 1, page: undefined, focus, mode: 'document' as const };

describe('DocumentViewer', () => {
  beforeEach(() => {
    vi.mocked(getDocument).mockReturnValue({ promise: new Promise(() => undefined), destroy: vi.fn() } as never);
    URL.createObjectURL = vi.fn(() => 'blob:page-image');
    URL.revokeObjectURL = vi.fn();
  });
  afterEach(() => vi.clearAllMocks());

  // The site's content security policy lets scripts fetch nothing but its own and the API's addresses, so the PDF
  // reader is handed the file's bytes instead of a blob: address it would have to fetch.
  it('gives the PDF reader the bytes of the file', async () => {
    const file = new Blob([new Uint8Array([0x25, 0x50, 0x44, 0x46])], { type: 'application/pdf' });
    render(<DocumentViewer file={file} contentType="application/pdf" {...props} />);

    await waitFor(() => expect(getDocument).toHaveBeenCalledOnce());
    const source = vi.mocked(getDocument).mock.calls[0]![0] as { data?: Uint8Array; url?: string };
    expect(source.url).toBeUndefined();
    expect(Array.from(source.data!)).toEqual([0x25, 0x50, 0x44, 0x46]);
  });

  it('shows an image page and lets its address go when it closes', () => {
    const file = new Blob(['jpeg'], { type: 'image/jpeg' });
    const { unmount } = render(<DocumentViewer file={file} contentType="image/jpeg" {...props} />);

    expect(screen.getByRole('img')).toHaveAttribute('src', 'blob:page-image');
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:page-image');
  });
});
