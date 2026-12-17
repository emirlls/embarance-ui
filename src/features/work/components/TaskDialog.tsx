import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { displayUserName, useUsers } from '@/features/users/userLookup';
import { toApiError } from '@/shared/api/errors';
import { fromDateTimeInput, toDateTimeInput } from '@/shared/lib/dates';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Field, Input, NativeSelect, Textarea } from '@/shared/ui/field';
import { useSaveTask } from '../queries';
import type { ClaimTask } from '../types';

export function TaskDialog({ claimId, task, open, onOpenChange }: {
  claimId: string;
  task?: ClaimTask;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useTranslation();
  const users = useUsers();
  const save = useSaveTask(claimId);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignee, setAssignee] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(task?.title ?? '');
    setDescription(task?.description ?? '');
    setAssignee(task?.assignedUserId ?? '');
    setDueAt(toDateTimeInput(task?.dueAt));
    setTouched(false);
  }, [open, task]);

  const submit = async () => {
    setTouched(true);
    if (!title.trim()) return;
    try {
      await save.mutateAsync({
        id: task?.id,
        input: { title: title.trim(), description: description.trim() || null, assignedUserId: assignee || null, dueAt: fromDateTimeInput(dueAt) },
      });
      toast.success(task ? t('tasks.updated') : t('tasks.created'));
      onOpenChange(false);
    } catch (error) {
      toast.error(toApiError(error).message ?? t('errors.saveFailed'));
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={task ? t('tasks.editTitle') : t('tasks.newTitle')}
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button><Button loading={save.isPending} onClick={() => void submit()}>{task ? t('common.saveChanges') : t('tasks.create')}</Button></>}
    >
      <div className="flex flex-col gap-4">
        <Field label={t('tasks.title')} htmlFor="task-title" error={touched && !title.trim() ? t('validation.required') : undefined}>
          <Input id="task-title" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} aria-invalid={touched && !title.trim()} />
        </Field>
        <Field label={t('tasks.description')} htmlFor="task-description">
          <Textarea id="task-description" maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('tasks.assignee')} htmlFor="task-assignee">
            <NativeSelect id="task-assignee" value={assignee} onChange={(e) => setAssignee(e.target.value)}>
              <option value="">{t('claims.unassigned')}</option>
              {users.data?.map((u) => <option key={u.id} value={u.id}>{displayUserName(u)}</option>)}
            </NativeSelect>
          </Field>
          <Field label={t('tasks.dueAt')} htmlFor="task-due">
            <Input id="task-due" type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
          </Field>
        </div>
      </div>
    </Dialog>
  );
}
