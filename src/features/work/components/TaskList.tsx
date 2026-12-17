import { Check, Pencil, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { useAppConfig, usePermission } from '@/features/auth/appConfig';
import { useUserName } from '@/features/users/userLookup';
import { toApiError } from '@/shared/api/errors';
import { ClaimTaskStatus, enumKey } from '@/shared/domain/enums';
import { Permissions } from '@/shared/domain/permissions';
import { formatDateTime } from '@/shared/lib/format';
import { cn } from '@/shared/lib/cn';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { useCloseTask } from '../queries';
import type { ClaimTask } from '../types';

export function TaskList({ tasks, showClaim, onEdit }: { tasks: ClaimTask[]; showClaim?: boolean; onEdit?: (task: ClaimTask) => void }) {
  const { t } = useTranslation();
  const userName = useUserName();
  const close = useCloseTask();
  const { data: config } = useAppConfig();
  const canManage = usePermission(Permissions.Claims.ManageTasks);

  const act = async (task: ClaimTask, complete: boolean) => {
    try {
      await close.mutateAsync({ id: task.id, complete });
      toast.success(complete ? t('tasks.completed') : t('tasks.cancelled'));
    } catch (error) {
      toast.error(toApiError(error).message ?? t('errors.saveFailed'));
    }
  };

  return (
    <ul className="divide-y divide-line">
      {tasks.map((task) => {
        const open = task.status === ClaimTaskStatus.Open;
        const canClose = open && (canManage || task.assignedUserId === config?.currentUser.id);
        return (
          <li key={task.id} className="flex flex-wrap items-start gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className={cn('font-medium', !open && 'text-ink-soft line-through')}>{task.title}</p>
              {task.description ? <p className="mt-0.5 max-w-[72ch] whitespace-pre-line text-ink-soft">{task.description}</p> : null}
              <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-soft">
                {showClaim ? <Link to={`/claims/${task.claimFileId}?tab=work`} className="text-petrol hover:underline">{task.claimNumber}</Link> : null}
                <span>{userName(task.assignedUserId) ?? t('claims.unassigned')}</span>
                {task.dueAt ? (
                  <span className={task.isOverdue ? 'font-medium text-risk' : ''}>
                    {task.isOverdue ? t('tasks.overdue', { at: formatDateTime(task.dueAt) }) : t('tasks.due', { at: formatDateTime(task.dueAt) })}
                  </span>
                ) : null}
                {!open && task.closedAt ? <span>{t('tasks.closedBy', { user: userName(task.closedByUserId) ?? '—', at: formatDateTime(task.closedAt) })}</span> : null}
              </p>
            </div>
            {!open ? <Badge>{t(enumKey(ClaimTaskStatus, 'ClaimTaskStatus', task.status))}</Badge> : (
              <div className="flex gap-1">
                {canManage && onEdit ? <Button variant="ghost" size="icon" aria-label={t('common.edit')} onClick={() => onEdit(task)}><Pencil /></Button> : null}
                {canClose ? <Button variant="ghost" size="icon" aria-label={t('tasks.cancel')} onClick={() => void act(task, false)}><X /></Button> : null}
                {canClose ? <Button variant="secondary" size="sm" onClick={() => void act(task, true)}><Check />{t('tasks.complete')}</Button> : null}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
