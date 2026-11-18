import { ZoneDirectory } from './ZoneDirectory';

export function SchedulePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-brand-700">Published schedules</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight text-brand-950">Collection schedule</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-muted">
        Search a zone to view its published collection details. Public visitors only see information marked as public.
      </p>
      <div className="mt-8">
        <ZoneDirectory />
      </div>
    </div>
  );
}
