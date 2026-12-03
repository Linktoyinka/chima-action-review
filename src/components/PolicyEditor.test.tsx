import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DEFAULT_POLICY } from '@/domain/policy';
import { ConsoleApp } from './ConsoleApp';
import { describeChange } from './PolicyEditor';

describe('describeChange', () => {
  it('writes each change in words for the audit log', () => {
    const to = {
      ...DEFAULT_POLICY,
      refundAutoLimit: 600,
      alwaysReview: ['tax_form_correction' as const],
      holdFlags: [...DEFAULT_POLICY.holdFlags, 'new_account' as const],
    };
    expect(describeChange(DEFAULT_POLICY, to)).toBe(
      'refund limit $150.00 to $600.00; bank account change no longer always reviewed; hold on "account under 60 days old"',
    );
    expect(describeChange(DEFAULT_POLICY, DEFAULT_POLICY)).toBe('');
  });
});

describe('policy editor', () => {
  it('previews the effect, then applies it to the live queue', async () => {
    const user = userEvent.setup();
    render(<ConsoleApp />);
    await user.click(screen.getByRole('tab', { name: 'Policy' }));
    expect(screen.getByText('This is the live policy.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Apply to live agents' })).toBeDisabled();

    fireEvent.change(screen.getByLabelText('Refunds above'), { target: { value: '600' } });
    expect(screen.getByText(/fewer held than the live policy/)).toBeInTheDocument();
    expect(screen.getByText(/1 action in today's queue would change lanes/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Apply to live agents' }));
    expect(screen.getByText('This is the live policy.')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Review queue/ }));
    const waiting = screen.getByRole('region', { name: 'Waiting for review' });
    expect(within(waiting).queryByRole('button', { name: /Tidewater Brewing/ })).toBeNull();
    const ran = screen.getByRole('region', { name: 'Ran on their own' });
    expect(within(ran).getByRole('button', { name: /Tidewater Brewing/ })).toBeInTheDocument();
  });
});
