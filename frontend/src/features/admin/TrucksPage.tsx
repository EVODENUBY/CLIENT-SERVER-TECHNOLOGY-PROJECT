import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Dialog } from '../../components/ui/Dialog';
import { Input, Select } from '../../components/ui/Field';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useTruckAdmin, useTrucks } from '../../hooks/useTrucks';
import { errorMessage } from '../../lib/api';
import { formatDate } from '../../lib/format';
import type { Truck, TruckStatus } from '../../types/api';
import { TruckFormDialog } from './TruckFormDialog';

const statusTone: Record<TruckStatus, 'success' | 'warning' | 'neutral'> = {
  AVAILABLE: 'success',
  MAINTENANCE: 'warning',
  INACTIVE: 'neutral'
};

export function TrucksPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<TruckStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const [formTarget, setFormTarget] = useState<Truck | 'new' | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<Truck | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const query = useDebouncedValue(search.trim());
  const trucks = useTrucks({
    q: query || undefined,
    status: status === 'ALL' ? undefined : status,
    page,
    limit: 10
  });
  const { deactivate } = useTruckAdmin();

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatusChange = (value: TruckStatus | 'ALL') => {
    setStatus(value);
    setPage(1);
  };

  const handleDeactivate = async () => {
    if (!deactivateTarget) return;

    try {
      await deactivate.mutateAsync(deactivateTarget.id);
      setNotice(`${deactivateTarget.fleetCode} has been deactivated.`);
      setActionError(null);
      setDeactivateTarget(null);
    } catch (error) {
      setActionError(errorMessage(error));
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-brand-950">Trucks</h1>
          <p className="mt-1 text-sm text-ink-muted">Maintain the collection fleet and availability.</p>
        </div>
        <Button onClick={() => setFormTarget('new')}>
          <Plus className="h-4 w-4" />
          Register truck
        </Button>
      </header>

      {notice && (
        <div role="status" className="rounded-lg bg-green-50 px-4 py-3 text-sm font-medium text-green-800">{notice}</div>
      )}
      {actionError && (
        <div role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-800">{actionError}</div>
      )}

      <Card>
        <CardHeader
          title="Fleet directory"
          description="All registered collection vehicles"
          action={
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <div className="relative sm:w-56">
                <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                <Input
                  type="search"
                  value={search}
                  onChange={(event) => handleSearch(event.target.value)}
                  placeholder="Search fleet..."
                  aria-label="Search trucks"
                  className="pl-10"
                />
              </div>
              <Select
                value={status}
                aria-label="Filter by status"
                onChange={(event) => handleStatusChange(event.target.value as TruckStatus | 'ALL')}
                className="sm:w-40"
              >
                <option value="ALL">All statuses</option>
                <option value="AVAILABLE">Available</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="INACTIVE">Inactive</option>
              </Select>
            </div>
          }
        />
        <CardBody className="p-0">
          {trucks.isPending ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-10 w-full" />)}
            </div>
          ) : trucks.isError ? (
            <ErrorState message={errorMessage(trucks.error)} onRetry={() => void trucks.refetch()} />
          ) : trucks.data.items.length === 0 ? (
            <EmptyState
              title={query || status !== 'ALL' ? 'No matching trucks' : 'No trucks yet'}
              description={query || status !== 'ALL' ? 'Try adjusting your search or filter.' : 'Register the first vehicle in the fleet.'}
              action={!query && status === 'ALL' ? <Button size="sm" onClick={() => setFormTarget('new')}>Register truck</Button> : undefined}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-canvas text-xs uppercase tracking-wide text-ink-muted">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Fleet code</th>
                    <th className="px-5 py-3 font-semibold">Registration</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Capacity</th>
                    <th className="px-5 py-3 font-semibold">Registered</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {trucks.data.items.map((truck) => (
                    <tr key={truck.id} className="hover:bg-canvas/60">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-ink">{truck.fleetCode}</p>
                        <p className="mt-0.5 text-xs text-ink-muted">{truck.displayName ?? 'No display name'}</p>
                      </td>
                      <td className="px-5 py-3.5 font-medium text-ink">{truck.registrationNumber}</td>
                      <td className="px-5 py-3.5">
                        <Badge tone={statusTone[truck.status]}>{truck.status}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-ink-muted">
                        {truck.capacity === null ? '—' : `${truck.capacity} L`}
                      </td>
                      <td className="px-5 py-3.5 text-ink-muted">{formatDate(truck.createdAt)}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" aria-label={`Edit ${truck.fleetCode}`} onClick={() => setFormTarget(truck)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-state-red hover:bg-red-50 hover:text-state-red"
                            aria-label={`Deactivate ${truck.fleetCode}`}
                            disabled={truck.status === 'INACTIVE'}
                            onClick={() => setDeactivateTarget(truck)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>

        {trucks.data && trucks.data.meta.totalPages > 1 && (
          <footer className="flex items-center justify-center gap-3 border-t border-line px-5 py-4">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
            <span className="text-sm text-ink-muted">Page {trucks.data.meta.page} of {trucks.data.meta.totalPages}</span>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= trucks.data.meta.totalPages}
              onClick={() => setPage((value) => value + 1)}
            >
              Next
            </Button>
          </footer>
        )}
      </Card>

      {formTarget && (
        <TruckFormDialog
          key={formTarget === 'new' ? 'new' : formTarget.id}
          truck={formTarget === 'new' ? null : formTarget}
          onClose={() => setFormTarget(null)}
          onSuccess={setNotice}
        />
      )}

      <Dialog
        open={deactivateTarget !== null}
        title="Deactivate truck"
        description={`${deactivateTarget?.fleetCode ?? 'This truck'} will be marked inactive.`}
        onClose={() => setDeactivateTarget(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeactivateTarget(null)}>Cancel</Button>
            <Button variant="danger" loading={deactivate.isPending} onClick={() => void handleDeactivate()}>Deactivate</Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">Inactive trucks remain in the fleet record but are excluded from availability.</p>
      </Dialog>
    </div>
  );
}
