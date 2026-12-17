import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

export const Menu = DropdownMenu.Root;
export const MenuTrigger = DropdownMenu.Trigger;

export function MenuContent({ children, className, side = 'bottom', align = 'end' }: {
  children: ReactNode;
  className?: string;
  side?: 'top' | 'bottom';
  align?: 'start' | 'end';
}) {
  return (
    <DropdownMenu.Portal>
      <DropdownMenu.Content side={side} align={align} sideOffset={4} className={cn('z-50 min-w-44 rounded-control border border-line bg-surface p-1', className)}>
        {children}
      </DropdownMenu.Content>
    </DropdownMenu.Portal>
  );
}

export function MenuItem({ className, danger, ...props }: ComponentProps<typeof DropdownMenu.Item> & { danger?: boolean }) {
  return (
    <DropdownMenu.Item
      className={cn(
        'flex cursor-pointer select-none items-center gap-2 rounded-[4px] px-2.5 py-1.5 outline-none data-[highlighted]:bg-petrol-soft data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:size-4',
        danger && 'text-risk data-[highlighted]:bg-risk-soft',
        className,
      )}
      {...props}
    />
  );
}
