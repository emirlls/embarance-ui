import { Check, PenLine, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useUserName } from '@/features/users/userLookup';
import { FieldDecisionKind, FieldReviewReason, enumKey } from '@/shared/domain/enums';
import { fieldsOf } from '@/shared/domain/fieldSchemas';
import { formatDateTime, formatPercent } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Field, Input, NativeSelect, Textarea } from '@/shared/ui/field';
import { formatHintKey } from '../fieldFormats';
import type { ReviewedField } from '../types';

export interface DecideInput {
  fieldKey: string;
  kind: number;
  value: string | null;
  note: string | null;
}

const decided = (field: ReviewedField) => field.decisions.length > 0;

function DecisionBadge({ field }: { field: ReviewedField }) {
  const { t } = useTranslation();
  if (!decided(field)) {
    return field.needsReview
      ? <Badge tone="marker">{t(enumKey(FieldReviewReason, 'FieldReviewReason', field.reviewReason))}</Badge>
      : null;
  }
  const tone = field.decision === FieldDecisionKind.Rejected ? 'risk' : field.decision === FieldDecisionKind.Corrected ? 'info' : 'ok';
  return <Badge tone={tone}>{t(enumKey(FieldDecisionKind, 'FieldDecisionKind', field.decision))}</Badge>;
}

function FieldEditor({ field, editable, busy, onDecide }: {
  field: ReviewedField;
  editable: boolean;
  busy: boolean;
  onDecide: (input: DecideInput) => Promise<boolean>;
}) {
  const { t } = useTranslation();
  const userName = useUserName();
  const [mode, setMode] = useState<'correct' | 'reject' | null>(null);
  const [value, setValue] = useState(field.isMasked ? '' : (field.value ?? ''));
  const [note, setNote] = useState('');
  const formatKey = formatHintKey(field.type);
  const format = formatKey ? t(formatKey) : undefined;
  const invalid = !decided(field) && field.reviewReason === FieldReviewReason.InvalidValue;
  const isRejected = decided(field) && field.decision === FieldDecisionKind.Rejected;
  const canConfirm = editable && !isRejected && field.normalizedValue !== null && !(decided(field) && field.decision === FieldDecisionKind.Confirmed);

  const submit = async (kind: number) => {
    const ok = await onDecide({ fieldKey: field.key, kind, value: kind === FieldDecisionKind.Corrected ? value.trim() : null, note: note.trim() || null });
    if (ok) { setMode(null); setNote(''); }
  };

  return (
    <div className="flex flex-col gap-3 border-t border-line bg-paper/60 px-4 py-3">
      {invalid && format ? (
        <p role="note" className="rounded-control bg-marker-soft px-2.5 py-1.5 text-[13px] text-ink">{t('review.expectedFormat', { format })}</p>
      ) : null}
      {field.modelValue !== null && field.modelValue !== field.value ? (
        <p className="text-[13px] text-ink-soft">{t('review.modelRead')}: <span className="text-ink">{field.modelValue}</span></p>
      ) : null}
      {field.sourceText ? (
        <blockquote className="border-l-2 border-marker pl-2 text-[13px]"><mark className="bg-marker-soft px-0.5 text-ink">{field.sourceText}</mark></blockquote>
      ) : <p className="text-[13px] text-ink-faint">{t('review.noSource')}</p>}

      {editable && mode === null ? (
        <div className="flex flex-wrap gap-2">
          {canConfirm ? <Button size="sm" loading={busy} onClick={() => void submit(FieldDecisionKind.Confirmed)}><Check />{t('review.confirm')}</Button> : null}
          <Button size="sm" variant="secondary" onClick={() => setMode('correct')}><PenLine />{t('review.correct')}</Button>
          {!isRejected ? <Button size="sm" variant="secondary" onClick={() => setMode('reject')}><X />{t('review.reject')}</Button> : null}
        </div>
      ) : null}

      {mode === 'correct' ? (
        <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (value.trim()) void submit(FieldDecisionKind.Corrected); }}>
          <Field label={t('review.correctValue')} htmlFor={`value-${field.key}`} hint={format}>
            <Input id={`value-${field.key}`} autoFocus value={value} onChange={(e) => setValue(e.target.value)} />
          </Field>
          <Field label={t('review.note')} htmlFor={`note-${field.key}`}>
            <Input id={`note-${field.key}`} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setMode(null)}>{t('common.cancel')}</Button>
            <Button size="sm" type="submit" loading={busy} disabled={!value.trim()}>{t('review.saveCorrection')}</Button>
          </div>
        </form>
      ) : null}

      {mode === 'reject' ? (
        <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (note.trim()) void submit(FieldDecisionKind.Rejected); }}>
          <Field label={t('review.rejectReason')} htmlFor={`reason-${field.key}`} hint={t('review.rejectHint')}>
            <Textarea id={`reason-${field.key}`} autoFocus rows={2} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setMode(null)}>{t('common.cancel')}</Button>
            <Button size="sm" variant="danger" type="submit" loading={busy} disabled={!note.trim()}>{t('review.reject')}</Button>
          </div>
        </form>
      ) : null}

      {field.decisions.length > 0 ? (
        <details className="text-[13px]">
          <summary className="cursor-pointer text-ink-soft">{t('review.history', { count: field.decisions.length })}</summary>
          <ol className="mt-2 flex flex-col gap-1.5">
            {[...field.decisions].reverse().map((d) => (
              <li key={d.id}>
                <span className="font-medium">{t(enumKey(FieldDecisionKind, 'FieldDecisionKind', d.kind))}</span>
                {d.value ? <span>: {d.value}</span> : null}
                <span className="text-ink-soft"> ({userName(d.decidedByUserId) ?? '—'}, {formatDateTime(d.decidedAt)})</span>
                {d.note ? <p className="text-ink-soft">{d.note}</p> : null}
              </li>
            ))}
          </ol>
        </details>
      ) : null}
    </div>
  );
}

function AddField({ category, existing, busy, onDecide }: { category: number; existing: string[]; busy: boolean; onDecide: (input: DecideInput) => Promise<boolean> }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const options = fieldsOf(category).filter((k) => !existing.includes(k));
  const [key, setKey] = useState('');
  const [value, setValue] = useState('');
  const [note, setNote] = useState('');

  if (options.length === 0) return null;
  if (!open) {
    return <Button variant="ghost" size="sm" className="m-3 self-start" onClick={() => { setOpen(true); setKey(options[0] ?? ''); }}><Plus />{t('review.addField')}</Button>;
  }
  return (
    <form
      className="flex flex-col gap-2 border-t border-line p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!key || !value.trim()) return;
        if (await onDecide({ fieldKey: key, kind: FieldDecisionKind.Corrected, value: value.trim(), note: note.trim() || null })) {
          setOpen(false); setValue(''); setNote('');
        }
      }}
    >
      <p className="font-medium">{t('review.addFieldTitle')}</p>
      <Field label={t('review.field')} htmlFor="add-key">
        <NativeSelect id="add-key" value={key} onChange={(e) => setKey(e.target.value)}>
          {options.map((k) => <option key={k} value={k}>{t(`fieldKeys.${k}`)}</option>)}
        </NativeSelect>
      </Field>
      <Field label={t('review.value')} htmlFor="add-value"><Input id="add-value" value={value} onChange={(e) => setValue(e.target.value)} /></Field>
      <Field label={t('review.note')} htmlFor="add-note"><Input id="add-note" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>{t('common.cancel')}</Button>
        <Button size="sm" type="submit" loading={busy} disabled={!value.trim()}>{t('review.add')}</Button>
      </div>
    </form>
  );
}

interface FieldPanelProps {
  fields: ReviewedField[];
  selectedKey: string | null;
  onSelect: (key: string) => void;
  editable: boolean;
  busy: boolean;
  category: number;
  onDecide: (input: DecideInput) => Promise<boolean>;
}

/** The values read from the document, doubtful ones first, each with what the model read and what people decided. */
export function FieldPanel({ fields, selectedKey, onSelect, editable, busy, category, onDecide }: FieldPanelProps) {
  const { t } = useTranslation();
  const sorted = [...fields].sort((a, b) => Number(b.needsReview && !decided(b)) - Number(a.needsReview && !decided(a)));
  return (
    <div className="flex flex-col">
      {sorted.length === 0 ? <p className="p-4 text-ink-soft">{t('review.noFields')}</p> : (
        <ul className="divide-y divide-line">
          {sorted.map((field) => {
            const selected = field.key === selectedKey;
            const pending = field.needsReview && !decided(field);
            return (
              <li key={field.key} className={cn(pending && 'border-l-2 border-l-marker')}>
                <button
                  type="button"
                  aria-expanded={selected}
                  onClick={() => onSelect(field.key)}
                  className={cn('flex w-full items-start gap-3 px-4 py-2.5 text-left hover:bg-paper', selected && 'bg-petrol-soft/60')}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] text-ink-soft">{t(`fieldKeys.${field.key}`, { defaultValue: field.key })}</p>
                    <p className={cn('break-words font-medium', field.value === null && 'text-ink-faint', decided(field) && field.decision === FieldDecisionKind.Rejected && 'line-through')}>
                      {field.value ?? '—'}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <DecisionBadge field={field} />
                    {field.extractedFieldId ? <span className="text-[12px] text-ink-faint">{formatPercent(field.confidence)}</span> : null}
                  </div>
                </button>
                {selected ? <FieldEditor key={`${field.key}-${field.decisions.length}`} field={field} editable={editable} busy={busy} onDecide={onDecide} /> : null}
              </li>
            );
          })}
        </ul>
      )}
      {editable ? <AddField category={category} existing={fields.map((f) => f.key)} busy={busy} onDecide={onDecide} /> : null}
    </div>
  );
}
