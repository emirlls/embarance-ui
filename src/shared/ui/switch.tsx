import { cn } from '@/shared/lib/cn';

interface SwitchProps {
  id: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  'aria-describedby'?: string;
}

/** An on/off setting that takes effect at once; its label is a separate element pointing at the id. */
export function Switch({ id, checked, onCheckedChange, disabled, ...rest }: SwitchProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-transparent transition-colors disabled:opacity-50',
        checked ? 'bg-petrol' : 'bg-line-strong',
      )}
      {...rest}
    >
      <span className={cn('inline-block size-5 rounded-full bg-surface shadow-sm transition-transform', checked ? 'translate-x-5' : 'translate-x-0.5')} />
    </button>
  );
}
