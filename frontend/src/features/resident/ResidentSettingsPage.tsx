import { BellRing, CalendarDays, Check, Globe2, LockKeyhole, RotateCcw, Save, ShieldCheck, UserRound } from 'lucide-react';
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

type Theme = 'light' | 'dark';
type NotificationKey = 'reminders' | 'exceptions' | 'schedule' | 'system';

interface Preferences {
  timezone: string;
  weekStart: string;
  dateFormat: string;
  theme: Theme;
}

const notificationOptions: Array<{ id: NotificationKey; label: string; detail: string }> = [
  { id: 'reminders', label: 'Pickup reminders', detail: 'Upcoming collection notices' },
  { id: 'exceptions', label: 'Missed collection alerts', detail: 'Changes to your scheduled pickup' },
  { id: 'schedule', label: 'Schedule changes', detail: 'New dates and time windows' },
  { id: 'system', label: 'System notices', detail: 'Maintenance and service updates' }
];

const defaultNotifications: Record<NotificationKey, boolean> = {
  reminders: true,
  exceptions: true,
  schedule: true,
  system: false
};

const defaultPreferences: Preferences = {
  timezone: 'CAT',
  weekStart: 'Monday',
  dateFormat: 'DD MMM YYYY',
  theme: 'light'
};

const emptyPasswordForm = { current: '', next: '', confirm: '' };

function timeStamp() {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date());
}

function NotifyToggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={cn('relative h-5 w-9 shrink-0 rounded-full transition', checked ? 'bg-emerald-600' : 'bg-slate-300')}
    >
      <span className={cn('absolute top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-all', checked ? 'left-[18px]' : 'left-0.5')} />
    </button>
  );
}

export function ResidentSettingsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [profile, setProfile] = useState({
    fullName: user?.fullName ?? 'Resident',
    email: user?.email ?? 'resident@pwcs.rw',
    phone: ''
  });
  const [notifications, setNotifications] = useState(defaultNotifications);
  const [preferences, setPreferences] = useState<Preferences>(defaultPreferences);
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

  const toggleNotification = (id: NotificationKey) => {
    setNotifications((current) => ({ ...current, [id]: !current[id] }));
    setDirty(true);
  };

  const updatePreference = <K extends keyof Preferences>(key: K, value: Preferences[K]) => {
    setPreferences((current) => ({ ...current, [key]: value }));
    setDirty(true);
    if (key === 'theme') {
      document.documentElement.dataset.theme = value;
      document.documentElement.style.colorScheme = value;
      window.dispatchEvent(new CustomEvent<Theme>('pwcs-theme-change', { detail: value as Theme }));
    }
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
    showToast('Resident settings saved for this session.', 'success');
  };

  const resetDefaults = () => {
    setProfile({ fullName: user?.fullName ?? 'Resident', email: user?.email ?? 'resident@pwcs.rw', phone: '' });
    setNotifications(defaultNotifications);
    setPreferences(defaultPreferences);
    document.documentElement.dataset.theme = defaultPreferences.theme;
    document.documentElement.style.colorScheme = defaultPreferences.theme;
    window.dispatchEvent(new CustomEvent<Theme>('pwcs-theme-change', { detail: defaultPreferences.theme }));
    setDirty(false);
    setSavedAt(null);
    showToast('Resident settings reset to defaults.', 'info');
  };

  const closePassword = () => {
    setPasswordOpen(false);
    setPasswordForm(emptyPasswordForm);
  };

  const changePassword = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!passwordForm.current || !passwordForm.next || !passwordForm.confirm) {
      showToast('Complete all password fields.', 'danger');
      return;
    }
    if (passwordForm.next.length < 8) {
      showToast('New password must be at least 8 characters.', 'danger');
      return;
    }
    if (passwordForm.next !== passwordForm.confirm) {
      showToast('New passwords do not match.', 'danger');
      return;
    }
    closePassword();
    showToast('Password updated for this session.', 'success');
  };

  return (
    <div className="resident-dashboard-scale space-y-4 pb-6">
      <PageTopPanel
        compact
        kicker="Resident portal"
        title="Settings"
        description="Manage your profile, alerts, and collection preferences."
        actions={
          <>
            <Button size="sm" variant="ghost" onClick={resetDefaults}><RotateCcw size={14} /> Reset</Button>
            <Button size="sm" onClick={saveSettings} disabled={!dirty}><Save size={14} /> Save changes</Button>
          </>
        }
      >
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-emerald-900/75">
          <Badge tone={dirty ? 'warning' : 'success'}>{dirty ? 'Unsaved changes' : 'Up to date'}</Badge>
          <span>{savedAt ? `Last saved at ${savedAt}` : 'Changes are kept for this session.'}</span>
        </div>
      </PageTopPanel>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Card>
          <CardHeader compact title="Account details" description="Information shown on your resident profile." />
          <CardBody className="space-y-3 px-4 py-4">
            <Field label="Full name" htmlFor="resident-settings-name">
              <Input id="resident-settings-name" value={profile.fullName} onChange={(event) => updateProfile('fullName', event.target.value)} />
            </Field>
            <Field label="Email address" htmlFor="resident-settings-email">
              <Input id="resident-settings-email" type="email" value={profile.email} onChange={(event) => updateProfile('email', event.target.value)} />
            </Field>
            <Field label="Phone number" htmlFor="resident-settings-phone" hint="Optional, used for collection alerts.">
              <Input id="resident-settings-phone" value={profile.phone} placeholder="+250 7.." onChange={(event) => updateProfile('phone', event.target.value)} />
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader compact title="Security" description="Keep your resident account protected." />
          <CardBody className="space-y-3 px-4 py-4">
            <div className="flex items-start gap-3 rounded-lg bg-canvas px-3 py-3">
              <ShieldCheck size={20} className="mt-0.5 shrink-0 text-emerald-700" />
              <div>
                <p className="text-xs font-extrabold text-ink">Password</p>
                <p className="mt-1 text-[11px] leading-5 text-ink-muted">Update your password from time to time to keep your account secure.</p>
              </div>
            </div>
            <Button variant="secondary" onClick={() => setPasswordOpen(true)}><LockKeyhole size={14} /> Change password</Button>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            compact
            title="Notification preferences"
            description={`${activeAlerts} of ${notificationOptions.length} alerts enabled`}
            action={<BellRing size={16} className="text-emerald-700" />}
          />
          <CardBody className="divide-y divide-line px-4 py-2">
            {notificationOptions.map((option) => (
              <div key={option.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-ink">{option.label}</p>
                  <p className="mt-0.5 text-[10px] text-ink-muted">{option.detail}</p>
                </div>
                <NotifyToggle checked={notifications[option.id]} onChange={() => toggleNotification(option.id)} label={option.label} />
              </div>
            ))}
          </CardBody>
        </Card>

        <Card>
          <CardHeader compact title="Collection preferences" description="How pickup information is presented to you." />
          <CardBody className="space-y-3 px-4 py-4">
            <Field label="Time zone" htmlFor="resident-settings-timezone">
              <Select id="resident-settings-timezone" value={preferences.timezone} onChange={(event) => updatePreference('timezone', event.target.value)}>
                <option value="CAT">Central Africa Time (CAT)</option>
                <option value="UTC">Coordinated Universal Time (UTC)</option>
              </Select>
            </Field>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Week starts on" htmlFor="resident-settings-week">
                <Select id="resident-settings-week" value={preferences.weekStart} onChange={(event) => updatePreference('weekStart', event.target.value)}>
                  <option value="Monday">Monday</option>
                  <option value="Sunday">Sunday</option>
                </Select>
              </Field>
              <Field label="Date format" htmlFor="resident-settings-date">
                <Select id="resident-settings-date" value={preferences.dateFormat} onChange={(event) => updatePreference('dateFormat', event.target.value)}>
                  <option value="DD MMM YYYY">DD MMM YYYY</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                </Select>
              </Field>
            </div>
            <Field label="Appearance" htmlFor="resident-settings-theme" hint="Applied across the resident portal.">
              <Select
                id="resident-settings-theme"
                value={preferences.theme}
                onChange={(event) => updatePreference('theme', event.target.value as Theme)}
              >
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </Select>
            </Field>
            <div className="flex items-center gap-2 text-[10px] font-semibold text-ink-muted">
              <Globe2 size={13} /> <CalendarDays size={13} /> <UserRound size={13} />
              <span>Preferences stay on this device for your session.</span>
            </div>
          </CardBody>
        </Card>
      </div>

      <Dialog
        open={passwordOpen}
        title="Change password"
        description="Update your resident account password."
        onClose={closePassword}
        footer={
          <>
            <Button variant="secondary" onClick={closePassword}>Cancel</Button>
            <Button type="submit" form="resident-password-form">Update password</Button>
          </>
        }
      >
        <form id="resident-password-form" onSubmit={changePassword} className="grid gap-3">
          <Field label="Current password" htmlFor="resident-password-current">
            <Input id="resident-password-current" type="password" value={passwordForm.current} onChange={(event) => setPasswordForm((current) => ({ ...current, current: event.target.value }))} />
          </Field>
          <Field label="New password" htmlFor="resident-password-next" hint="At least 8 characters.">
            <Input id="resident-password-next" type="password" value={passwordForm.next} onChange={(event) => setPasswordForm((current) => ({ ...current, next: event.target.value }))} />
          </Field>
          <Field label="Confirm new password" htmlFor="resident-password-confirm">
            <Input id="resident-password-confirm" type="password" value={passwordForm.confirm} onChange={(event) => setPasswordForm((current) => ({ ...current, confirm: event.target.value }))} />
          </Field>
          <p className="flex items-center gap-2 text-[10px] font-semibold text-emerald-800"><Check size={12} /> Password changes apply to this session.</p>
        </form>
      </Dialog>
    </div>
  );
}
