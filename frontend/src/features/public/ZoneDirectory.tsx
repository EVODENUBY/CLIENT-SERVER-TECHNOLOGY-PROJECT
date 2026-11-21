import { MapPin, Search } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback';
import { Input } from '../../components/ui/Field';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { usePublicOverview } from '../../hooks/usePublicOverview';
import { errorMessage } from '../../lib/api';
import { formatDate, formatTimeWindow, formatTruckIdentity } from '../../lib/format';

const pageSize = 12;

export function ZoneDirectory() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const query = useDebouncedValue(search.trim());
  const overview = usePublicOverview();

  const filteredZones = (overview.data?.zones ?? []).filter((zone) => {
    if (!query) return true;
    const needle = query.toLowerCase();
    const pickup = zone.nextPickup;
    return [
      zone.name,
      zone.addressLabel ?? '',
      zone.description ?? '',
      pickup?.truckName ?? '',
      pickup?.truckRegistrationNumber ?? '',
      pickup?.weekday ?? ''
    ]
      .join(' ')
      .toLowerCase()
      .includes(needle);
  });

  const totalPages = Math.max(1, Math.ceil(filteredZones.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleZones = filteredZones.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  return (
    <div>
      <div className="relative max-w-xl">
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
        <Input
          type="search"
          value={search}
          onChange={(event) => handleSearch(event.target.value)}
          placeholder="Search by zone, area, or truck..."
          aria-label="Search zones"
          className="pl-10"
        />
      </div>

      <div className="mt-6" aria-live="polite">
        {overview.isPending ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Card key={index} className="p-5">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="mt-3 h-3 w-full" />
                <Skeleton className="mt-2 h-3 w-4/5" />
                <Skeleton className="mt-5 h-6 w-24" />
              </Card>
            ))}
          </div>
        ) : overview.isError ? (
          <Card>
            <ErrorState message={errorMessage(overview.error)} onRetry={() => void overview.refetch()} />
          </Card>
        ) : visibleZones.length === 0 ? (
          <Card>
            <EmptyState
              title={query ? 'No zones found' : 'No active zones yet'}
              description={
                query
                  ? `Nothing matched “${query}”. Try a shorter or different search term.`
                  : 'Zones will appear here once an administrator publishes them.'
              }
              action={query ? <Button variant="secondary" size="sm" onClick={() => handleSearch('')}>Clear search</Button> : undefined}
            />
          </Card>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleZones.map((zone) => (
                <Card key={zone.id} className="flex flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-base font-bold text-ink">{zone.name}</h3>
                    <Badge tone="success">Active</Badge>
                  </div>
                  <p className="mt-2 flex-1 text-sm text-ink-muted">
                    {zone.description ?? 'No description provided for this zone.'}
                  </p>
                  {zone.addressLabel && (
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-muted">
                      <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
                      {zone.addressLabel}
                    </p>
                  )}
                  <div className="mt-4 rounded-lg border border-line bg-canvas px-3 py-2.5">
                    <p className="text-xs font-semibold text-ink">Next published pickup</p>
                    {zone.nextPickup ? (
                      <>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {formatDate(zone.nextPickup.nextPickupDate)} · {formatTimeWindow(zone.nextPickup.startTime, zone.nextPickup.endTime)}
                        </p>
                        <p className="mt-0.5 text-xs text-ink-muted">
                          {formatTruckIdentity(zone.nextPickup.truckName, zone.nextPickup.truckRegistrationNumber)}
                        </p>
                      </>
                    ) : (
                      <p className="mt-0.5 text-xs text-ink-muted">No published schedule yet</p>
                    )}
                  </div>
                </Card>
              ))}
            </div>
            {totalPages > 1 && (
              <div className="mt-6 flex items-center justify-center gap-3">
                <Button variant="secondary" size="sm" disabled={safePage <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>
                  Previous
                </Button>
                <span className="text-sm text-ink-muted">
                  Page {safePage} of {totalPages}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                >
                  Next
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
