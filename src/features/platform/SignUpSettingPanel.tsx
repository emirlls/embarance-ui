import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { signUpStatusKey } from '@/features/auth/signUpApi';
import { toApiError } from '@/shared/api/errors';
import { Panel } from '@/shared/ui/panel';
import { Skeleton } from '@/shared/ui/states';
import { Switch } from '@/shared/ui/switch';
import { getPlatformSettings, platformSettingsKey, updatePlatformSettings, type PlatformSettings } from './platformSettingsApi';

/** Whether visitors may open their own organization, or only the platform administrator opens them. */
export function SignUpSettingPanel() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const settings = useQuery({ queryKey: platformSettingsKey, queryFn: getPlatformSettings });
  const update = useMutation({
    mutationFn: (input: PlatformSettings) => updatePlatformSettings(input),
    onSuccess: (saved) => {
      queryClient.setQueryData(platformSettingsKey, saved);
      void queryClient.invalidateQueries({ queryKey: signUpStatusKey });
      toast.success(saved.isOrganizationSignUpEnabled ? t('platform.signUpOpened') : t('platform.signUpClosed'));
    },
    onError: (error) => toast.error(toApiError(error).message ?? t('errors.saveFailed')),
  });

  if (settings.isPending) return <Skeleton className="mb-5 h-20" />;
  if (settings.isError) return null;
  const enabled = settings.data.isOrganizationSignUpEnabled;

  return (
    <Panel className="mb-5 flex items-start gap-4 p-4">
      <Switch
        id="sign-up-enabled"
        checked={enabled}
        disabled={update.isPending}
        aria-describedby="sign-up-enabled-state"
        onCheckedChange={(checked) => update.mutate({ isOrganizationSignUpEnabled: checked })}
      />
      <div className="min-w-0">
        <label htmlFor="sign-up-enabled" className="font-medium">{t('platform.signUpLabel')}</label>
        <p id="sign-up-enabled-state" className="text-ink-soft">{enabled ? t('platform.signUpOnDetail') : t('platform.signUpOffDetail')}</p>
      </div>
    </Panel>
  );
}
