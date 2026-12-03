import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ConsoleApp } from './ConsoleApp';

const waiting = () => screen.getByRole('region', { name: 'Waiting for review' });
const decided = () => screen.getByRole('region', { name: 'Decided today' });

describe('review queue', () => {
  it('opens on the first held action with its policy reasons', () => {
    render(<ConsoleApp />);
    expect(within(waiting()).getAllByRole('listitem')).toHaveLength(7);
    expect(screen.getByRole('heading', { level: 2, name: /First Interstate/ })).toBeInTheDocument();
    expect(screen.getByText('Bank account change always needs a reviewer')).toBeInTheDocument();
  });

  it('approves with an edited amount, logs it and moves to the next action', async () => {
    const user = userEvent.setup();
    render(<ConsoleApp />);
    await user.click(within(waiting()).getByRole('button', { name: /Tidewater Brewing/ }));
    const amount = screen.getByLabelText('Amount to refund');
    await user.clear(amount);
    await user.type(amount, '500');
    await user.click(screen.getByRole('button', { name: /Approve and run/ }));

    expect(within(waiting()).getAllByRole('listitem')).toHaveLength(6);

    // It stays on the decided action: a second press of A cannot approve another one.
    expect(screen.getByRole('heading', { level: 2, name: /September refund/ })).toBeInTheDocument();
    expect(screen.getByText(/Approved by Dana Kim/)).toHaveFocus();
    await user.keyboard('a');
    expect(within(waiting()).getAllByRole('listitem')).toHaveLength(6);
    expect(
      screen.getByText(/approved with amount changed from \$512\.80 to \$500\.00/),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Undo/ }));
    expect(within(waiting()).getAllByRole('listitem')).toHaveLength(7);
  });

  it('offers the next waiting action instead of jumping to it', async () => {
    const user = userEvent.setup();
    render(<ConsoleApp />);
    await user.click(screen.getByRole('button', { name: /Approve and run/ }));
    expect(screen.getByRole('heading', { level: 2, name: /First Interstate/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next waiting: Kaimana Surf School' }));
    expect(screen.getByRole('heading', { level: 2, name: /6 missing hours/ })).toBeInTheDocument();
  });

  it('blocks an amount far above the proposal', async () => {
    const user = userEvent.setup();
    render(<ConsoleApp />);
    await user.click(within(waiting()).getByRole('button', { name: /Northbound Freight/ }));
    const amount = screen.getByLabelText('Amount to refund');
    await user.clear(amount);
    await user.type(amount, '9000');
    expect(screen.getByRole('button', { name: /Approve and run/ })).toBeDisabled();
  });

  it('rejects with a reason from the keyboard', async () => {
    const user = userEvent.setup();
    render(<ConsoleApp />);
    await user.keyboard('r');
    await user.selectOptions(screen.getByLabelText('Reason'), 'Confirm with the customer first');
    await user.type(screen.getByLabelText(/Note for the agent/), 'Call the admin on file');
    await user.click(screen.getByRole('button', { name: /Reject action/ }));
    await user.click(within(decided()).getByRole('button', { name: /Fernhill Coffee/ }));
    expect(
      screen.getByText(
        /Rejected by Dana Kim at .*: Confirm with the customer first\. Call the admin on file/,
      ),
    ).toBeInTheDocument();
  });
});
