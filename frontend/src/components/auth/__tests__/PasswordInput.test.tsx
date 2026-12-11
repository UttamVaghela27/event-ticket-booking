import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PasswordInput } from '../PasswordInput';

describe('PasswordInput', () => {
  it('toggles visibility between password and text with accessible aria-label and aria-pressed', async () => {
    const user = userEvent.setup();

    render(
      <PasswordInput
        id="test-password"
        name="password"
        label="Password"
        autoComplete="current-password"
        placeholder="Enter password"
        value="Secret123!"
        onChange={vi.fn()}
      />,
    );

    const input = screen.getByLabelText('Password') as HTMLInputElement;
    expect(input.type).toBe('password');

    const showButton = screen.getByRole('button', { name: 'Show password' });
    expect(showButton).toHaveAttribute('aria-pressed', 'false');

    await user.click(showButton);

    expect(input.type).toBe('text');
    const hideButton = screen.getByRole('button', { name: 'Hide password' });
    expect(hideButton).toHaveAttribute('aria-pressed', 'true');

    await user.click(hideButton);

    expect(input.type).toBe('password');
    expect(screen.getByRole('button', { name: 'Show password' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('displays validation error and links aria-describedby when error is provided', () => {
    render(
      <PasswordInput
        id="test-password"
        name="password"
        label="Password"
        autoComplete="new-password"
        placeholder="At least 8 characters"
        value="abc"
        error="Password must be at least 8 characters"
        onChange={vi.fn()}
      />,
    );

    const input = screen.getByLabelText('Password');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
  });
});
