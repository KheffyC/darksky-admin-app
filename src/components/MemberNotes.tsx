'use client';

import { useCallback, useEffect, useState } from 'react';
import { PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import { inputClass, labelClass, labelTextClass } from '@/components/ui/Sheet';
import { LateNoticeBadge } from '@/components/LateNoticeBadge';
import { useConfirm } from '@/contexts/ConfirmContext';
import { useToastNotifications } from '@/hooks/useToastNotifications';
import { addDays, formatRelativeTime, todayISO } from '@/lib/dates';

type Note = {
  id: string;
  kind: 'note' | 'late_notice';
  body: string;
  promisedBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
  authorName: string | null;
};

async function send(url: string, method: string, body?: unknown) {
  const response = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || 'Something went wrong');
  }
  return response.json();
}

/**
 * Payment notes for one member: plain notes, and "paying late" notices with the date they promised.
 * The form stays closed behind an "Add note" button until it's needed.
 * `plain` drops the card frame, for use inside another panel (the ledger's member drawer).
 * `onChange` runs after any note is added, resolved or deleted.
 */
export function MemberNotes({
  memberId,
  variant = 'card',
  onChange,
}: {
  memberId: string;
  variant?: 'card' | 'plain';
  onChange?: () => void;
}) {
  const confirm = useConfirm();
  const toast = useToastNotifications();
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [kind, setKind] = useState<Note['kind']>('late_notice');
  const [body, setBody] = useState('');
  const [promisedBy, setPromisedBy] = useState(() => addDays(todayISO(), 7));
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch(`/api/members/${memberId}/notes`);
    setNotes(response.ok ? await response.json() : []);
  }, [memberId]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (action: () => Promise<unknown>) => {
    try {
      await action();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Something went wrong');
    }
    await load();
    onChange?.();
  };

  const add = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!body.trim() || saving) return;
    setSaving(true);
    await run(async () => {
      await send(`/api/members/${memberId}/notes`, 'POST', { kind, body, promisedBy: kind === 'late_notice' ? promisedBy : null });
      setBody('');
      setFormOpen(false);
    });
    setSaving(false);
  };

  return (
    <section className={variant === 'card' ? 'rounded-2xl border border-line bg-surface p-4 sm:p-6' : ''}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink">Payment notes</h2>
        {!formOpen && (
          <button
            type="button"
            onClick={() => setFormOpen(true)}
            className="flex min-h-[40px] flex-none items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 text-sm font-semibold text-ink hover:border-ink"
          >
            <PlusIcon className="h-4 w-4" aria-hidden="true" /> Add note
          </button>
        )}
      </div>

      {formOpen && (
        <form onSubmit={add} className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Note type">
            {([
              ['late_notice', 'Paying late'],
              ['note', 'Note'],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={kind === value}
                onClick={() => setKind(value)}
                className={`min-h-[44px] rounded-full border text-sm font-semibold ${
                  kind === value ? 'border-ink bg-ink text-on-ink' : 'border-line-strong bg-surface text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {kind === 'late_notice' && (
            <label className={labelClass}>
              <span className={labelTextClass}>Said they&apos;d pay by</span>
              <input type="date" required value={promisedBy} onChange={(event) => setPromisedBy(event.target.value)} className={inputClass} />
            </label>
          )}

          <label className={labelClass}>
            <span className={labelTextClass}>Note</span>
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={2}
              maxLength={2000}
              placeholder={kind === 'late_notice' ? 'Will be paying by next Friday, paycheck is late' : 'Anything worth remembering'}
              className={`${inputClass} py-3`}
            />
          </label>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={!body.trim() || saving}
              className="min-h-[44px] rounded-full border border-ink bg-ink px-5 text-sm font-semibold text-on-ink transition hover:bg-ink-hover disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Add note'}
            </button>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[44px] rounded-full px-4 text-sm font-semibold text-muted hover:text-ink"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {notes && notes.length > 0 && (
        <ul className="mt-5 divide-y divide-line border-t border-line">
          {notes.map((note) => {
            const resolved = !!note.resolvedAt;
            return (
              <li key={note.id} className={`flex items-start gap-3 py-3 ${resolved ? 'opacity-60' : ''}`}>
                <div className="min-w-0 flex-1 space-y-1">
                  {note.kind === 'late_notice' &&
                    (resolved ? (
                      <span className="inline-flex items-center rounded-full border border-line px-2.5 py-0.5 text-xs font-semibold text-muted">
                        Paying late · resolved
                      </span>
                    ) : (
                      <LateNoticeBadge notice={note} />
                    ))}
                  <p className="whitespace-pre-wrap text-sm text-ink">{note.body}</p>
                  <p className="text-xs text-muted">
                    {note.authorName ?? 'Someone'} · {formatRelativeTime(note.createdAt)}
                  </p>
                </div>
                <div className="flex flex-none items-center gap-1">
                  {note.kind === 'late_notice' && (
                    <button
                      type="button"
                      onClick={() => run(() => send(`/api/member-notes/${note.id}`, 'PUT', { action: resolved ? 'reopen' : 'resolve' }))}
                      className="min-h-[36px] rounded-full border border-line px-3 text-xs font-semibold text-ink hover:border-ink"
                    >
                      {resolved ? 'Reopen' : 'Resolve'}
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label="Delete note"
                    onClick={async () => {
                      if (await confirm({ title: 'Delete this note?' })) run(() => send(`/api/member-notes/${note.id}`, 'DELETE'));
                    }}
                    className="rounded-full p-2 text-muted hover:text-behind"
                  >
                    <TrashIcon className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
