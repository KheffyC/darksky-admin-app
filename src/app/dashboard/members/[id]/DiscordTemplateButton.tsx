'use client';

import React, { useState } from 'react';
import { useToastNotifications } from '@/hooks/useToastNotifications';
import { formatTimestamp } from '@/lib/dates';

interface PaymentGroup {
  scheduleName: string;
  schedule: any;
  payments: any[];
}

interface DiscordTemplateButtonProps {
  memberData: {
    firstName: string;
    lastName: string;
    section: string;
    season: string;
    tuitionAmount: number;
  };
  paymentGroups: PaymentGroup[];
  totalPaid: number;
  remaining: number;
}

export function DiscordTemplateButton({
  memberData,
  paymentGroups,
  totalPaid,
  remaining,
}: DiscordTemplateButtonProps) {
  const [showPreview, setShowPreview] = useState(false);
  const toast = useToastNotifications();

  const generateDiscordContent = () => {
    const firstName = memberData.firstName.split(' ')[0];
    const progressPercent = memberData.tuitionAmount > 0
      ? Math.round((totalPaid / memberData.tuitionAmount) * 100)
      : 0;
    const recentPayments = paymentGroups
      .flatMap((group) =>
        group.payments.map((payment) => ({
          amountPaid: payment.amountPaid,
          paymentDate: payment.paymentDate,
        }))
      )
      .sort((left, right) => new Date(right.paymentDate).getTime() - new Date(left.paymentDate).getTime())
      .slice(0, 2);

    const recentPaymentText = recentPayments.length > 0
      ? `Recent payments: ${recentPayments
          .map((payment) => `$${payment.amountPaid.toFixed(2)} on ${formatTimestamp(payment.paymentDate)}`)
          .join('; ')}.`
      : 'No payments have been recorded yet.';

    if (remaining <= 0) {
      return [
        `Hi ${firstName},`,
        '',
        `Quick Dark Sky tuition update for ${memberData.season}: you're paid in full.`,
        `Tuition: $${memberData.tuitionAmount.toFixed(2)} | Paid: $${totalPaid.toFixed(2)} | Progress: ${progressPercent}%`,
        recentPaymentText,
        '',
        'Thank you for staying current.',
        '- Emily',
      ].join('\n');
    }

    return [
      `Hi ${firstName},`,
      '',
      `Quick Dark Sky tuition update for ${memberData.season}.`,
      `Tuition: $${memberData.tuitionAmount.toFixed(2)}`,
      `Paid so far: $${totalPaid.toFixed(2)} (${progressPercent}%)`,
      `Remaining balance: $${remaining.toFixed(2)}`,
      recentPaymentText,
      '',
      `Can you send the remaining $${remaining.toFixed(2)} when you can? If you need to work out timing, message me and we can sort it out.`,
      '',
      '- Emily',
    ].join('\n');
  };

  const handleCopyTemplate = async () => {
    try {
      await navigator.clipboard.writeText(generateDiscordContent());
      toast.success('Discord DM Copied', 'Discord payment reminder template has been copied to your clipboard.');
    } catch {
      toast.error('Copy Failed', 'Unable to copy to clipboard. Please try again.');
    }
  };

  const discordContent = generateDiscordContent();

  // One compact row; the page groups it with the email template under "Message templates"
  return (
    <div className="py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-ink">
          <svg className="h-4 w-4 text-muted" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20.317 4.369A19.791 19.791 0 0015.885 3c-.191.328-.403.769-.554 1.116a18.27 18.27 0 00-5.326 0A11.78 11.78 0 009.451 3a19.736 19.736 0 00-4.433 1.369C2.218 8.56 1.453 12.647 1.77 16.68a19.914 19.914 0 005.993 3.03c.48-.648.908-1.334 1.283-2.053a12.955 12.955 0 01-2.021-.976c.17-.123.336-.252.497-.385a14.098 14.098 0 0012.956 0c.163.133.329.262.497.385-.645.378-1.322.706-2.023.976.375.719.803 1.405 1.283 2.053a19.88 19.88 0 005.995-3.03c.372-4.674-.635-8.724-3.913-12.311zM9.349 14.954c-1.18 0-2.15-1.085-2.15-2.419 0-1.333.95-2.418 2.15-2.418 1.21 0 2.17 1.095 2.15 2.418 0 1.334-.95 2.419-2.15 2.419zm5.303 0c-1.18 0-2.15-1.085-2.15-2.419 0-1.333.95-2.418 2.15-2.418 1.21 0 2.17 1.095 2.15 2.418 0 1.334-.94 2.419-2.15 2.419z" />
          </svg>
          Discord DM
        </p>
        <div className="flex gap-2">
          <button type="button" onClick={() => setShowPreview((current) => !current)} className="flex min-h-[36px] items-center rounded-full border border-line bg-surface px-3 text-xs font-semibold text-ink transition-colors hover:bg-wash">
            {showPreview ? 'Hide' : 'Preview'}
          </button>
          <button type="button" onClick={handleCopyTemplate} className="flex min-h-[36px] items-center rounded-full border border-ink bg-ink px-3 text-xs font-semibold text-on-ink transition-colors hover:bg-ink-hover">
            Copy DM
          </button>
        </div>
      </div>

      {showPreview && (
        <div className="mt-3 max-h-96 overflow-y-auto rounded-xl border border-line bg-wash p-3 text-sm text-ink">
          <pre className="whitespace-pre-wrap font-sans">{discordContent}</pre>
        </div>
      )}
    </div>
  );
}
