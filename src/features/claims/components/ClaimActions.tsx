import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { displayUserName, useUsers } from '@/features/users/userLookup';
import { toApiError } from '@/shared/api/errors';
import { ClaimStatus, enumKey, nextClaimStatuses } from '@/shared/domain/enums';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Field, NativeSelect, Textarea } from '@/shared/ui/field';
import { useAssignClaim, useChangeClaimStatus } from '../queries';
import type { ClaimDetail } from '../types';

export function AssignDialog({ claim, open, onOpenChange }: { claim: ClaimDetail; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation();
  const users = useUsers();
  const assign = useAssignClaim(claim.id);
  const [userId, setUserId] = useState(claim.assignedUserId ?? '');

  useEffect(() => {
    if (open) setUserId(claim.assignedUserId ?? '');
  }, [open, claim.assignedUserId]);

  const save = async () => {
    try {
      await assign.mutateAsync(userId || null);
      toast.success(userId ? t('claims.assign.assigned') : t('claims.assign.unassigned'));
      onOpenChange(false);
    } catch (error) {
      toast.error(toApiError(error).message ?? t('errors.saveFailed'));
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('claims.assign.title', { number: claim.claimNumber })}
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button><Button loading={assign.isPending} onClick={() => void save()}>{t('claims.assign.submit')}</Button></>}
    >
      <Field label={t('claims.fields.assignee')} htmlFor="assignee">
        <NativeSelect id="assignee" value={userId} onChange={(e) => setUserId(e.target.value)}>
          <option value="">{t('claims.unassigned')}</option>
          {users.data?.map((u) => <option key={u.id} value={u.id}>{displayUserName(u)}</option>)}
        </NativeSelect>
      </Field>
    </Dialog>
  );
}

export function StatusDialog({ claim, open, onOpenChange }: { claim: ClaimDetail; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useTranslation();
  const change = useChangeClaimStatus(claim.id);
  const options = nextClaimStatuses(claim.status);
  const [status, setStatus] = useState<number | undefined>(options[0]);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (open) {
      setStatus(nextClaimStatuses(claim.status)[0]);
      setNote('');
    }
  }, [open, claim.status]);

  const save = async () => {
    if (status === undefined) return;
    try {
      await change.mutateAsync({ status, note: note.trim() || null });
      toast.success(t('claims.status.changed', { status: t(enumKey(ClaimStatus, 'ClaimStatus', status)) }));
      onOpenChange(false);
    } catch (error) {
      toast.error(toApiError(error).message ?? t('errors.saveFailed'));
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('claims.status.title')}
      description={t('claims.status.current', { status: t(enumKey(ClaimStatus, 'ClaimStatus', claim.status)) })}
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button><Button loading={change.isPending} disabled={status === undefined} onClick={() => void save()}>{t('claims.status.submit')}</Button></>}
    >
      <div className="flex flex-col gap-4">
        <Field label={t('claims.status.next')} htmlFor="next-status">
          <NativeSelect id="next-status" value={status ?? ''} onChange={(e) => setStatus(Number(e.target.value))}>
            {options.map((s) => <option key={s} value={s}>{t(enumKey(ClaimStatus, 'ClaimStatus', s))}</option>)}
          </NativeSelect>
        </Field>
        <Field label={t('claims.status.note')} htmlFor="status-note" hint={t('claims.status.noteHint')}>
          <Textarea id="status-note" maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
      </div>
    </Dialog>
  );
}
