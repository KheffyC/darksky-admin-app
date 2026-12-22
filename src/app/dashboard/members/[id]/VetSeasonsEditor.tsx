"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon, PencilSquareIcon } from "@heroicons/react/24/outline";
import { Sheet, primaryButtonClass } from "@/components/ui/Sheet";
import { useToastNotifications } from "@/hooks/useToastNotifications";

const money = (value: number) => `$${value.toFixed(2)}`;

/**
 * Vet status pill for the profile's top card. Tuition isn't edited directly:
 * it follows which of the 5 prior seasons they completed, each taking the
 * season's vet discount off.
 */
export function VetSeasonsEditor({
  memberId,
  completedSeasons,
  priorYears,
  onFile,
  tuition,
  vetDiscount,
}: {
  memberId: string;
  completedSeasons: string[];
  priorYears: string[]; // the 5 seasons before theirs, newest first
  onFile: string[]; // seasons we have a member record for (same email)
  tuition: number;
  vetDiscount: number;
}) {
  const [open, setOpen] = useState(false);
  const [checked, setChecked] = useState<string[]>(completedSeasons);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const toast = useToastNotifications();

  const count = completedSeasons.length;
  // Matches the server: tuition moves by the discount for the difference, never below $0
  const newTuition = Math.max(tuition - (checked.length - count) * vetDiscount, 0);
  const changed = checked.length !== count || checked.some((year) => !completedSeasons.includes(year));

  function openSheet() {
    setChecked(completedSeasons);
    setError(null);
    setOpen(true);
  }

  function toggle(year: string) {
    setChecked((current) => (current.includes(year) ? current.filter((y) => y !== year) : [...current, year]));
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (!changed) {
      setOpen(false);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/members/${memberId}/seasons`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completedSeasons: checked }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Couldn't save. Please try again.");
      }

      setOpen(false);
      toast.success("Vet status updated", `Tuition is now ${money(newTuition)}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={openSheet}
        className="flex min-h-[44px] w-fit items-center gap-1.5 rounded-full border border-line-strong bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-ink"
      >
        <PencilSquareIcon className="h-4 w-4" aria-hidden="true" />
        {count === 0 ? "First season" : `Vet · ${count} season${count === 1 ? "" : "s"}`}
      </button>

      {open && (
        <Sheet title="Completed seasons" onClose={() => setOpen(false)}>
          <form onSubmit={handleSave} className="space-y-5">
            <p className="text-sm text-muted">
              Check each season they completed. Each takes {money(vetDiscount)} off tuition. Only the last{" "}
              {priorYears.length} seasons count.
            </p>

            {priorYears.length === 0 ? (
              <p className="text-sm text-behind">This season&apos;s name isn&apos;t a year, so prior seasons can&apos;t be listed.</p>
            ) : (
              <fieldset className="divide-y divide-line rounded-2xl border border-line">
                <legend className="sr-only">Completed seasons</legend>
                {priorYears.map((year) => {
                  const isChecked = checked.includes(year);
                  return (
                    <label key={year} className="flex min-h-[52px] cursor-pointer items-center gap-3 px-4">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggle(year)}
                        className="peer sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`flex h-6 w-6 flex-none items-center justify-center rounded-md border-2 peer-focus-visible:ring-2 peer-focus-visible:ring-ink/30 ${
                          isChecked ? "border-ink bg-ink text-on-ink" : "border-line-strong bg-surface"
                        }`}
                      >
                        {isChecked && <CheckIcon className="h-4 w-4" strokeWidth={3} />}
                      </span>
                      <span className="flex-1 text-base font-medium text-ink">{year} season</span>
                      {onFile.includes(year) && <span className="text-xs text-muted">On file</span>}
                    </label>
                  );
                })}
              </fieldset>
            )}

            <div className="flex items-baseline justify-between rounded-2xl border border-line bg-wash px-4 py-3 text-sm">
              <span className="text-muted">Tuition</span>
              <span>
                {newTuition !== tuition && <span className="mr-2 font-mono text-muted line-through">{money(tuition)}</span>}
                <span className="font-mono font-semibold text-ink">{money(newTuition)}</span>
              </span>
            </div>

            {error && <p className="text-sm font-medium text-behind">{error}</p>}
            <button type="submit" disabled={saving} className={primaryButtonClass}>
              {saving ? "Saving…" : "Save"}
            </button>
          </form>
        </Sheet>
      )}
    </>
  );
}
