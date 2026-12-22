'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import LedgerView from '@/components/LedgerView';
import ReconcileView from '@/components/ReconcileView';
import { motion, AnimatePresence } from 'framer-motion';

export default function PaymentsPage() {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<'ledger' | 'unmatched'>('ledger');
  const [unmatchedCount, setUnmatchedCount] = useState(0);

  // Collected and Outstanding live on Home; here we only need the unmatched count
  useEffect(() => {
    fetch('/api/reconcile')
      .then((res) => res.json())
      .then((data) => setUnmatchedCount(data.payments?.length || 0))
      .catch((error) => console.error('Error fetching unmatched count:', error));
  }, []);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'reconciliation') {
      setActiveTab('unmatched');
    }
  }, [searchParams]);

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">Ledger and reconciling</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em] text-ink">Payments</h1>
        </div>

        <div role="tablist" className="grid grid-cols-2 gap-1 rounded-2xl border border-line bg-surface p-1 lg:w-96">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ledger'}
            onClick={() => setActiveTab('ledger')}
            className={`flex min-h-[44px] items-center justify-center rounded-xl px-3 text-sm font-semibold transition-colors duration-200 ${
              activeTab === 'ledger' ? 'bg-ink text-on-ink' : 'text-muted hover:bg-wash hover:text-ink'
            }`}
          >
            Member Ledger
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'unmatched'}
            onClick={() => setActiveTab('unmatched')}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition-colors duration-200 ${
              activeTab === 'unmatched' ? 'bg-ink text-on-ink' : 'text-muted hover:bg-wash hover:text-ink'
            }`}
          >
            Reconciliation
            {unmatchedCount > 0 && (
              <span
                className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-flag-solid px-1.5 text-xs font-bold text-ink"
                aria-label={`${unmatchedCount} unmatched`}
              >
                {unmatchedCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="min-h-[600px]">
        <AnimatePresence mode="wait">
          {activeTab === 'ledger' ? (
            <motion.div
              key="ledger"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <LedgerView />
            </motion.div>
          ) : (
            <motion.div
              key="unmatched"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <ReconcileView />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
