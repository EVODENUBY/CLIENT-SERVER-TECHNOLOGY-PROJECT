import {
  ArrowRight,
  Bell,
  BellRing,
  CalendarCheck,
  CheckCheck,
  Inbox,
  Mail,
  MailOpen,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  Truck,
  Users,
  X,
  type LucideIcon
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PageTopPanel } from '../../components/layout/PageTopPanel';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Dialog } from '../../components/ui/Dialog';
import { Field, Input, Select } from '../../components/ui/Field';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../hooks/useAuth';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useAdminNotificationMutations, useAdminNotifications, useNotificationMutations, useNotifications, useRealtimeNotifications } from '../../hooks/useNotifications';
import { errorMessage } from '../../lib/api';
import { cn } from '../../lib/cn';
import type { AdminNotification, AppNotification, NotificationCategory, Role } from '../../types/api';

type ReadFilter = 'all' | 'unread' | 'read';
type CategoryFilter = NotificationCategory | 'all';
type SettingKey = 'collections' | 'fleet' | 'account';

const apiCategories: NotificationCategory[] = ['COLLECTIONS', 'FLEET', 'RESIDENTS', 'SYSTEM'];
const emptyItems: AppNotification[] = [];

const categoryLabel: Record<NotificationCategory, string> = {
  COLLECTIONS: 'Collections',
  FLEET: 'Fleet',
  RESIDENTS: 'Residents',
  SYSTEM: 'System'
};

const categoryTone: Record<NotificationCategory, 'success' | 'warning' | 'info' | 'danger'> = {
  COLLECTIONS: 'success',
  FLEET: 'warning',
  RESIDENTS: 'info',
  SYSTEM: 'danger'
};

const categoryIcon: Record<NotificationCategory, LucideIcon> = {
  COLLECTIONS: CalendarCheck,
  FLEET: Truck,
  RESIDENTS: Users,
  SYSTEM: ShieldCheck
};

const settingLabels: Record<SettingKey, string> = {
  collections: 'Collection reminders',
  fleet: 'Fleet and route updates',
  account: 'Account activity'
};

const emptyForm = {
  title: '',
  detail: '',
  category: 'COLLECTIONS' as NotificationCategory,
  audience: 'RESIDENT' as Role
};

function relativeTime(value: string) {
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return '';

  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  return new Date(timestamp).toLocaleDateString();
}

export function NotificationsPage() {
  const { user } = useAuth();
  const admin = user?.role === 'ADMIN';
  const [readFilter, setReadFilter] = useState<ReadFilter>('all');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [search, setSearch] = useState('');
  const [settings, setSettings] = useState<Record<SettingKey, boolean>>({ collections: true, fleet: true, account: true });
  const [composeOpen, setComposeOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const { showToast } = useToast();
  const query = useDebouncedValue(search.trim());

  const residentNotifications = useNotifications({ page: 1, limit: 100 }, !admin);
  const adminNotifications = useAdminNotifications(
    {
      page: 1,
      limit: 100,
      q: admin ? query : undefined,
      category: admin && category !== 'all' ? category : undefined,
      unreadOnly: admin && readFilter !== 'all' ? (readFilter === 'unread' ? 'true' : 'false') : undefined
    },
    admin
  );
  const notifications = admin ? adminNotifications : residentNotifications;
  const { markRead, markAllRead, remove, create } = useNotificationMutations();
  const adminMutations = useAdminNotificationMutations();
  useRealtimeNotifications(false);

  const items = (notifications.data?.items ?? emptyItems) as AppNotification[];
  const pending = notifications.isPending;
  const statsPending = pending || notifications.isError;
  const bulkReadPending = admin ? adminMutations.setRead.isPending : markAllRead.isPending || markRead.isPending;
  const deletePending = admin ? adminMutations.remove.isPending : remove.isPending;

  const meta = notifications.data?.meta as { total?: number; unread?: number } | undefined;
  const unreadCount = meta?.unread ?? items.filter((item) => !item.read).length;
  const totalCount = meta?.total ?? items.length;
  const readCount = Math.max(0, totalCount - unreadCount);

  const categoryCounts = useMemo(() => apiCategories.reduce((counts, item) => ({
    ...counts,
    [item]: items.filter((notification) => notification.category === item).length
  }), {} as Record<NotificationCategory, number>), [items]);

  const visible = useMemo(() => {
    const needle = query.toLowerCase();

    return items.filter((item) => {
      const matchesRead = readFilter === 'all' || (readFilter === 'unread' ? !item.read : item.read);
      const matchesCategory = category === 'all' || item.category === category;
      const matchesQuery = !needle || [item.title, item.message, categoryLabel[item.category], relativeTime(item.createdAt)]
        .some((value) => value.toLowerCase().includes(needle));
      return matchesRead && matchesCategory && matchesQuery;
    });
  }, [category, items, query, readFilter]);

  const hasFilters = Boolean(query) || readFilter !== 'all' || category !== 'all';

  const clearFilters = () => {
    setSearch('');
    setReadFilter('all');
    setCategory('all');
  };

  const toggleRead = async (item: AppNotification) => {
    const next = !item.read;
    try {
      if (admin) {
        await adminMutations.setRead.mutateAsync({ id: item.id, read: next });
      } else {
        await markRead.mutateAsync({ id: item.id, read: next });
      }
      showToast(next ? 'Notification marked as read.' : 'Notification marked as unread.', next ? 'success' : 'info');
    } catch (error) {
      showToast(errorMessage(error), 'danger');
    }
  };

  const handleMarkAllRead = async () => {
    if (unreadCount === 0) return;
    try {
      if (admin) {
        const targets = items.filter((item) => !item.read);
        await Promise.all(targets.map((item) => adminMutations.setRead.mutateAsync({ id: item.id, read: true })));
        showToast(`${targets.length} notifications marked as read.`, 'success');
        return;
      }
      await markAllRead.mutateAsync();
      showToast('All notifications marked as read.', 'success');
    } catch (error) {
      showToast(errorMessage(error), 'danger');
    }
  };

  const handleMarkAllUnread = async () => {
    const targets = items.filter((item) => item.read);
    if (targets.length === 0) return;
    try {
      await Promise.all(
        targets.map((item) =>
          admin
            ? adminMutations.setRead.mutateAsync({ id: item.id, read: false })
            : markRead.mutateAsync({ id: item.id, read: false })
        )
      );
      showToast(`${targets.length} notifications marked as unread.`, 'info');
    } catch (error) {
      showToast(errorMessage(error), 'danger');
    }
  };

  const deleteNotification = async (item: AppNotification) => {
    try {
      if (admin) {
        await adminMutations.remove.mutateAsync(item.id);
      } else {
        await remove.mutateAsync(item.id);
      }
      showToast(`${item.title} deleted.`, 'danger');
    } catch (error) {
      showToast(errorMessage(error), 'danger');
    }
  };

  const clearRead = async () => {
    const targets = items.filter((item) => item.read);
    if (targets.length === 0) return;
    try {
      await Promise.all(
        targets.map((item) => (admin ? adminMutations.remove.mutateAsync(item.id) : remove.mutateAsync(item.id)))
      );
      showToast(`${targets.length} read notifications cleared.`, 'danger');
    } catch (error) {
      showToast(errorMessage(error), 'danger');
    }
  };

  const resetNotifications = () => {
    clearFilters();
    setSettings({ collections: true, fleet: true, account: true });
    void notifications.refetch();
    showToast('Notifications refreshed.', 'info');
  };

  const toggleSetting = (key: SettingKey) => {
    const next = !settings[key];
    setSettings((previous) => ({ ...previous, [key]: next }));
    showToast(`${settingLabels[key]} ${next ? 'enabled' : 'disabled'}.`, next ? 'success' : 'info');
  };

  const closeCompose = () => {
    setComposeOpen(false);
    setForm(emptyForm);
  };

  const createNotification = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = form.title.trim();
    const message = form.detail.trim();

    if (!title || !message) {
      showToast('Title and detail are required.', 'danger');
      return;
    }

    try {
      await create.mutateAsync({ title, message, category: form.category, role: form.audience });
      showToast('Notification created and sent to the inbox.', 'success');
      closeCompose();
    } catch (error) {
      showToast(errorMessage(error), 'danger');
    }
  };

  return (
    <div className="space-y-5 pb-8">
      <PageTopPanel
        kicker={admin ? 'Workspace' : 'Resident portal'}
        title="Notifications"
        description={admin ? 'Review and manage every notification sent across the workspace.' : 'Collection updates and account activity.'}
        actions={
          <>
            <Button size="sm" variant="ghost" onClick={resetNotifications} disabled={pending}>
              <RotateCcw size={14} />
              Reset
            </Button>
            {admin && (
              <Button size="sm" onClick={() => setComposeOpen(true)}>
                <Plus size={14} />
                New notification
              </Button>
            )}
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-3">
          <Card>
            <CardBody padded={false} className="flex items-center gap-3 p-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-green-50 text-green-800 ring-1 ring-green-200"><BellRing className="h-5 w-5" /></span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Unread</p>
                <p className="text-2xl font-extrabold text-ink">{statsPending ? '—' : unreadCount}</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody padded={false} className="flex items-center gap-3 p-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700 ring-1 ring-blue-200"><Inbox className="h-5 w-5" /></span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Total updates</p>
                <p className="text-2xl font-extrabold text-ink">{statsPending ? '—' : totalCount}</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody padded={false} className="flex items-center gap-3 p-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-200"><CheckCheck className="h-5 w-5" /></span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Read</p>
                <p className="text-2xl font-extrabold text-ink">{statsPending ? '—' : readCount}</p>
              </div>
            </CardBody>
          </Card>
        </div>
      </PageTopPanel>

      <div className="grid gap-5 xl:grid-cols-[1.35fr_.65fr]">
        <Card>
          <CardHeader
            title={admin ? 'Notification management' : 'Recent notifications'}
            description={statsPending ? 'Loading inbox' : unreadCount ? `${unreadCount} unread ${unreadCount === 1 ? 'update' : 'updates'}` : 'All caught up'}
            action={
              <div className="flex rounded-lg border border-line bg-canvas p-1">
                {(['all', 'unread', 'read'] as ReadFilter[]).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setReadFilter(value)}
                    className={cn(
                      'rounded-md px-2.5 py-1 text-[10px] font-bold capitalize transition',
                      readFilter === value ? 'bg-surface text-emerald-700 shadow-sm' : 'text-ink-muted hover:text-ink'
                    )}
                  >
                    {value}
                  </button>
                ))}
              </div>
            }
          />

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div className="flex flex-wrap gap-1.5">
              {(['all', ...apiCategories] as CategoryFilter[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(item)}
                  className={cn(
                    'rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition',
                    category === item ? 'bg-emerald-700 text-white' : 'bg-canvas text-ink-muted ring-1 ring-line hover:text-ink'
                  )}
                >
                  {item === 'all' ? 'All' : categoryLabel[item]}
                  <span className={cn('ml-1.5 rounded px-1 py-0.5 text-[9px]', category === item ? 'bg-white/20' : 'bg-surface')}>
                    {item === 'all' ? items.length : categoryCounts[item]}
                  </span>
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              <Input
                aria-label="Search notifications"
                className="w-[190px] py-2 pl-8 pr-8 text-xs"
                placeholder="Search notifications..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {search && (
                <button type="button" aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink" onClick={() => setSearch('')}>
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {pending ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex gap-3">
                  <Skeleton className="h-9 w-9 shrink-0 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3 w-2/5" />
                    <Skeleton className="h-3 w-4/5" />
                  </div>
                </div>
              ))}
            </div>
          ) : notifications.isError ? (
            <ErrorState message={errorMessage(notifications.error)} onRetry={() => void notifications.refetch()} />
          ) : visible.length ? (
            <div className="divide-y divide-line">
              {visible.map((item) => {
                const Icon = categoryIcon[item.category] ?? Bell;
                const label = categoryLabel[item.category] ?? item.category;
                 const time = relativeTime(item.createdAt);
                 const recipient = item as AdminNotification;

                 return (

                  <article key={item.id} className={cn('flex gap-3 px-4 py-3 transition', !item.read && 'bg-green-50/60')}>
                    <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface text-emerald-700 ring-1 ring-line">
                      <Icon size={17} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs font-bold text-ink">{item.title}</p>
                        {!item.read && <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-label="Unread" />}
                      </div>
                      <p className="mt-0.5 text-[11px] text-ink-muted">{item.message}</p>
                      {admin && (
                        <p className="mt-1 text-[10px] font-semibold text-ink-muted">
                          To: {recipient.recipientName ?? 'Unknown user'} · {recipient.recipientEmail ?? '—'}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <Badge tone={categoryTone[item.category] ?? 'success'}>{label}</Badge>
                        <span className="text-[10px] font-semibold text-ink-muted">{time}</span>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-start gap-0.5">
                      {item.read ? (
                        <Button variant="ghost" size="sm" className="px-1.5 py-1" aria-label={`Mark ${item.title} unread`} title="Mark unread" onClick={() => void toggleRead(item)}>
                          <Mail className="h-3.5 w-3.5" />
                        </Button>
                      ) : (
                        <Button variant="ghost" size="sm" className="px-1.5 py-1 text-emerald-700 hover:bg-green-50 hover:text-emerald-800" aria-label={`Mark ${item.title} read`} title="Mark read" onClick={() => void toggleRead(item)}>
                          <MailOpen className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      <Button variant="ghost" size="sm" className="px-1.5 py-1 text-red-600 hover:bg-red-50 hover:text-red-700" aria-label={`Delete ${item.title}`} title="Delete notification" onClick={() => void deleteNotification(item)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState
              title={hasFilters ? 'No notifications match' : 'No notifications'}
              description={hasFilters ? 'Try another filter or clear the search.' : 'New updates will appear here as they arrive.'}
              action={hasFilters ? <Button size="sm" onClick={clearFilters}>Clear filters</Button> : undefined}
            />
          )}
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Notification settings" description="Control what reaches your inbox" />
            <CardBody className="space-y-3">
              {(Object.keys(settingLabels) as SettingKey[]).map((key) => (
                <div key={key} className="flex items-center gap-3 rounded-xl border border-line bg-canvas px-3 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-green-50 text-emerald-700"><Bell size={16} /></span>
                  <p className="flex-1 text-xs font-bold text-ink">{settingLabels[key]}</p>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings[key]}
                    aria-label={settingLabels[key]}
                    onClick={() => toggleSetting(key)}
                    className={cn('relative h-5 w-9 shrink-0 rounded-full transition', settings[key] ? 'bg-emerald-600' : 'bg-slate-300')}
                  >
                    <span className={cn('absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-all', settings[key] ? 'left-[18px]' : 'left-0.5')} />
                  </button>
                </div>
              ))}
              <Link
                to={admin ? '/admin/settings' : '/resident/settings'}
                className="flex items-center justify-between rounded-xl bg-green-50 px-4 py-3 text-xs font-extrabold text-green-800 transition hover:bg-green-100"
              >
                Manage preferences <ArrowRight size={15} />
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Quick actions" description={admin ? 'Bulk notification management' : 'Bulk inbox operations'} />
            <CardBody className="grid gap-2">
              <Button variant="secondary" size="sm" loading={bulkReadPending} onClick={() => void handleMarkAllRead()} disabled={pending || unreadCount === 0}>
                <CheckCheck size={14} /> Mark all read
              </Button>
              <Button variant="secondary" size="sm" loading={bulkReadPending} onClick={() => void handleMarkAllUnread()} disabled={pending || readCount === 0}>
                <Mail size={14} /> Mark all unread
              </Button>
              <Button variant="ghost" size="sm" loading={deletePending} className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => void clearRead()} disabled={pending || readCount === 0}>
                <Trash2 size={14} /> Clear read
              </Button>
            </CardBody>
          </Card>

          <div className="rounded-2xl bg-[#eaf5ec] px-5 py-4">
            <p className="text-sm font-extrabold text-emerald-950">Stay in the loop</p>
            <p className="mt-1 text-xs leading-5 text-emerald-900/65">Important collection updates appear here and in the notification bell.</p>
          </div>
        </div>
      </div>

      <Dialog
        open={composeOpen}
        title="Create notification"
        description="Send a new update to the notification inbox."
        onClose={closeCompose}
        footer={
          <>
            <Button variant="secondary" onClick={closeCompose}>Cancel</Button>
            <Button type="submit" form="notification-form" loading={create.isPending}>Send notification</Button>
          </>
        }
      >
        <form id="notification-form" onSubmit={(event) => void createNotification(event)} className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" htmlFor="notification-title">
            <Input id="notification-title" required value={form.title} onChange={(event) => setForm((previous) => ({ ...previous, title: event.target.value }))} />
          </Field>
          <Field label="Category" htmlFor="notification-category">
            <Select id="notification-category" value={form.category} onChange={(event) => setForm((previous) => ({ ...previous, category: event.target.value as NotificationCategory }))}>
              {apiCategories.map((item) => <option key={item} value={item}>{categoryLabel[item]}</option>)}
            </Select>
          </Field>
          <Field label="Audience" htmlFor="notification-audience">
            <Select id="notification-audience" value={form.audience} onChange={(event) => setForm((previous) => ({ ...previous, audience: event.target.value as Role }))}>
              <option value="RESIDENT">Residents</option>
              <option value="ADMIN">Admins</option>
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Detail" htmlFor="notification-detail">
              <Input id="notification-detail" required value={form.detail} onChange={(event) => setForm((previous) => ({ ...previous, detail: event.target.value }))} />
            </Field>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
