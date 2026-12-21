'use client';

import { useState, useCallback, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import LedgerView from '@/components/LedgerView';
import ReconcileView from '@/components/ReconcileView';
import { FinancialSummary } from '@/components/FinancialSummary';
import { motion, AnimatePresence } from 'framer-motion';

export default function PaymentsPage() {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<'ledger' | 'unmatched'>('ledger');
  const [unmatchedCount, setUnmatchedCount] = useState(0);

  const handleStatsLoaded = useCallback((stats: { unmatchedCount: number }) => {
    setUnmatchedCount(stats.unmatchedCount);
  }, []);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'reconciliation') {
      setActiveTab('unmatched');
    }
  }, [searchParams]);

  return (
    <div className="w-full space-y-6">
      <section>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">Ledger and reconciling</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em] text-ink">Payments</h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
            <span className="rounded-full border border-flag-line bg-flag-soft px-3 py-1.5 text-flag">
              {unmatchedCount} unmatched transaction{unmatchedCount === 1 ? '' : 's'}
            </span>
          </div>
        </div>
      </section>

      {/* Financial Health Bar */}
      <FinancialSummary 
        onUnmatchedClick={() => setActiveTab('unmatched')}
        onStatsLoaded={handleStatsLoaded}
      />

      {/* Sticky Tab Navigation */}
      <div className="sticky top-0 z-30 -mx-4 px-4 pb-4 pt-1 sm:mx-0 sm:px-0">
        <div className="pointer-events-none absolute inset-0" />
        <div className="relative rounded-2xl border border-line bg-surface p-1.5">
          <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => setActiveTab('ledger')}
            className={`relative flex items-center justify-center rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-200 ${
              activeTab === 'ledger'
                ? 'bg-ink text-on-ink'
                : 'text-muted hover:bg-wash hover:text-ink'
            }`}
          >
            Member Ledger
          </button>
          <button
            onClick={() => setActiveTab('unmatched')}
            className={`relative flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-200 ${
              activeTab === 'unmatched'
                ? 'bg-ink text-on-ink'
                : 'text-muted hover:bg-wash hover:text-ink'
            }`}
          >
            Reconciliation
            {unmatchedCount > 0 && (
              <span className={`flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-xs font-bold ${
                activeTab === 'unmatched' 
                  ? 'bg-flag-solid text-ink' 
                  : 'bg-canvas text-ink'
              }`}>
                {unmatchedCount}
              </span>
            )}
          </button>
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="mt-2 min-h-[600px]">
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
