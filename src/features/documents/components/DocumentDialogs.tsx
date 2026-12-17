import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { toApiError } from '@/shared/api/errors';
import { DocumentCategory, enumKey, enumValues } from '@/shared/domain/enums';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Field, NativeSelect, Textarea } from '@/shared/ui/field';
import { documentsApi } from '../api';
import { useDocumentAction } from '../queries';
import type { ClaimDocument } from '../types';

export function CategoryDialog({ document, open, onOpenChange }: { document: ClaimDocument; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation();
  const classify = useDocumentAction((category: number) => documentsApi.classify(document.id, category));
  const [category, setCategory] = useState(document.category);
  useEffect(() => { if (open) setCategory(document.category); }, [open, document.category]);

  const save = async () => {
    try {
      await classify.mutateAsync(category);
      toast.success(t('documents.categoryChanged'));
      onOpenChange(false);
    } catch (error) {
      toast.error(toApiError(error).message ?? t('errors.saveFailed'));
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('documents.changeCategory')}
      description={t('documents.changeCategoryDetail')}
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button><Button loading={classify.isPending} onClick={() => void save()}>{t('documents.confirmCategory')}</Button></>}
    >
      <Field label={t('documents.category')} htmlFor="doc-category">
        <NativeSelect id="doc-category" value={category} onChange={(e) => setCategory(Number(e.target.value))}>
          {enumValues(DocumentCategory).filter((c) => c !== DocumentCategory.Unknown).map((c) => (
            <option key={c} value={c}>{t(enumKey(DocumentCategory, 'DocumentCategory', c))}</option>
          ))}
        </NativeSelect>
      </Field>
    </Dialog>
  );
}

export function RejectDialog({ document, open, onOpenChange }: { document: ClaimDocument; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation();
  const reject = useDocumentAction((reason: string) => documentsApi.reject(document.id, reason));
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  useEffect(() => { if (open) { setReason(''); setTouched(false); } }, [open]);

  const save = async () => {
    setTouched(true);
    if (!reason.trim()) return;
    try {
      await reject.mutateAsync(reason.trim());
      toast.success(t('documents.rejected'));
      onOpenChange(false);
    } catch (error) {
      toast.error(toApiError(error).message ?? t('errors.saveFailed'));
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('documents.rejectTitle')}
      description={t('documents.rejectDetail')}
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button><Button variant="danger" loading={reject.isPending} onClick={() => void save()}>{t('documents.reject')}</Button></>}
    >
      <Field label={t('documents.rejectReason')} htmlFor="reject-reason" error={touched && !reason.trim() ? t('validation.required') : undefined}>
        <Textarea id="reject-reason" maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} aria-invalid={touched && !reason.trim()} />
      </Field>
    </Dialog>
  );
}
