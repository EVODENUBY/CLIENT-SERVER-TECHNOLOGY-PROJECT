import { CalendarDays, Leaf, MapPin, Truck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePublicOverview } from '../../hooks/usePublicOverview';
import { errorMessage } from '../../lib/api';
import { formatCount, formatDate, formatTimeWindow, formatTruckIdentity } from '../../lib/format';
import { Reveal } from './Reveal';

export function StatisticsSection() {
  const overview = usePublicOverview();
  const stats = overview.data?.stats;

  const tiles = [
    { id: 'zones', icon: MapPin, value: formatCount(stats?.activeZones ?? 0), label: 'Active zones', detail: 'Published service areas', tone: 'green' },
    { id: 'trucks', icon: Truck, value: formatCount(stats?.activeTrucks ?? 0), label: 'Available trucks', detail: 'Ready for collection', tone: 'teal' },
    { id: 'pickups', icon: CalendarDays, value: formatCount(stats?.scheduledPickups ?? 0), label: 'Scheduled pickups', detail: 'Recorded in the system', tone: 'blue' },
    { id: 'residents', icon: Users, value: formatCount(stats?.registeredResidents ?? 0), label: 'Registered residents', detail: 'Connected households', tone: 'amber' }
  ];

  const nextPickup = overview.data?.nextPickup ?? null;
  const nextPickupDate = nextPickup
    ? `${formatDate(nextPickup.nextPickupDate)} · ${formatTimeWindow(nextPickup.startTime, nextPickup.endTime)}`
    : 'No pickup published yet';

  return (
    <section className="stats-section" aria-label="PWCS service overview">
      <div className="page-container">
        <Reveal>
          <div className="stats-shell">
            <div className="stats-grid">
              {tiles.map(({ id, icon: Icon, value, label, detail, tone }) => (
                <article key={id} className={`stat-tile stat-tile-${tone}`}>
                  <span className="stat-tile-icon"><Icon size={20} strokeWidth={2.2} /></span>
                  <div className="stat-tile-copy">
                    <strong>{value}</strong>
                    <span>{label}</span>
                    <small>{detail}</small>
                  </div>
                </article>
              ))}

              <article className="next-pickup-card">
                <div className="next-pickup-head">
                  <span className="next-pickup-icon"><CalendarDays size={18} strokeWidth={2.3} /></span>
                  <span>Next published collection</span>
                </div>
                <strong className="next-pickup-date">{nextPickupDate}</strong>
                <div className="next-pickup-meta">
                  <span><MapPin size={14} strokeWidth={2.3} /> {nextPickup?.zoneName ?? 'No zone published'}</span>
                  <Link to="/schedule" className="next-truck-button">
                    <Truck size={14} strokeWidth={2.3} /> {nextPickup ? formatTruckIdentity(nextPickup.truckName, nextPickup.truckRegistrationNumber) : 'View zones'}
                  </Link>
                </div>
                <Leaf className="next-pickup-leaf" size={62} strokeWidth={1.4} aria-hidden="true" />
              </article>
            </div>
            <p className="stats-note">
              {overview.isError
                ? `Live service data is unavailable: ${errorMessage(overview.error)}`
                : 'Live service data from PWCS.'}
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
