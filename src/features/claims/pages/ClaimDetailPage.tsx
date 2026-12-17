import { ArrowLeft, Pencil, RefreshCcw, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams, useSearchParams } from 'react-router';
import { usePermission } from '@/features/auth/appConfig';
import { useClaimAnalysis, useFindings } from '@/features/analysis/queries';
import { AnalysisTab } from '@/features/analysis/components/AnalysisTab';
import { FindingsTab } from '@/features/analysis/components/FindingsTab';
import { MissingTab } from '@/features/analysis/components/MissingTab';
import { ClaimAuditTab } from '@/features/audit/ClaimAuditTab';
import { DocumentsTab } from '@/features/documents/components/DocumentsTab';
import { WorkTab } from '@/features/work/components/WorkTab';
import { useUserName } from '@/features/users/userLookup';
import { ClaimStatusBadge, PriorityBadge, SlaIndicator } from '@/shared/domain/badges';
import { FindingKind, FindingReviewStatus, isClaimClosed } from '@/shared/domain/enums';
import { Permissions } from '@/shared/domain/permissions';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Panel } from '@/shared/ui/panel';
import { ErrorState, Skeleton } from '@/shared/ui/states';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import { AssignDialog, StatusDialog } from '../components/ClaimActions';
import { ClaimFormDialog } from '../components/ClaimFormDialog';
import { OverviewTab } from '../components/OverviewTab';
import { TimelineTab } from '../components/TimelineTab';
import { useClaim } from '../queries';

const Tab = {
  Overview: 'overview', Documents: 'documents', Analysis: 'analysis', Missing: 'missing', Inconsistencies: 'inconsistencies',
  Work: 'work', Timeline: 'timeline', Audit: 'audit',
} as const;

function Count({ value, tone = 'neutral' }: { value: number; tone?: 'neutral' | 'marker' | 'caution' }) {
  return value > 0 ? <Badge tone={tone} className="px-1.5 py-0">{value}</Badge> : null;
}

export function ClaimDetailPage() {
  const { claimId = '' } = useParams();
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const claim = useClaim(claimId);
  const analysis = useClaimAnalysis(claimId);
  const findings = useFindings(claimId);
  const userName = useUserName();
  const [dialog, setDialog] = useState<'edit' | 'assign' | 'status' | null>(null);
  const canUpdate = usePermission(Permissions.Claims.Update);
  const canAssign = usePermission(Permissions.Claims.Assign);
  const canChangeStatus = usePermission(Permissions.Claims.ChangeStatus);
  const canAudit = usePermission(Permissions.AuditLogs);
  const tab = params.get('tab') ?? Tab.Overview;

  if (claim.isPending) return <div className="flex flex-col gap-3"><Skeleton className="h-8 w-64" /><Skeleton className="h-40" /></div>;
  if (claim.isError) return <Panel><ErrorState error={claim.error} onRetry={() => void claim.refetch()} /></Panel>;

  const c = claim.data;
  const closed = isClaimClosed(c.status);
  const openFindings = (findings.data ?? []).filter((f) => f.reviewStatus === FindingReviewStatus.Open);
  const inconsistencies = openFindings.filter((f) => f.kind === FindingKind.Inconsistency || f.kind === FindingKind.UnreadableDocument).length;
  const missing = openFindings.filter((f) => f.kind === FindingKind.MissingDocument || f.kind === FindingKind.MissingField).length;

  return (
    <>
      <Link to="/claims" className="mb-3 inline-flex items-center gap-1 text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4" />{t('claims.backToList')}
      </Link>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[22px]">{c.claimNumber}</h1>
            <ClaimStatusBadge status={c.status} />
            <PriorityBadge priority={c.priority} />
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-ink-soft">
            <span>{c.insuredName ?? t('claims.noInsured')}</span>
            {c.policyNumber ? <span>{t('claims.fields.policyNumber')}: {c.policyNumber}</span> : null}
            <span className="inline-flex items-center gap-1"><UserRound className="size-4" aria-hidden />{userName(c.assignedUserId) ?? t('claims.unassigned')}</span>
            <SlaIndicator slaDueAt={c.slaDueAt} status={c.status} />
          </p>
        </div>
        {!closed ? (
          <div className="flex flex-wrap gap-2">
            {canUpdate ? <Button variant="secondary" onClick={() => setDialog('edit')}><Pencil />{t('common.edit')}</Button> : null}
            {canAssign ? <Button variant="secondary" onClick={() => setDialog('assign')}><UserRound />{t('claims.assign.action')}</Button> : null}
            {canChangeStatus ? <Button onClick={() => setDialog('status')}><RefreshCcw />{t('claims.status.action')}</Button> : null}
          </div>
        ) : null}
      </div>

      <Tabs value={tab} onValueChange={(value) => setParams({ tab: value }, { replace: true })}>
        <TabsList aria-label={t('claims.tabs.label')}>
          <TabsTrigger value={Tab.Overview}>{t('claims.tabs.overview')}</TabsTrigger>
          <TabsTrigger value={Tab.Documents}>{t('claims.tabs.documents')}</TabsTrigger>
          <TabsTrigger value={Tab.Analysis}>{t('claims.tabs.analysis')}</TabsTrigger>
          <TabsTrigger value={Tab.Missing}>{t('claims.tabs.missing')}<Count value={missing} tone="caution" /></TabsTrigger>
          <TabsTrigger value={Tab.Inconsistencies}>{t('claims.tabs.inconsistencies')}<Count value={inconsistencies} tone="marker" /></TabsTrigger>
          <TabsTrigger value={Tab.Work}>{t('claims.tabs.work')}</TabsTrigger>
          <TabsTrigger value={Tab.Timeline}>{t('claims.tabs.timeline')}</TabsTrigger>
          {canAudit ? <TabsTrigger value={Tab.Audit}>{t('claims.tabs.audit')}</TabsTrigger> : null}
        </TabsList>
        <TabsContent value={Tab.Overview}><OverviewTab claim={c} analysis={analysis} /></TabsContent>
        <TabsContent value={Tab.Documents}><DocumentsTab claim={c} /></TabsContent>
        <TabsContent value={Tab.Analysis}><AnalysisTab claimId={c.id} closed={closed} /></TabsContent>
        <TabsContent value={Tab.Missing}><MissingTab claimId={c.id} /></TabsContent>
        <TabsContent value={Tab.Inconsistencies}><FindingsTab claimId={c.id} closed={closed} /></TabsContent>
        <TabsContent value={Tab.Work}><WorkTab claimId={c.id} closed={closed} /></TabsContent>
        <TabsContent value={Tab.Timeline}><TimelineTab claimId={c.id} /></TabsContent>
        {canAudit ? <TabsContent value={Tab.Audit}><ClaimAuditTab claimId={c.id} /></TabsContent> : null}
      </Tabs>

      <ClaimFormDialog open={dialog === 'edit'} onOpenChange={(o) => setDialog(o ? 'edit' : null)} claim={c} />
      <AssignDialog claim={c} open={dialog === 'assign'} onOpenChange={(o) => setDialog(o ? 'assign' : null)} />
      <StatusDialog claim={c} open={dialog === 'status'} onOpenChange={(o) => setDialog(o ? 'status' : null)} />
    </>
  );
}
