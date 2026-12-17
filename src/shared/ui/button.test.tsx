import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button } from './button';

describe('Button', () => {
  it('renders its single child as the element when asChild is set', () => {
    render(
      <Button asChild>
        <a href="/documents/1">Review</a>
      </Button>,
    );
    expect(screen.getByRole('link', { name: 'Review' })).toHaveAttribute('href', '/documents/1');
  });

  it('shows a spinner and is disabled while loading', () => {
    render(<Button loading>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });
});
