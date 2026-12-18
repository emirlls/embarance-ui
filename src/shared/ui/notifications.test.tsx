import { act, render, screen } from '@testing-library/react';
import { toast } from 'sonner';
import { describe, expect, it } from 'vitest';
import { Notifications } from './notifications';

describe('Notifications', () => {
  // Page actions such as "Complete review" sit at the top right; a notice there covers the button just pressed.
  it('shows notices at the top centre of the page', async () => {
    render(<Notifications />);
    act(() => { toast.success('İnceleme tamamlandı'); });
    const notice = await screen.findByText('İnceleme tamamlandı');
    const list = notice.closest('[data-sonner-toaster]')!;
    expect(list).toHaveAttribute('data-y-position', 'top');
    expect(list).toHaveAttribute('data-x-position', 'center');
  });
});
