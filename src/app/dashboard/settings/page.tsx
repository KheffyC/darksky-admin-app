'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { PermissionGuard } from '@/components/auth/PermissionGuard';
import { PERMISSIONS } from '@/lib/permissions';
import { JotformIntegrationSettings } from '@/components/JotformIntegrationSettings';
import { AdminUtilities } from '@/components/AdminUtilities';
import { ImportHistory } from '@/components/ImportHistory';
import { PaymentScheduleManager } from '@/components/PaymentScheduleManager';
import { CSVExportButton } from '@/components/CSVExportButton';
import { Sheet } from '@/components/ui/Sheet';
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline';

type SettingsSection = 'tuition' | 'schedules' | 'integrations' | 'users' | 'reporting' | 'admin';

const SETTINGS_SECTIONS: Array<{ key: SettingsSection; label: string }> = [
  { key: 'tuition', label: 'Tuition' },
  { key: 'schedules', label: 'Schedules' },
  { key: 'integrations', label: 'Integrations' },
  { key: 'users', label: 'Users' },
  { key: 'reporting', label: 'Reporting' },
  { key: 'admin', label: 'Admin Utilities' },
];

export default function SettingsPage() {
  const [settings, setSettings] = useState({
    organizationName: 'Dark Sky',
    season: '2024-2025',
    defaultTuition: 1000,
    vetDiscount: 100,
    paymentDueDate: '',
    emailNotifications: true,
    autoReconcile: false,
  });

  const [allSeasons, setAllSeasons] = useState<any[]>([]);
  const [currentSeasonId, setCurrentSeasonId] = useState<string>('');
  const [ledgerData, setLedgerData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [switchingSeasons, setSwitchingSeasons] = useState(false);
  const [showSeasonModal, setShowSeasonModal] = useState(false);
  const [newSeason, setNewSeason] = useState({ name: '', defaultTuition: '', vetDiscount: '', makeCurrent: true });
  const [creatingSeason, setCreatingSeason] = useState(false);
  const [createSeasonError, setCreateSeasonError] = useState('');
  const [showImportHistoryModal, setShowImportHistoryModal] = useState(false);
  const [isDesktopLayout, setIsDesktopLayout] = useState(false);
  const [activeSection, setActiveSection] = useState<SettingsSection>('tuition');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Load settings and all seasons on component mount
  useEffect(() => {
    loadSettings();
    loadAllSeasons();
    loadLedgerData();
  }, []);

  useEffect(() => {
    const updateLayout = () => {
      setIsDesktopLayout(window.innerWidth >= 1024);
    };

    updateLayout();
    window.addEventListener('resize', updateLayout);

    return () => {
      window.removeEventListener('resize', updateLayout);
    };
  }, []);

  const loadLedgerData = async () => {
    try {
      const response = await fetch('/api/members/ledger');
      if (response.ok) {
        const data = await response.json();
        setLedgerData(data);
      }
    } catch (error) {
      console.error('Failed to load ledger data:', error);
    }
  };

  const prepareLedgerCSVData = () => {
    if (!ledgerData || ledgerData.length === 0) return [];
    
    return ledgerData.map((member: any) => ({
      'Member Name': member.name || 'N/A',
      'Section': member.section || 'N/A',
      'Total Paid': `$${(member.totalPaid || 0).toFixed(2)}`,
      'Outstanding Balance': `$${(member.remaining || 0).toFixed(2)}`,
      'Status': member.status || 'unknown',
      'Late Payments': member.latePaymentsCount || 0
    }));
  };

  const loadSettings = async () => {
    try {
      const response = await fetch('/api/settings');
      if (response.ok) {
        const data = await response.json();
        // paymentDueDate is nullable in the DB; controlled inputs need a string
        setSettings({ ...data, paymentDueDate: data.paymentDueDate ?? '' });
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  const loadAllSeasons = async () => {
    try {
      const response = await fetch('/api/settings/all-seasons');
      if (response.ok) {
        const data = await response.json();
        setAllSeasons(data);
        const current = data.find((s: any) => s.currentSeason);
        if (current) {
          setCurrentSeasonId(current.id);
        }
      }
    } catch (error) {
      console.error('Failed to load all seasons:', error);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settings),
      });

      if (response.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      } else {
        throw new Error('Failed to save settings');
      }
    } catch (error) {
      console.error('Failed to save settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSeasonSwitch = async (seasonId: string) => {
    setSwitchingSeasons(true);
    try {
      const response = await fetch('/api/settings/switch-season', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ seasonId }),
      });

      if (response.ok) {
        // Reload so the header season menu and every season-scoped view update
        window.location.reload();
      } else {
        throw new Error('Failed to switch season');
      }
    } catch (error) {
      console.error('Failed to switch season:', error);
    } finally {
      setSwitchingSeasons(false);
    }
  };

  const openSeasonModal = () => {
    // Suggest the next season after the latest numeric one, e.g. 2026 -> 2027
    const latestYear = Math.max(0, ...allSeasons.map((s) => parseInt(s.season, 10)).filter((n) => !isNaN(n)));
    setNewSeason({
      name: latestYear ? String(latestYear + 1) : '',
      defaultTuition: String(settings.defaultTuition || ''),
      vetDiscount: String(settings.vetDiscount ?? 100),
      makeCurrent: true,
    });
    setCreateSeasonError('');
    setShowSeasonModal(true);
  };

  const handleCreateSeason = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingSeason(true);
    setCreateSeasonError('');
    try {
      const response = await fetch('/api/settings/seasons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          season: newSeason.name,
          defaultTuition: Number(newSeason.defaultTuition),
          vetDiscount: Number(newSeason.vetDiscount || 0),
          makeCurrent: newSeason.makeCurrent,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(result?.error || 'Failed to create season');
      }

      // Reload so the header season menu and every season-scoped view update
      window.location.reload();
    } catch (error) {
      setCreateSeasonError(error instanceof Error ? error.message : 'Failed to create season');
    } finally {
      setCreatingSeason(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setSettings(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleReset = () => {
    window.location.reload();
  };

  useEffect(() => {
    const sectionFromQuery = searchParams.get('section');
    const validSection = SETTINGS_SECTIONS.find((section) => section.key === sectionFromQuery);

    if (validSection) {
      setActiveSection(validSection.key);
      return;
    }

    setActiveSection('tuition');
  }, [searchParams]);

  const handleSectionChange = (section: SettingsSection) => {
    setActiveSection(section);

    const params = new URLSearchParams(searchParams.toString());
    params.set('section', section);
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const panelClassName = 'overflow-hidden rounded-2xl border border-line bg-surface';
  const panelHeaderClassName = 'border-b border-line px-6 py-5';
  const panelBodyClassName = 'p-6';

  const renderActiveSection = () => {
    if (activeSection === 'tuition') {
      return (
        <div className="space-y-6">
          <div className={panelClassName}>
            <div className={`${panelHeaderClassName} bg-wash`}>
              <h2 className="text-lg font-semibold text-ink">Global Tuition ({settings.season})</h2>
              <p className="mt-1 text-muted">Applies to the active season. These values are typically updated once per season.</p>
            </div>
            <div className={panelBodyClassName}>
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-ink">Default Tuition Amount</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-medium text-muted">$</span>
                    <input
                      type="number"
                      name="defaultTuition"
                      value={settings.defaultTuition}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-line bg-surface py-3 pl-8 pr-4 text-ink transition-all duration-200 focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-ink">Vet Discount (per completed season)</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-medium text-muted">$</span>
                    <input
                      type="number"
                      name="vetDiscount"
                      min="0"
                      value={settings.vetDiscount}
                      onChange={handleChange}
                      className="w-full rounded-xl border border-line bg-surface py-3 pl-8 pr-4 text-ink transition-all duration-200 focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10"
                    />
                  </div>
                  <p className="text-xs text-muted">Taken off a member&apos;s tuition for each previous season: applied on import, and when you change a member&apos;s previous seasons.</p>
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-ink">Payment Due Date</label>
                  <input
                    type="date"
                    name="paymentDueDate"
                    value={settings.paymentDueDate}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-line bg-surface px-4 py-3 text-ink transition-all duration-200 focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10"
                  />
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
            <button
              onClick={handleReset}
              className="rounded-2xl border border-line bg-surface px-8 py-3 font-semibold text-ink transition-all duration-200 hover:bg-wash"
            >
              Reset
            </button>
            <button
              onClick={handleSave}
              disabled={loading}
              className="rounded-full border border-ink bg-ink px-8 py-3 font-semibold text-on-ink transition-all duration-200 hover:bg-ink-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Save Tuition Settings'}
            </button>
          </div>
        </div>
      );
    }

    if (activeSection === 'schedules') {
      return (
        <div className={panelClassName}>
          <div className={`${panelHeaderClassName} bg-wash`}>
            <h2 className="text-lg font-semibold text-ink">Payment Schedules</h2>
            <p className="mt-1 text-muted">Manage payment due dates and amounts for different seasons.</p>
          </div>
          <div className={panelBodyClassName}>
            <PaymentScheduleManager />
          </div>
        </div>
      );
    }

    if (activeSection === 'integrations') {
      return (
        <div className={panelClassName}>
          <div className={`${panelHeaderClassName} bg-wash`}>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-ink">Jotform Integration</h2>
                <p className="mt-1 text-muted">Connect and sync with Jotform submissions.</p>
              </div>
              <button
                onClick={() => setShowImportHistoryModal(true)}
                className="text-sm font-medium text-ink underline transition-colors duration-200 hover:text-ink"
              >
                View Import History
              </button>
            </div>
          </div>
          <div className={panelBodyClassName}>
            <JotformIntegrationSettings onSave={() => setSaved(true)} />
          </div>
        </div>
      );
    }

    if (activeSection === 'users') {
      return (
        <PermissionGuard permission={PERMISSIONS.MANAGE_USERS}>
          <div className={panelClassName}>
            <div className={`${panelHeaderClassName} bg-wash`}>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-ink">User Management</h2>
                  <p className="mt-1 text-muted">Manage system users and permissions.</p>
                </div>
                <Link
                  href="/dashboard/users"
                  className="rounded-2xl border border-line bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors duration-200 hover:bg-wash"
                >
                  Manage Users
                </Link>
              </div>
            </div>
            <div className={panelBodyClassName}>
              <p className="text-muted">Access the user management dashboard to add, remove, or modify users and roles.</p>
            </div>
          </div>
        </PermissionGuard>
      );
    }

    if (activeSection === 'reporting') {
      return (
        <PermissionGuard permission={PERMISSIONS.VIEW_FINANCIAL_REPORTS}>
          <div className={panelClassName}>
            <div className={`${panelHeaderClassName} bg-wash`}>
              <h2 className="text-lg font-semibold text-ink">Reporting</h2>
              <p className="mt-1 text-muted">Export financial and member data.</p>
            </div>
            <div className={panelBodyClassName}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="mb-2 text-lg font-semibold text-ink">Member Ledger Export</h3>
                  <p className="text-muted">Download the full member ledger including payment history and balances.</p>
                </div>
                <CSVExportButton
                  data={prepareLedgerCSVData()}
                  filename="member_ledger.csv"
                  className="flex items-center gap-2 rounded-full border border-ink bg-ink px-6 py-3 font-semibold text-on-ink transition-colors duration-200 hover:bg-ink-hover"
                >
                  Export CSV
                </CSVExportButton>
              </div>
            </div>
          </div>
        </PermissionGuard>
      );
    }

    return (
      <div className={panelClassName}>
        <div className={`${panelHeaderClassName} bg-wash`}>
          <h2 className="text-lg font-semibold text-ink">Admin Utilities</h2>
          <p className="mt-1 text-muted">Dangerous operations, use with caution.</p>
        </div>
        <div className={panelBodyClassName}>
          <AdminUtilities />
        </div>
      </div>
    );
  };

  return (
    <div className="w-full lg:py-2 sm:py-10">
      <div className="space-y-6">
        <div className="py-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">Seasons and integrations</p>
              <h1 className="mt-1 text-3xl font-semibold tracking-[-0.03em] text-ink mb-2">Settings</h1>
              <div className="flex items-center gap-4">
                <p className="text-base text-muted">{settings.organizationName}</p>
                <div className="flex items-center gap-2">
                  <div className="rounded-md border border-line bg-wash px-3 py-1">
                    <span className="text-sm font-medium text-ink">Active season: {settings.season}</span>
                  </div>
                  <button
                    onClick={openSeasonModal}
                    className="text-sm font-medium text-ink underline transition-colors duration-200 hover:text-ink"
                  >
                    Change
                  </button>
                </div>
              </div>
            </div>
          </div>
          {saved && (
            <div className="mt-5 rounded-lg border border-paid-line bg-paid-soft px-4 py-3 text-paid">
              <div className="flex items-center">
                <svg className="mr-3 h-5 w-5 text-paid" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                Settings saved successfully!
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <aside className="lg:sticky lg:top-24 lg:w-64 lg:shrink-0">
            <div className="rounded-2xl border border-line bg-surface p-4">
              <p className="px-2 pb-3 text-xs uppercase tracking-[0.2em] text-muted">Sections</p>
              <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:gap-1.5 lg:overflow-visible lg:pb-0">
                {SETTINGS_SECTIONS.map((section) => (
                  <button
                    key={section.key}
                    onClick={() => handleSectionChange(section.key)}
                    className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap lg:w-full lg:text-left ${
                      activeSection === section.key
                        ? 'border border-ink bg-wash text-ink'
                        : 'border border-transparent text-muted hover:border-line hover:bg-wash hover:text-ink'
                    }`}
                  >
                    {section.label}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          <div className="min-w-0 flex-1">{renderActiveSection()}</div>
        </div>
      </div>

        {/* Season Management Modal */}
        {showSeasonModal && (
          <Sheet title="Seasons" onClose={() => setShowSeasonModal(false)}>
                  <div className="space-y-4">
                    {allSeasons.length > 0 && (
                    <div className="space-y-3">
                      <label className="block text-sm font-semibold text-ink">
                        Select Active Season
                      </label>
                      {!isDesktopLayout && (
                        <select
                          value={currentSeasonId}
                          onChange={(e) => handleSeasonSwitch(e.target.value)}
                          disabled={switchingSeasons}
                          className="w-full rounded-xl border border-line bg-surface px-4 py-3 text-ink transition-all duration-200 focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10"
                        >
                          <option value="">Select a season...</option>
                          {allSeasons.map((season) => (
                            <option key={season.id} value={season.id}>
                              {season.season} {season.currentSeason ? '(Current)' : ''}
                            </option>
                          ))}
                        </select>
                      )}

                      {isDesktopLayout && (
                      <div className="space-y-2">
                          {allSeasons.map((season) => {
                            const isCurrent = season.id === currentSeasonId;

                            return (
                              <button
                                key={season.id}
                                onClick={() => handleSeasonSwitch(season.id)}
                                disabled={switchingSeasons || isCurrent}
                                className={`w-full text-left px-4 py-3 rounded-xl border transition-all duration-200 ${
                                  isCurrent
                                    ? 'cursor-default border-ink bg-wash text-ink'
                                    : 'border-line bg-surface text-ink hover:bg-wash'
                                } disabled:opacity-70 disabled:cursor-not-allowed`}
                              >
                                <span className="font-medium">{season.season}</span>
                                {isCurrent ? <span className="ml-2 text-xs text-ink">Current</span> : null}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                    )}

                    <div className="rounded-lg border border-flag-line bg-flag-soft p-4">
                      <div className="flex items-start">
                        <ExclamationTriangleIcon className="mr-3 mt-0.5 h-5 w-5 flex-shrink-0 text-flag" aria-hidden="true" />
                        <div>
                          <p className="text-sm font-medium text-flag">Important</p>
                          <p className="mt-1 text-sm text-flag">
                            The active season is where Jotform imports and new members go, for everyone. To look at another season without changing it for others, use the season menu in the header.
                          </p>
                        </div>
                      </div>
                    </div>
                    
                    {switchingSeasons && (
                      <div className="flex items-center justify-center py-2 text-ink">
                        <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-ink border-t-transparent"></div>
                        Switching season...
                      </div>
                    )}

                    <form onSubmit={handleCreateSeason} className="space-y-3 border-t border-line pt-4">
                      <h3 className="text-sm font-semibold text-ink">New Season</h3>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="col-span-2">
                          <label htmlFor="new-season-name" className="mb-1 block text-xs font-medium text-muted">Name</label>
                          <input
                            id="new-season-name"
                            type="text"
                            value={newSeason.name}
                            onChange={(e) => setNewSeason({ ...newSeason, name: e.target.value })}
                            placeholder="e.g. 2027"
                            required
                            className="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-ink placeholder:text-muted focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10"
                          />
                        </div>
                        <div>
                          <label htmlFor="new-season-tuition" className="mb-1 block text-xs font-medium text-muted">Default Tuition ($)</label>
                          <input
                            id="new-season-tuition"
                            type="number"
                            min="1"
                            step="0.01"
                            value={newSeason.defaultTuition}
                            onChange={(e) => setNewSeason({ ...newSeason, defaultTuition: e.target.value })}
                            required
                            className="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-ink focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10"
                          />
                        </div>
                        <div>
                          <label htmlFor="new-season-vet" className="mb-1 block text-xs font-medium text-muted">Vet Discount / Season ($)</label>
                          <input
                            id="new-season-vet"
                            type="number"
                            min="0"
                            step="0.01"
                            value={newSeason.vetDiscount}
                            onChange={(e) => setNewSeason({ ...newSeason, vetDiscount: e.target.value })}
                            className="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-ink focus:border-ink focus:outline-none focus:ring-2 focus:ring-ink/10"
                          />
                        </div>
                      </div>
                      <label className="flex items-center gap-2 text-sm text-ink">
                        <input
                          type="checkbox"
                          checked={newSeason.makeCurrent}
                          onChange={(e) => setNewSeason({ ...newSeason, makeCurrent: e.target.checked })}
                          className="h-4 w-4 accent-ink"
                        />
                        Make this the active season
                      </label>
                      {createSeasonError && (
                        <p className="rounded-lg border border-behind-line bg-behind-soft px-3 py-2 text-sm text-behind">{createSeasonError}</p>
                      )}
                      <button
                        type="submit"
                        disabled={creatingSeason || !newSeason.name.trim() || !newSeason.defaultTuition}
                        className="w-full rounded-full border border-ink bg-ink px-4 py-2 font-semibold text-on-ink transition-colors duration-200 hover:bg-ink-hover disabled:cursor-not-allowed disabled:border-line disabled:bg-canvas disabled:text-muted"
                      >
                        {creatingSeason ? 'Creating...' : 'Create Season'}
                      </button>
                    </form>

                    <div className="flex gap-3 pt-2">
                      <button
                        onClick={() => setShowSeasonModal(false)}
                        className="flex-1 rounded-lg border border-line px-4 py-2 text-ink transition-all duration-200 hover:bg-wash"
                      >
                        Close
                      </button>
                    </div>
                  </div>
          </Sheet>
        )}

        {/* Import History Modal */}
        {showImportHistoryModal && (
          <Sheet title="Import History" wide onClose={() => setShowImportHistoryModal(false)}>
                <ImportHistory />
          </Sheet>
        )}
    </div>
  );
}
