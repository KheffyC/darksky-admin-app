'use client';
import React from 'react';
import { formatCalendarDate, formatTimestamp } from '@/lib/dates';

interface Payment {
  id: string;
  amountPaid: number;
  paymentDate: string;
  paymentMethod: string;
  isLate: boolean;
  note?: string;
  customerName?: string;
  cardLast4?: string;
  schedule?: {
    id: string;
    name: string;
    dueDate: string;
    amount: string;
  } | null;
}

interface PaymentGroup {
  scheduleName: string;
  schedule: {
    id: string;
    name: string;
    dueDate: string;
    amount: string;
  } | null;
  payments: Payment[];
}

interface PaymentTableProps {
  payments: Payment[];
  paymentGroups?: PaymentGroup[];
  onUnassign: (paymentId: string) => void;
  // Covered by everything the member paid, including extra toward earlier schedules
  isScheduleCovered?: (scheduleId: string) => boolean;
}

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatCurrency(value: number) {
  return currencyFormatter.format(Number.isFinite(value) ? value : 0);
}


const PaymentTable: React.FC<PaymentTableProps> = ({ payments, paymentGroups, onUnassign, isScheduleCovered }) => {
  // If we have payment groups, show grouped view
  if (paymentGroups && paymentGroups.length > 0) {
    return (
      <div className="space-y-5">
        {paymentGroups.map((group) => {
          const groupTotal = group.payments.reduce((sum, p) => sum + p.amountPaid, 0);
          const lateCount = group.payments.filter((p) => p.isLate).length;
          const expected = Number(group.schedule?.amount || 0);
          const coveredEarlier = !!group.schedule?.id && groupTotal < expected && !!isScheduleCovered?.(group.schedule.id);
          const remaining = coveredEarlier ? 0 : Math.max(0, expected - groupTotal);
          const isComplete = (expected > 0 && groupTotal >= expected) || coveredEarlier;

          return (
            <div key={group.schedule?.id || 'unassigned'} className="overflow-hidden rounded-2xl border border-line-strong bg-surface">
              {/* Group Header */}
              <div className="border-b border-line-strong bg-canvas p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="text-base font-semibold tracking-[-0.03em] text-ink sm:text-lg">{group.scheduleName}</h3>
                    {group.schedule && (
                      <div className="mt-1 flex flex-wrap gap-3 text-xs text-muted sm:text-sm">
                        <span>Due {formatCalendarDate(group.schedule.dueDate)}</span>
                        <span>Expected {formatCurrency(expected)}</span>
                        {coveredEarlier && <span className="text-paid">Rest covered by earlier payments</span>}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <div className="rounded-2xl border border-line bg-surface px-3 py-2 text-right">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">Collected</p>
                      <p className="font-mono text-sm font-semibold tabular-nums text-paid sm:text-base">{formatCurrency(groupTotal)}</p>
                    </div>
                    <div className="rounded-xl border border-line-strong bg-canvas px-3 py-2 text-right">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted">Remaining</p>
                      <p className="font-mono text-sm font-semibold tabular-nums text-ink sm:text-base">{formatCurrency(remaining)}</p>
                    </div>
                    <div className={`rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.2em] ${isComplete ? 'border-paid-line bg-paid-soft text-paid' : 'border-line bg-surface text-muted'}`}>
                      {isComplete ? 'Paid' : 'Open'}
                    </div>
                    {lateCount > 0 && (
                      <div className="rounded-full border border-flag-line bg-flag-soft px-2.5 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-flag">
                        {lateCount} late
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Group Payments */}
              <div className="p-4">
                <PaymentList 
                  payments={group.payments} 
                  onUnassign={onUnassign}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Fallback to regular payment list
  if (!payments.length) return <p className="text-base font-medium text-muted">No payments recorded yet.</p>;

  return (
    <PaymentList 
      payments={payments} 
      onUnassign={onUnassign}
    />
  );
};

// Separate component for rendering payment lists
const PaymentList: React.FC<{
  payments: Payment[];
  onUnassign: (paymentId: string) => void;
}> = ({ payments, onUnassign }) => {
  if (!payments.length) return <p className="text-base font-medium text-muted">No payments recorded yet.</p>;

  return (
    <>
      {/* Desktop Table View */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full overflow-hidden rounded-2xl border border-line-strong bg-surface text-sm">
          <thead>
            <tr className="border-b border-line-strong bg-canvas">
              <th className="p-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-muted">Date</th>
              <th className="p-3 text-right text-xs font-semibold uppercase tracking-[0.2em] text-muted">Amount</th>
              <th className="p-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-muted">Method</th>
              <th className="p-3 text-left text-xs font-semibold uppercase tracking-[0.2em] text-muted">Details</th>
              <th className="p-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-muted">Status</th>
              <th className="p-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-muted">Action</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((p) => (
              <tr key={p.id} className="border-b border-line text-ink transition-colors duration-150 hover:bg-canvas">
                <td className="p-3 font-medium text-ink">{formatTimestamp(p.paymentDate)}</td>
                <td className="p-3 text-right">
                  <span className="font-mono text-sm font-semibold tabular-nums text-ink">{formatCurrency(p.amountPaid)}</span>
                </td>
                <td className="p-3">
                  <span className="font-medium text-ink">{p.paymentMethod}</span>
                  {p.cardLast4 && <span className="ml-1 text-muted">****{p.cardLast4}</span>}
                </td>
                <td className="p-3">
                  <div className="space-y-0.5 text-xs">
                    <p className="text-ink">{p.customerName || 'No customer name'}</p>
                    <p className="text-muted">{p.note || 'No note'}</p>
                  </div>
                </td>
                <td className="p-3 text-center">
                  {p.isLate ? (
                    <span className="inline-flex items-center rounded-full border border-flag-line bg-flag-soft px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-flag">
                      Late
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full border border-paid-line bg-paid-soft px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-paid">
                      On Time
                    </span>
                  )}
                </td>
                <td className="p-3 text-center">
                  <button
                    onClick={() => onUnassign(p.id)}
                    className="rounded-md border border-line-strong bg-surface px-2.5 py-1 text-xs font-semibold text-ink transition hover:border-ink"
                  >
                    Unassign
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Card View */}
      <div className="space-y-3 md:hidden">
        {payments.map((p) => (
          <div key={p.id} className="rounded-2xl border border-line-strong bg-surface p-4">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div>
                <div className="mb-1 flex items-center gap-2 text-xs text-muted">
                  <span>{formatTimestamp(p.paymentDate)}</span>
                  {p.isLate ? (
                    <span className="inline-flex items-center rounded-full border border-flag-line bg-flag-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-flag">
                      Late
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full border border-paid-line bg-paid-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-paid">
                      On Time
                    </span>
                  )}
                </div>
                <div className="font-mono text-lg font-semibold tabular-nums text-ink">
                  {formatCurrency(p.amountPaid)}
                </div>
              </div>
              <button
                onClick={() => onUnassign(p.id)}
                className="rounded-md border border-line-strong bg-surface px-2.5 py-1 text-xs font-semibold text-ink transition hover:border-ink"
              >
                Unassign
              </button>
            </div>

            <div className="grid gap-1.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="uppercase tracking-[0.2em] text-muted">Method</span>
                <span className="text-ink">
                  {p.paymentMethod}
                  {p.cardLast4 && ` (****${p.cardLast4})`}
                </span>
              </div>
              {p.customerName && (
                <div className="flex items-center justify-between gap-3">
                  <span className="uppercase tracking-[0.2em] text-muted">Customer</span>
                  <span className="text-right text-ink">{p.customerName}</span>
                </div>
              )}
              {p.note && (
                <div className="flex items-start justify-between gap-3">
                  <span className="uppercase tracking-[0.2em] text-muted">Note</span>
                  <span className="text-right text-ink">{p.note}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
};

export default PaymentTable;