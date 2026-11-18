import { Bell, Check, Globe2, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';

const notificationOptions = [
  { id: 'exceptions', label: 'Pickup exceptions', detail: 'Alert me when a collection is marked missed.' },
  { id: 'reports', label: 'Weekly reports', detail: 'Send a performance summary every Monday.' },
  { id: 'verification', label: 'Resident verification', detail: 'Notify me when new accounts need review.' }
] as const;

type NotificationId = (typeof notificationOptions)[number]['id'];

export function SettingsPage() {
  const [notifications, setNotifications] = useState<Record<NotificationId, boolean>>({
    exceptions: true,
    reports: true,
    verification: false
  });
  const [saved, setSaved] = useState(false);

  const toggleNotification = (id: NotificationId) => {
    setNotifications((current) => ({ ...current, [id]: !current[id] }));
    setSaved(false);
  };

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[.16em] text-emerald-700">Workspace</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Settings</h1>
          <p className="mt-1 text-sm text-slate-500">Manage your administrator profile, alerts, and workspace preferences.</p>
        </div>
        <Button size="sm" onClick={() => setSaved(true)}><Check size={15}/> Save changes</Button>
      </header>

      {saved && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <Check size={15}/> Settings saved for this session.
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.15fr_.85fr]">
        <Card>
          <CardHeader title="Administrator profile" description="Your account identity and contact details" />
          <CardBody className="space-y-5">
            <div className="flex items-center gap-4">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-emerald-100 text-base font-extrabold text-emerald-800">PA</span>
              <div>
                <p className="font-bold text-slate-900">PWCS Administrator</p>
                <p className="mt-0.5 text-xs text-slate-500">admin@pwcs.rw</p>
                <Badge tone="success">Administrator</Badge>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-slate-600"><UserRound size={13}/> Full name</span>
                <input defaultValue="PWCS Administrator" className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10" />
              </label>
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-slate-600"><Mail size={13}/> Email address</span>
                <input defaultValue="admin@pwcs.rw" type="email" className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10" />
              </label>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700"><ShieldCheck size={15} className="text-emerald-700"/> Account security</div>
              <p className="mt-1 text-[11px] leading-5 text-slate-500">Your session is protected by secure cookies. Contact the system owner to rotate credentials.</p>
            </div>
          </CardBody>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Notifications" description="Choose the alerts you receive" />
            <CardBody className="space-y-3">
              {notificationOptions.map((option) => {
                const enabled = notifications[option.id];
                return (
                  <div key={option.id} className="flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><Bell size={16}/></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-800">{option.label}</p>
                      <p className="mt-0.5 text-[10px] leading-4 text-slate-400">{option.detail}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={`Toggle ${option.label}`}
                      onClick={() => toggleNotification(option.id)}
                      className={`relative h-6 w-11 shrink-0 rounded-full transition ${enabled ? 'bg-emerald-600' : 'bg-slate-200'}`}
                    >
                      <span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-all ${enabled ? 'left-6' : 'left-1'}`} />
                    </button>
                  </div>
                );
              })}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Workspace preferences" description="Regional display defaults" />
            <CardBody className="space-y-4">
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-slate-600"><Globe2 size={13}/> Time zone</span>
                <select defaultValue="UTC" className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:bg-white">
                  <option value="UTC">UTC (Coordinated Universal Time)</option>
                  <option value="CAT">CAT (Central Africa Time)</option>
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 text-[11px] font-bold text-slate-600">Week starts on</span>
                <select defaultValue="Monday" className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:bg-white">
                  <option>Monday</option>
                  <option>Sunday</option>
                </select>
              </label>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
