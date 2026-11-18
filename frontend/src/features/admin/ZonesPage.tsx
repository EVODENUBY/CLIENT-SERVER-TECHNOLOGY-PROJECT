import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Dialog } from '../../components/ui/Dialog';
import { Input } from '../../components/ui/Field';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useZoneAdmin, useAdminZones } from '../../hooks/useZones';
import { errorMessage } from '../../lib/api';
import { formatDate } from '../../lib/format';
import type { Zone } from '../../types/api';
import { ZoneFormDialog } from './ZoneFormDialog';

export function ZonesPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [formTarget, setFormTarget] = useState<Zone | 'new' | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<Zone | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const query = useDebouncedValue(search.trim());
  const zones = useAdminZones({ q: query || undefined, page, limit: 10 });
  const { deactivate } = useZoneAdmin();

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleDeactivate = async () => {
    if (!deactivateTarget) return;

    try {
      await deactivate.mutateAsync(deactivateTarget.id);
      setNotice(`${deactivateTarget.name} has been deactivated.`);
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
          <h1 className="text-2xl font-black tracking-tight text-brand-950">Zones</h1>
          <p className="mt-1 text-sm text-ink-muted">Create and maintain collection zones.</p>
        </div>
        <Button onClick={() => setFormTarget('new')}>
          <Plus className="h-4 w-4" />
          New zone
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
          title="Zone directory"
          description="All zones, including deactivated records"
          action={
            <div className="relative w-full sm:w-64">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <Input
                type="search"
                value={search}
                onChange={(event) => handleSearch(event.target.value)}
                placeholder="Search zones..."
                aria-label="Search zones"
                className="pl-10"
              />
            </div>
          }
        />
        <CardBody className="p-0">
          {zones.isPending ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-10 w-full" />)}
            </div>
          ) : zones.isError ? (
            <ErrorState message={errorMessage(zones.error)} onRetry={() => void zones.refetch()} />
          ) : zones.data.items.length === 0 ? (
            <EmptyState
              title={query ? 'No matching zones' : 'No zones yet'}
              description={query ? `Nothing matched “${query}”.` : 'Create your first collection zone to get started.'}
              action={!query ? <Button size="sm" onClick={() => setFormTarget('new')}>Create zone</Button> : undefined}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="bg-canvas text-xs uppercase tracking-wide text-ink-muted">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Name</th>
                    <th className="px-5 py-3 font-semibold">Address</th>
                    <th className="px-5 py-3 font-semibold">Status</th>
                    <th className="px-5 py-3 font-semibold">Created</th>
                    <th className="px-5 py-3 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {zones.data.items.map((zone) => (
                    <tr key={zone.id} className="hover:bg-canvas/60">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-ink">{zone.name}</p>
                        <p className="mt-0.5 max-w-xs truncate text-xs text-ink-muted">{zone.description ?? 'No description'}</p>
                      </td>
                      <td className="px-5 py-3.5 text-ink-muted">{zone.addressLabel ?? '—'}</td>
                      <td className="px-5 py-3.5">
                        <Badge tone={zone.isActive ? 'success' : 'neutral'}>{zone.isActive ? 'Active' : 'Inactive'}</Badge>
                      </td>
                      <td className="px-5 py-3.5 text-ink-muted">{formatDate(zone.createdAt)}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="sm" aria-label={`Edit ${zone.name}`} onClick={() => setFormTarget(zone)}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-state-red hover:bg-red-50 hover:text-state-red"
                            aria-label={`Deactivate ${zone.name}`}
                            disabled={!zone.isActive}
                            onClick={() => setDeactivateTarget(zone)}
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

        {zones.data && zones.data.meta.totalPages > 1 && (
          <footer className="flex items-center justify-center gap-3 border-t border-line px-5 py-4">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
            <span className="text-sm text-ink-muted">Page {zones.data.meta.page} of {zones.data.meta.totalPages}</span>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= zones.data.meta.totalPages}
              onClick={() => setPage((value) => value + 1)}
            >
              Next
            </Button>
          </footer>
        )}
      </Card>

      {formTarget && (
        <ZoneFormDialog
          key={formTarget === 'new' ? 'new' : formTarget.id}
          zone={formTarget === 'new' ? null : formTarget}
          onClose={() => setFormTarget(null)}
          onSuccess={setNotice}
        />
      )}

      <Dialog
        open={deactivateTarget !== null}
        title="Deactivate zone"
        description={`${deactivateTarget?.name ?? 'This zone'} will no longer appear in the public directory.`}
        onClose={() => setDeactivateTarget(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeactivateTarget(null)}>Cancel</Button>
            <Button variant="danger" loading={deactivate.isPending} onClick={() => void handleDeactivate()}>Deactivate</Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">This action hides the zone from public visitors. Existing records remain in the system.</p>
      </Dialog>
    </div>
  );
}
