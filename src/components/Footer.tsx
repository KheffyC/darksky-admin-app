/** Footer for the public landing page. Signed-in pages use the header and tab bar instead. */
export function Footer() {
  return (
    <footer className="print:hidden border-t border-white/8 bg-black px-4 py-6 text-white sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-[1600px] flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-white">Dark Sky Ops Hub</p>
        <p className="text-xs text-neutral-400">© {new Date().getFullYear()} Dark Sky Percussion</p>
      </div>
    </footer>
  );
}
