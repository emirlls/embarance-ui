import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useAppConfig, usePermission } from '@/features/auth/appConfig';
import { useUserName } from '@/features/users/userLookup';
import { toApiError } from '@/shared/api/errors';
import { Permissions } from '@/shared/domain/permissions';
import { formatDateTime } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Textarea } from '@/shared/ui/field';
import { Panel, PanelHeader } from '@/shared/ui/panel';
import { EmptyState, ErrorState, LoadingRows } from '@/shared/ui/states';
import { useAddNote, useDeleteNote, useNotes, useTasks } from '../queries';
import type { ClaimTask } from '../types';
import { TaskDialog } from './TaskDialog';
import { TaskList } from './TaskList';

function Notes({ claimId, closed }: { claimId: string; closed: boolean }) {
  const { t } = useTranslation();
  const notes = useNotes(claimId);
  const add = useAddNote(claimId);
  const remove = useDeleteNote();
  const userName = useUserName();
  const { data: config } = useAppConfig();
  const canAdd = usePermission(Permissions.Claims.AddNotes) && !closed;
  const [text, setText] = useState('');

  const submit = async () => {
    if (!text.trim()) return;
    try {
      await add.mutateAsync(text.trim());
      setText('');
    } catch (error) {
      toast.error(toApiError(error).message ?? t('errors.saveFailed'));
    }
  };

  const del = async (id: string) => {
    try {
      await remove.mutateAsync(id);
      toast.success(t('notes.deleted'));
    } catch (error) {
      toast.error(toApiError(error).message ?? t('errors.saveFailed'));
    }
  };

  return (
    <Panel>
      <PanelHeader title={t('notes.title')} />
      {canAdd ? (
        <div className="flex flex-col gap-2 border-b border-line p-4">
          <label htmlFor="new-note" className="sr-only">{t('notes.new')}</label>
          <Textarea id="new-note" maxLength={4000} placeholder={t('notes.placeholder')} value={text} onChange={(e) => setText(e.target.value)} />
          <Button className="self-end" size="sm" loading={add.isPending} disabled={!text.trim()} onClick={() => void submit()}>{t('notes.add')}</Button>
        </div>
      ) : null}
      {notes.isPending ? <LoadingRows rows={2} /> : notes.isError ? <ErrorState error={notes.error} onRetry={() => void notes.refetch()} /> : notes.data.length === 0 ? (
        <EmptyState title={t('notes.empty')} />
      ) : (
        <ul className="divide-y divide-line">
          {notes.data.map((note) => (
            <li key={note.id} className="flex gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="max-w-[72ch] whitespace-pre-line">{note.text}</p>
                <p className="mt-1 text-[13px] text-ink-soft">{userName(note.creatorId)}, {formatDateTime(note.creationTime)}</p>
              </div>
              {canAdd && note.creatorId === config?.currentUser.id ? (
                <Button variant="ghost" size="icon" aria-label={t('notes.delete')} onClick={() => void del(note.id)}><Trash2 /></Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function WorkTab({ claimId, closed }: { claimId: string; closed: boolean }) {
  const { t } = useTranslation();
  const tasks = useTasks(claimId);
  const canManage = usePermission(Permissions.Claims.ManageTasks) && !closed;
  const [editing, setEditing] = useState<ClaimTask | 'new' | null>(null);

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Panel className="self-start">
        <PanelHeader title={t('tasks.titlePlural')} actions={canManage ? <Button size="sm" onClick={() => setEditing('new')}><Plus />{t('tasks.new')}</Button> : null} />
        {tasks.isPending ? <LoadingRows rows={2} /> : tasks.isError ? <ErrorState error={tasks.error} onRetry={() => void tasks.refetch()} /> : tasks.data.length === 0 ? (
          <EmptyState title={t('tasks.empty')} />
        ) : (
          <TaskList tasks={tasks.data} onEdit={canManage ? setEditing : undefined} />
        )}
      </Panel>
      <Notes claimId={claimId} closed={closed} />
      <TaskDialog claimId={claimId} task={editing === 'new' || editing === null ? undefined : editing} open={editing !== null} onOpenChange={(o) => !o && setEditing(null)} />
    </div>
  );
}
