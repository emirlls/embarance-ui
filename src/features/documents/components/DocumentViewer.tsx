import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { Loader2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { highlightQuote } from '../highlight';
import type { DocumentPage, FieldBox } from '../types';

GlobalWorkerOptions.workerSrc = workerUrl;

/** The field being looked at: its box when OCR placed it, and the quote it was read from. */
export interface Focus {
  box: FieldBox | null;
  quote: string | null;
}

function Overlay({ box }: { box: FieldBox | null }) {
  if (!box) return null;
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute rounded-[2px] bg-marker/35 ring-2 ring-marker"
      style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.width * 100}%`, height: `${box.height * 100}%` }}
    />
  );
}

function PdfPage({ pdf, pageNumber, focus }: { pdf: PDFDocumentProxy; pageNumber: number; focus: Focus }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const holder = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = holder.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry!.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!width || !canvas.current) return;
    let cancelled = false;
    let task: { cancel: () => void } | null = null;
    void pdf.getPage(pageNumber).then((page) => {
      if (cancelled || !canvas.current) return;
      const base = page.getViewport({ scale: 1 });
      const ratio = window.devicePixelRatio || 1;
      const viewport = page.getViewport({ scale: (width / base.width) * ratio });
      const target = canvas.current;
      target.width = viewport.width;
      target.height = viewport.height;
      target.style.width = `${width}px`;
      target.style.height = `${viewport.height / ratio}px`;
      const render = page.render({ canvas: target, viewport });
      task = render;
      render.promise.catch(() => undefined);
    });
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [pdf, pageNumber, width]);

  return (
    <div ref={holder} className="relative w-full">
      <canvas ref={canvas} className="block bg-white" />
      <Overlay box={focus.box} />
    </div>
  );
}

/**
 * Opens a PDF from its bytes. The reader is not given a blob: address: the site's content security policy lets
 * scripts fetch only its own and the API's addresses.
 */
function usePdf(file: Blob | undefined) {
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!file) return;
    setFailed(false);
    let task: ReturnType<typeof getDocument> | null = null;
    let closed = false;
    void file.arrayBuffer().then((bytes) => {
      if (closed) return;
      task = getDocument({ data: new Uint8Array(bytes) });
      task.promise.then(setPdf, () => setFailed(true));
    }, () => setFailed(true));
    return () => {
      closed = true;
      setPdf(null);
      void task?.destroy();
    };
  }, [file]);
  return { pdf, failed };
}

/** An address for the file while the component shows it, let go when it no longer does. */
function useObjectUrl(file: Blob | undefined) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!file) return;
    const created = URL.createObjectURL(file);
    setUrl(created);
    return () => {
      URL.revokeObjectURL(created);
      setUrl(undefined);
    };
  }, [file]);
  return url;
}

export function PageText({ page, quote }: { page: DocumentPage | undefined; quote: string | null }) {
  const { t } = useTranslation();
  const mark = useRef<HTMLElement>(null);
  const segments = highlightQuote(page?.text ?? '', quote);
  useEffect(() => {
    mark.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [quote, page?.pageNumber]);

  if (!page?.text) return <p className="p-6 text-ink-soft">{t('review.noText')}</p>;
  return (
    <pre className="whitespace-pre-wrap break-words p-6 font-sans leading-relaxed text-ink">
      {segments.map((s, i) => s.marked
        ? <mark key={i} ref={mark} className="rounded-[2px] bg-marker px-0.5 text-on-marker">{s.text}</mark>
        : <span key={i}>{s.text}</span>)}
    </pre>
  );
}

interface ViewerProps {
  file: Blob | undefined;
  contentType: string | undefined;
  pageNumber: number;
  page: DocumentPage | undefined;
  focus: Focus;
  mode: 'document' | 'text';
}

export function DocumentViewer({ file, contentType, pageNumber, page, focus, mode }: ViewerProps) {
  const isPdf = contentType === 'application/pdf';
  if (mode === 'text') return <PageText page={page} quote={focus.quote} />;
  return isPdf
    ? <PdfView file={file} pageNumber={pageNumber} focus={focus} />
    : <ImageView file={file} pageNumber={pageNumber} focus={focus} />;
}

function ImageView({ file, pageNumber, focus }: { file: Blob | undefined; pageNumber: number; focus: Focus }) {
  const { t } = useTranslation();
  const url = useObjectUrl(file);
  if (!url) return <Loading label={t('review.loadingFile')} />;
  return (
    <div className="relative">
      <img src={url} alt={t('review.pageImage', { page: pageNumber })} className="block w-full bg-white" />
      <Overlay box={focus.box} />
    </div>
  );
}

function PdfView({ file, pageNumber, focus }: { file: Blob | undefined; pageNumber: number; focus: Focus }) {
  const { t } = useTranslation();
  const { pdf, failed } = usePdf(file);
  if (failed) return <p className="p-6 text-risk">{t('review.renderFailed')}</p>;
  if (!pdf) return <Loading label={t('review.loadingFile')} />;
  return <PdfPage pdf={pdf} pageNumber={Math.min(pageNumber, pdf.numPages)} focus={focus} />;
}

function Loading({ label }: { label: string }) {
  return (
    <div role="status" className={cn('flex items-center justify-center gap-2 p-12 text-ink-soft')}>
      <Loader2 className="size-4 animate-spin" aria-hidden />{label}
    </div>
  );
}
