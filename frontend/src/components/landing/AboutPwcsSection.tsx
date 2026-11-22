import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  Building2,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  Leaf,
  MapPin,
  Search,
  Truck
} from 'lucide-react';
import { usePublicOverview } from '../../hooks/usePublicOverview';
import { errorMessage } from '../../lib/api';
import { formatDate, formatTimeWindow, formatTruckIdentity } from '../../lib/format';
import type { PublicZoneSummary } from '../../types/api';
import { Reveal } from './Reveal';

type ZoneResult =
  | { status: 'idle' }
  | { status: 'found'; zone: PublicZoneSummary }
  | { status: 'missing' };

function pickupLabel(zone: PublicZoneSummary) {
  const pickup = zone.nextPickup;
  if (!pickup) return zone.addressLabel ?? 'No published pickup yet';
  const truck = formatTruckIdentity(pickup.truckName, pickup.truckRegistrationNumber);
  return `${formatDate(pickup.nextPickupDate)} · ${formatTimeWindow(pickup.startTime, pickup.endTime)} · ${truck}`;
}

export function AboutPwcsSection() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<ZoneResult>({ status: 'idle' });
  const overview = usePublicOverview();
  const zones = overview.data?.zones ?? [];

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const needle = query.trim().toLowerCase();

    if (!needle) {
      setResult({ status: 'idle' });
      return;
    }

    const match = zones.find((zone) => {
      const pickup = zone.nextPickup;
      const haystack = [
        zone.name,
        zone.addressLabel ?? '',
        zone.description ?? '',
        pickup?.zoneName ?? '',
        pickup?.truckName ?? '',
        pickup?.truckRegistrationNumber ?? '',
        pickup?.weekday ?? ''
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(needle);
    });

    setResult(match ? { status: 'found', zone: match } : { status: 'missing' });
  };

  const hint = overview.isError
    ? `Zone lookup is unavailable: ${errorMessage(overview.error)}`
    : zones.length
      ? `Try ${zones.slice(0, 3).map((zone) => zone.name).join(', ')}.`
      : 'Published zones will appear here once an administrator adds them.';

  return (
    <section id="about" className="about-pwcs scroll-target" aria-labelledby="about-pwcs-title">
      <div className="page-container">
        <Reveal>
          <div className="about-pwcs-head">
            <div>
              <span className="about-kicker"><Leaf size={15} strokeWidth={2.4} /> About PWCS</span>
              <h2 id="about-pwcs-title">A smarter way to manage waste collection</h2>
            </div>
            <div className="about-pwcs-intro">
              <p>
                PWCS brings collection schedules, service zones and community updates into one
                clear public service. Residents can quickly find the information that applies to
                their neighbourhood.
              </p>
              <p>
                From zone lookup to planned pickups, the platform is designed to make everyday
                waste collection simpler, more predictable and easier to act on.
              </p>
              <a href="#contact" className="about-learn-more">
                Learn more <ArrowRight size={16} strokeWidth={2.3} />
              </a>
            </div>
          </div>
        </Reveal>

        <div className="about-pwcs-board">
          <div id="zones" className="about-pwcs-grid scroll-target">
            <Reveal className="about-card about-zone-card" delay={0.04}>
            <span className="about-card-icon"><MapPin size={22} strokeWidth={2.3} /></span>
            <h3>Check your zone</h3>
            <p>Enter your zone or estate to see the next planned collection.</p>

            <form className="zone-checker" onSubmit={handleSubmit} role="search" aria-label="Check your zone">
              <Search className="zone-checker-icon" size={19} strokeWidth={2.2} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Zone or estate"
                aria-label="Enter your zone or estate"
              />
              <button type="submit" aria-label="Check zone">
                Check zone <ArrowRight size={15} strokeWidth={2.4} />
              </button>
            </form>

            <div className="zone-checker-result" aria-live="polite">
              {result.status === 'idle' ? (
                <p className="zone-checker-hint">
                  <MapPin size={15} strokeWidth={2.2} />
                  {hint}
                </p>
              ) : null}

              {result.status === 'found' ? (
                <div className="zone-result zone-result-found">
                  <CheckCircle2 size={18} strokeWidth={2.3} />
                  <div>
                    <strong>{result.zone.name}</strong>
                    <span>{pickupLabel(result.zone)}</span>
                  </div>
                </div>
              ) : null}

              {result.status === 'missing' ? (
                <p className="zone-result zone-result-missing">
                  No matching zone found. Check the zone name or try a nearby street.
                </p>
              ) : null}
            </div>
          </Reveal>

          <Reveal className="about-card" delay={0.1}>
            <span className="about-card-icon"><CalendarCheck2 size={22} strokeWidth={2.3} /></span>
            <h3>Clear, reliable schedules</h3>
            <p>Everything residents need to plan ahead, in one place.</p>

            <ul className="about-feature-list">
              <li>
                <CalendarDays size={17} strokeWidth={2.2} />
                <span>
                  <strong>Collection days</strong>
                  <small>See when your next pickup is due.</small>
                </span>
              </li>
              <li>
                <Truck size={17} strokeWidth={2.2} />
                <span>
                  <strong>Assigned trucks</strong>
                  <small>Know which vehicle serves your area.</small>
                </span>
              </li>
              <li>
                <BellRing size={17} strokeWidth={2.2} />
                <span>
                  <strong>Service updates</strong>
                  <small>Stay informed when plans change.</small>
                </span>
              </li>
            </ul>
          </Reveal>

          <Reveal className="about-card" delay={0.16}>
            <span className="about-card-icon"><Building2 size={22} strokeWidth={2.3} /></span>
            <h3>Service areas</h3>
            <p>PWCS supports households across all active service zones.</p>

            <ul className="about-zone-list">
              {zones.length ? (
                zones.map((zone) => <li key={zone.id}>{zone.name}</li>)
              ) : (
                <li>No active zones published yet</li>
              )}
            </ul>

            <Link to="/schedule" className="about-card-link">
              Browse zone directory <ArrowRight size={15} strokeWidth={2.3} />
            </Link>
          </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
