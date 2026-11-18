import { ArrowRight, Bell, CheckCheck, Inbox } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { notifications as seedNotifications } from '../../data/notifications';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../lib/cn';

type Filter = 'all' | 'unread';

export function NotificationsPage() {
  const { user } = useAuth();
  const admin = user?.role === 'ADMIN';
  const [items, setItems] = useState(() => seedNotifications.map((item) => ({ ...item })));
  const [filter, setFilter] = useState<Filter>('all');
  const unread = items.filter((item) => !item.read).length;
  const visible = filter === 'unread' ? items.filter((item) => !item.read) : items;

  const markAllRead = () => setItems((current) => current.map((item) => ({ ...item, read: true })));

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[.16em] text-emerald-700">{admin ? 'Workspace' : 'Resident portal'}</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Notifications</h1>
          <p className="mt-1 text-sm text-slate-500">
            {admin ? 'Collection operations, fleet updates, and account activity.' : 'Collection updates and account activity.'}
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={markAllRead} disabled={!unread}>
          <CheckCheck size={15} /> Mark all read
        </Button>
      </header>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_.65fr]">
        <Card>
          <CardHeader
            title="Recent notifications"
            description={unread ? `${unread} unread ${unread === 1 ? 'update' : 'updates'}` : 'All caught up'}
            action={
              <div className="flex rounded-lg border border-line bg-canvas p-1">
                {(['all', 'unread'] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setFilter(value)}
                    className={cn(
                      'rounded-md px-2.5 py-1 text-[10px] font-bold capitalize transition',
                      filter === value ? 'bg-white text-emerald-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                    )}
                  >
                    {value}
                  </button>
                ))}
              </div>
            }
          />
          {visible.length ? (
            <div className="divide-y divide-slate-100">
              {visible.map(({ id, title, detail, time, category, read, icon: Icon }) => (
                <div key={id} className={cn('flex gap-3 px-5 py-4', !read && 'bg-emerald-50')}>
                  <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl text-emerald-700">
                    <Icon size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-slate-800">{title}</p>
                      {!read && <span className="h-2 w-2 rounded-full bg-emerald-600" aria-label="Unread" />}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{detail}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Badge tone={category === 'Fleet' ? 'warning' : category === 'Residents' ? 'info' : 'success'}>{category}</Badge>
                      <span className="text-[10px] font-semibold text-slate-400">{time}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-emerald-700"><Inbox size={22} /></span>
              <p className="mt-3 text-sm font-bold text-slate-800">No unread notifications</p>
              <p className="mt-1 text-xs text-slate-500">You are all caught up for now.</p>
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Notification settings" description="Control what reaches your inbox" />
            <CardBody className="space-y-3">
              {['Collection reminders', 'Fleet and route updates', 'Account activity'].map((label) => (
                <div key={label} className="flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><Bell size={16} /></span>
                  <p className="text-xs font-bold text-slate-800">{label}</p>
                </div>
              ))}
              <Link
                to={admin ? '/admin/settings' : '/resident'}
                className="flex items-center justify-between rounded-xl bg-[#f3f8f4] px-4 py-3 text-xs font-extrabold text-emerald-800 hover:bg-emerald-50"
              >
                Manage preferences <ArrowRight size={15} />
              </Link>
            </CardBody>
          </Card>

          <div className="rounded-2xl bg-[#eaf5ec] px-5 py-4">
            <p className="text-sm font-extrabold text-emerald-950">Stay in the loop</p>
            <p className="mt-1 text-xs leading-5 text-emerald-900/65">Important collection updates appear here and in the notification bell.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
