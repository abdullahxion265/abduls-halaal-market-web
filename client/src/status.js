export const STATUS_TEXT = {
  pending: 'Waiting for a rider',
  with_rider: 'Rider on the way',
  completed: 'Completed',
  cancelled: 'Cancelled',
};
export const PAYMENT_TEXT = { unpaid: 'Unpaid', pending: 'Payment started', paid: 'Paid' };
export const statusTone = (s) => (s === 'completed' ? 'good' : s === 'cancelled' ? undefined : 'warn');
