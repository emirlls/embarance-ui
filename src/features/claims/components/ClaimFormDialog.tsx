import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { z } from 'zod';
import { toApiError } from '@/shared/api/errors';
import { ClaimPriority, enumKey, enumValues } from '@/shared/domain/enums';
import { fromDateInput, fromDateTimeInput, toDateInput, toDateTimeInput } from '@/shared/lib/dates';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { Field, Input, NativeSelect, Textarea } from '@/shared/ui/field';
import { useCreateClaim, useUpdateClaim } from '../queries';
import type { ClaimDetail, ClaimInput } from '../types';

const optional = (max: number) => z.string().trim().max(max);

const schema = z.object({
  externalReference: optional(64),
  policyNumber: optional(64),
  insuredName: optional(256),
  plateNumber: optional(16),
  incidentDate: z.string(),
  incidentLocation: optional(512),
  description: optional(4000),
  priority: z.string(),
  slaDueAt: z.string(),
});

type FormValues = z.infer<typeof schema>;

const toForm = (claim?: ClaimDetail): FormValues => ({
  externalReference: claim?.externalReference ?? '',
  policyNumber: claim?.policyNumber ?? '',
  insuredName: claim?.insuredName ?? '',
  plateNumber: claim?.plateNumber ?? '',
  incidentDate: toDateInput(claim?.incidentDate),
  incidentLocation: claim?.incidentLocation ?? '',
  description: claim?.description ?? '',
  priority: String(claim?.priority ?? ClaimPriority.Normal),
  slaDueAt: toDateTimeInput(claim?.slaDueAt),
});

const toInput = (values: FormValues): ClaimInput => {
  const text = (value: string) => value.trim() || null;
  return {
    externalReference: text(values.externalReference),
    policyNumber: text(values.policyNumber),
    insuredName: text(values.insuredName),
    plateNumber: text(values.plateNumber),
    incidentDate: fromDateInput(values.incidentDate),
    incidentLocation: text(values.incidentLocation),
    description: text(values.description),
    priority: Number(values.priority),
    slaDueAt: fromDateTimeInput(values.slaDueAt),
  };
};

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The claim to edit; a new claim when absent. */
  claim?: ClaimDetail;
  onSaved?: (claim: ClaimDetail) => void;
}

export function ClaimFormDialog({ open, onOpenChange, claim, onSaved }: Props) {
  const { t } = useTranslation();
  const create = useCreateClaim();
  const update = useUpdateClaim(claim?.id ?? '');
  const { register, handleSubmit, reset, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: toForm(claim),
  });

  useEffect(() => {
    if (open) reset(toForm(claim));
  }, [open, claim, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      const saved = claim ? await update.mutateAsync(toInput(values)) : await create.mutateAsync(toInput(values));
      toast.success(claim ? t('claims.form.updated') : t('claims.form.created', { number: saved.claimNumber }));
      onOpenChange(false);
      onSaved?.(saved);
    } catch (error) {
      toast.error(toApiError(error).message ?? t('errors.saveFailed'));
    }
  });

  const tooLong = (name: keyof FormValues) => (formState.errors[name] ? t('validation.tooLong') : undefined);

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      wide
      title={claim ? t('claims.form.editTitle', { number: claim.claimNumber }) : t('claims.form.createTitle')}
      description={claim ? undefined : t('claims.form.createDescription')}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button>
          <Button type="submit" form="claim-form" loading={formState.isSubmitting}>
            {claim ? t('common.saveChanges') : t('claims.form.create')}
          </Button>
        </>
      }
    >
      <form id="claim-form" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label={t('claims.fields.policyNumber')} htmlFor="policyNumber" error={tooLong('policyNumber')}>
          <Input id="policyNumber" {...register('policyNumber')} />
        </Field>
        <Field label={t('claims.fields.externalReference')} htmlFor="externalReference" error={tooLong('externalReference')}>
          <Input id="externalReference" {...register('externalReference')} />
        </Field>
        <Field label={t('claims.fields.insuredName')} htmlFor="insuredName" error={tooLong('insuredName')}>
          <Input id="insuredName" autoComplete="off" {...register('insuredName')} />
        </Field>
        <Field label={t('claims.fields.plateNumber')} htmlFor="plateNumber" error={tooLong('plateNumber')} hint={t('claims.form.plateHint')}>
          <Input id="plateNumber" autoComplete="off" {...register('plateNumber')} />
        </Field>
        <Field label={t('claims.fields.incidentDate')} htmlFor="incidentDate">
          <Input id="incidentDate" type="date" {...register('incidentDate')} />
        </Field>
        <Field label={t('claims.fields.incidentLocation')} htmlFor="incidentLocation" error={tooLong('incidentLocation')}>
          <Input id="incidentLocation" {...register('incidentLocation')} />
        </Field>
        <Field label={t('claims.fields.priority')} htmlFor="priority">
          <NativeSelect id="priority" {...register('priority')}>
            {enumValues(ClaimPriority).map((p) => <option key={p} value={p}>{t(enumKey(ClaimPriority, 'ClaimPriority', p))}</option>)}
          </NativeSelect>
        </Field>
        <Field label={t('claims.fields.slaDueAt')} htmlFor="slaDueAt">
          <Input id="slaDueAt" type="datetime-local" {...register('slaDueAt')} />
        </Field>
        <Field label={t('claims.fields.description')} htmlFor="description" error={tooLong('description')} className="sm:col-span-2">
          <Textarea id="description" rows={4} {...register('description')} />
        </Field>
      </form>
    </Dialog>
  );
}
