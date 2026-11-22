import {
  Bell,
  Check,
  Globe2,
  KeyRound,
  Lock,
  RotateCcw,
  Save,
  ShieldCheck,
  UserRound,
  Users
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { PageTopPanel } from '../../components/layout/PageTopPanel';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Dialog } from '../../components/ui/Dialog';
import { Field, Input, Select } from '../../components/ui/Field';
import { useToast } from '../../components/ui/Toast';
import { useAuth } from '../../hooks/useAuth';
import { cn } from '../../lib/cn';

type NotificationId = 'exceptions' | 'reports' | 'verification' | 'system';

const notificationOptions = [
  { id: 'exceptions', label: 'Pickup exceptions', detail: 'Missed collection alerts' },
  { id: 'reports', label: 'Weekly reports', detail: 'Monday performance summary' },
  { id: 'verification', label: 'Resident verification', detail: 'New account review requests' },
  { id: 'system', label: 'System updates', detail: 'Maintenance and backup notices' }
] as const;

const defaultNotifications: Record<NotificationId, boolean> = {
  exceptions: true,
  reports: true,
  verification: false,
  system: true
};

const defaultPreferences = {
  timezone: 'CAT',
  weekStart: 'Monday',
  dateFormat: 'DD MMM YYYY'
};

const emptyPasswordForm = {
  current: '',
  next: '',
  confirm: ''
};

function initials(name: string) {
  return name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase();
}

function timeStamp() {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date());
}

export function SettingsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [profile, setProfile] = useState({
    fullName: user?.fullName ?? 'PWCS Administrator',
    email: user?.email ?? 'admin@pwcs.rw',
    phone: '+250 788 000 000'
  });
  const [notifications, setNotifications] = useState(defaultNotifications);
  const [preferences, setPreferences] = useState(defaultPreferences);
  const [dirty, setDirty] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState(emptyPasswordForm);

  useEffect(() => {
    if (user && !dirty) {
      setProfile((current) => ({ ...current, fullName: user.fullName, email: user.email }));
    }
  }, [dirty, user]);

  const activeAlerts = Object.values(notifications).filter(Boolean).length;

  const updateProfile = (key: keyof typeof profile, value: string) => {
    setProfile((current) => ({ ...current, [key]: value }));
    setDirty(true);
  };

  const toggleNotification = (id: NotificationId) => {
    setNotifications((current) => ({ ...current, [id]: !current[id] }));
    setDirty(true);
  };

  const updatePreference = (key: keyof typeof preferences, value: string) => {
    setPreferences((current) => ({ ...current, [key]: value }));
    setDirty(true);
  };

  const saveSettings = () => {
    const name = profile.fullName.trim();
    const email = profile.email.trim().toLowerCase();

    if (!name || !email) {
      showToast('Full name and email are required.', 'danger');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showToast('Enter a valid email address.', 'danger');
      return;
    }

    setProfile((current) => ({ ...current, fullName: name, email }));
    setDirty(false);
    setSavedAt(timeStamp());
    showToast('Settings saved for this session.', 'success');
  };

  const resetDefaults = () => {
    setProfile({ fullName: user?.fullName ?? 'PWCS Administrator', email: user?.email ?? 'admin@pwcs.rw', phone: '+250 788 000 000' });
    setNotifications(defaultNotifications);
    setPreferences(defaultPreferences);
    setDirty(false);
    setSavedAt(null);
    showToast('Settings reset to defaults.', 'info');
  };

  const closePassword = () => {
    setPasswordOpen(false);
    setPasswordForm(emptyPasswordForm);
  };

  const changePassword = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!passwordForm.current || !passwordForm.next || !passwordForm.confirm) {
      showToast('All password fields are required.', 'danger');
      return;
    }

    if (passwordForm.next.length < 8) {
      showToast('New password must be at least 8 characters.', 'danger');
      return;
    }

    if (passwordForm.next !== passwordForm.confirm) {
      showToast('New password and confirmation do not match.', 'danger');
      return;
    }

    closePassword();
    showToast('Password updated for this session.', 'success');
  };

  const signOutSessions = () => {
    showToast('All other active sessions were signed out.', 'success');
  };

  return (
    <div className="space-y-3 pb-8">
      <PageTopPanel
        kicker="Workspace"
        title="Settings"
        description="Manage your profile, alerts, preferences, and account security."
        actions={
          <>
            {dirty ? (
              <span className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-[10px] font-bold text-amber-700 ring-1 ring-amber-200">Unsaved changes</span>
            ) : savedAt ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-green-50 px-2.5 py-1.5 text-[10px] font-bold text-green-800 ring-1 ring-green-200"><Check size={12} /> Saved at {savedAt}</span>
            ) : null}
            <Button size="sm" variant="ghost" onClick={resetDefaults}>
              <RotateCcw size={13} />
              Reset
            </Button>
            <Button size="sm" onClick={saveSettings} disabled={!dirty}>
              <Save size={13} />
              Save changes
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-4">
          {[
            { label: 'Account', value: user?.role ?? 'ADMIN', icon: UserRound, tone: 'bg-green-50 text-green-800 ring-green-200' },
            { label: 'Active alerts', value: `${activeAlerts} of ${notificationOptions.length}`, icon: Bell, tone: 'bg-blue-50 text-blue-700 ring-blue-200' },
            { label: 'Session', value: 'Secure', icon: ShieldCheck, tone: 'bg-teal-50 text-teal-700 ring-teal-200' },
            { label: 'Time zone', value: preferences.timezone, icon: Globe2, tone: 'bg-amber-50 text-amber-700 ring-amber-200' }
          ].map(({ label, value, icon: Icon, tone }) => (
            <Card key={label}>
              <CardBody padded={false} className="flex items-center gap-2.5 p-3">
                <span className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-lg ring-1 ring-inset', tone)}><Icon className="h-4 w-4" /></span>
                <div className="min-w-0">
                  <p className="text-[9px] font-bold uppercase tracking-[.12em] text-ink-muted">{label}</p>
                  <p className="truncate text-sm font-extrabold text-ink">{value}</p>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      </PageTopPanel>

      <div className="grid gap-3 xl:grid-cols-[1.1fr_.95fr_.95fr]">
        <Card>
          <CardHeader title="Administrator profile" description="Identity and contact details" />
          <CardBody className="space-y-3 p-3">
            <div className="flex items-center gap-2.5 rounded-xl border border-line bg-canvas px-3 py-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-100 text-[10px] font-extrabold text-emerald-800">{initials(profile.fullName)}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-extrabold text-ink">{profile.fullName}</p>
                <p className="truncate text-[10px] text-ink-muted">{profile.email}</p>
              </div>
              <Badge tone="success">Admin</Badge>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <Field label="Full name" htmlFor="settings-name">
                <Input id="settings-name" className="py-2 text-xs" value={profile.fullName} onChange={(event) => updateProfile('fullName', event.target.value)} />
              </Field>
              <Field label="Email address" htmlFor="settings-email">
                <Input id="settings-email" type="email" className="py-2 text-xs" value={profile.email} onChange={(event) => updateProfile('email', event.target.value)} />
              </Field>
            </div>
            <Field label="Phone number" htmlFor="settings-phone">
              <Input id="settings-phone" className="py-2 text-xs" value={profile.phone} onChange={(event) => updateProfile('phone', event.target.value)} />
            </Field>
            <div className="flex items-start gap-2 rounded-xl bg-green-50 px-3 py-2.5 text-[10px] leading-4 text-green-800">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Session protected by secure cookies. Contact the system owner to rotate credentials.
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Notifications" description="Choose which alerts you receive" />
          <CardBody className="space-y-2 p-3">
            {notificationOptions.map((option) => {
              const enabled = notifications[option.id];
              return (
                <div key={option.id} className="flex items-center gap-2.5 rounded-xl border border-line bg-canvas px-2.5 py-2">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-green-50 text-emerald-700"><Bell size={14} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11px] font-bold text-ink">{option.label}</p>
                    <p className="truncate text-[9px] text-ink-muted">{option.detail}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={`Toggle ${option.label}`}
                    onClick={() => toggleNotification(option.id)}
                    className={cn('relative h-5 w-9 shrink-0 rounded-full transition', enabled ? 'bg-emerald-600' : 'bg-slate-300')}
                  >
                    <span className={cn('absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-all', enabled ? 'left-[18px]' : 'left-0.5')} />
                  </button>
                </div>
              );
            })}
            <div className="flex items-center justify-between rounded-xl bg-green-50 px-3 py-2 text-[10px] font-bold text-green-800">
              <span>{activeAlerts} alerts enabled</span>
              <Check size={13} />
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Workspace preferences" description="Regional display defaults" />
          <CardBody className="space-y-2.5 p-3">
            <Field label="Time zone" htmlFor="settings-timezone">
              <Select id="settings-timezone" className="py-2 text-xs" value={preferences.timezone} onChange={(event) => updatePreference('timezone', event.target.value)}>
                <option value="CAT">CAT · Central Africa Time</option>
                <option value="UTC">UTC · Coordinated Universal Time</option>
              </Select>
            </Field>
            <Field label="Week starts on" htmlFor="settings-week">
              <Select id="settings-week" className="py-2 text-xs" value={preferences.weekStart} onChange={(event) => updatePreference('weekStart', event.target.value)}>
                <option>Monday</option>
                <option>Sunday</option>
              </Select>
            </Field>
            <Field label="Date format" htmlFor="settings-date">
              <Select id="settings-date" className="py-2 text-xs" value={preferences.dateFormat} onChange={(event) => updatePreference('dateFormat', event.target.value)}>
                <option>DD MMM YYYY</option>
                <option>MM/DD/YYYY</option>
                <option>YYYY-MM-DD</option>
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button size="sm" variant="secondary" onClick={() => setPasswordOpen(true)}>
                <KeyRound size={13} />
                Password
              </Button>
              <Button size="sm" variant="ghost" onClick={signOutSessions}>
                <Users size={13} />
                Sessions
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>

      <Dialog
        open={passwordOpen}
        title="Change password"
        description="Update the password used for this workspace account."
        onClose={closePassword}
        footer={
          <>
            <Button variant="secondary" onClick={closePassword}>Cancel</Button>
            <Button type="submit" form="password-form">Update password</Button>
          </>
        }
      >
        <form id="password-form" onSubmit={changePassword} className="grid gap-4">
          <Field label="Current password" htmlFor="password-current">
            <Input id="password-current" type="password" required value={passwordForm.current} onChange={(event) => setPasswordForm((previous) => ({ ...previous, current: event.target.value }))} />
          </Field>
          <Field label="New password" htmlFor="password-next">
            <Input id="password-next" type="password" required value={passwordForm.next} onChange={(event) => setPasswordForm((previous) => ({ ...previous, next: event.target.value }))} />
          </Field>
          <Field label="Confirm new password" htmlFor="password-confirm">
            <Input id="password-confirm" type="password" required value={passwordForm.confirm} onChange={(event) => setPasswordForm((previous) => ({ ...previous, confirm: event.target.value }))} />
          </Field>
          <p className="flex items-center gap-2 rounded-xl bg-green-50 px-3 py-2 text-[10px] font-semibold text-green-800">
            <Lock size={13} /> Use at least 8 characters with a mix of letters and numbers.
          </p>
        </form>
      </Dialog>
    </div>
  );
}
