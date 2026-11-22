import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CalendarDays, ChevronDown, Clock3, Info, MapPin, Search, Truck, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePublicOverview } from '../../hooks/usePublicOverview';
import { errorMessage } from '../../lib/api';
import { formatDate, formatTimeWindow, formatTruckIdentity } from '../../lib/format';
import type { PublicZoneSummary } from '../../types/api';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

function statusLabel(zone: PublicZoneSummary) {
  const status = zone.nextPickup?.status;
  if (!status) return 'Unscheduled';
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function weekdayLabel(zone: PublicZoneSummary) {
  const weekday = zone.nextPickup?.weekday;
  return weekday ? weekday.charAt(0) + weekday.slice(1).toLowerCase() : 'Not published';
}

export function SchedulePreviewSection() {
  const [search, setSearch] = useState('');
  const [zoneId, setZoneId] = useState('all');
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState({ search: '', zoneId: 'all' });
  const firstRender = useRef(true);
  const reduceMotion = useReducedMotion();
  const overview = usePublicOverview();
  const zones = overview.data?.zones ?? [];

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setLoading(true);
    const timer = window.setTimeout(() => {
      setQuery({ search, zoneId });
      setLoading(false);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [search, zoneId]);

  const results = useMemo(() => {
    const term = query.search.trim().toLowerCase();
    return zones.filter((item) => {
      const matchesZone = query.zoneId === 'all' || item.id === query.zoneId;
      const pickup = item.nextPickup;
      const haystack = [
        item.name,
        item.addressLabel ?? '',
        item.description ?? '',
        pickup?.weekday ?? '',
        pickup?.truckName ?? '',
        pickup?.truckRegistrationNumber ?? ''
      ]
        .join(' ')
        .toLowerCase();
      return matchesZone && (!term || haystack.includes(term));
    });
  }, [query, zones]);

  const clearFilters = () => {
    setSearch('');
    setZoneId('all');
  };

  return (
    <section id="schedule" className="section-block schedule-section scroll-target" aria-labelledby="schedule-title">
      <div className="page-container">
        <SectionHeading
          eyebrow="Collection schedule"
          title="Know When Your Waste Gets Collected."
          description="Search a zone to preview its published collection day, time and assigned truck."
        />
        <span id="schedule-title" className="sr-only">Collection schedule preview</span>

        <Reveal delay={0.1}>
          <div className="schedule-panel">
            <div className="schedule-toolbar">
              <label className="schedule-search">
                <Search size={18} strokeWidth={2.2} aria-hidden="true" />
                <span className="sr-only">Search by zone, area or day</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search a zone, area or collection day..."
                />
                {search ? (
                  <button type="button" className="search-clear" onClick={() => setSearch('')} aria-label="Clear search">
                    <X size={15} />
                  </button>
                ) : null}
              </label>

              <label className="schedule-select">
                <MapPin size={17} strokeWidth={2.2} aria-hidden="true" />
                <span className="sr-only">Select a zone</span>
                <select value={zoneId} onChange={(event) => setZoneId(event.target.value)}>
                  <option value="all">All zones</option>
                  {zones.map((item) => (
                    <option key={item.id} value={item.id}>{item.name}</option>
                  ))}
                </select>
                <ChevronDown size={16} aria-hidden="true" className="select-chevron" />
              </label>
            </div>

            <div className="schedule-meta">
              <span className="sample-pill"><Info size={13} /> Live service data</span>
              <span>{results.length} {results.length === 1 ? 'zone' : 'zones'} found</span>
            </div>

            <div className="schedule-results" aria-live="polite" aria-busy={loading || overview.isPending}>
              <AnimatePresence mode="wait">
                {loading || overview.isPending ? (
                  <motion.div key="loading" className="schedule-state" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <span className="schedule-spinner" aria-hidden="true" />
                    <p>Loading published collection information...</p>
                  </motion.div>
                ) : overview.isError ? (
                  <motion.div key="error" className="schedule-state" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <span className="empty-icon"><Info size={24} /></span>
                    <h3>Schedule unavailable</h3>
                    <p>{errorMessage(overview.error)}</p>
                  </motion.div>
                ) : results.length === 0 ? (
                  <motion.div key="empty" className="schedule-state" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    <span className="empty-icon"><Search size={24} /></span>
                    <h3>No matching zones</h3>
                    <p>Try a different zone name, area or collection day.</p>
                    <button type="button" onClick={clearFilters} className="text-action">Clear filters</button>
                  </motion.div>
                ) : (
                  <motion.div key="results" className="schedule-cards" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    {results.map((item, index) => (
                      <motion.article
                        key={item.id}
                        className="schedule-card"
                        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: reduceMotion ? 0 : 0.35, delay: reduceMotion ? 0 : index * 0.06 }}
                        whileHover={reduceMotion ? undefined : { y: -4 }}
                      >
                        <div className="schedule-card-head">
                          <span className="schedule-zone-icon"><MapPin size={17} strokeWidth={2.3} /></span>
                          <div>
                            <h3>{item.name}</h3>
                            <p>{item.addressLabel ?? item.description ?? 'Published service zone'}</p>
                          </div>
                          <span className="status-pill status-scheduled">
                            <span />{statusLabel(item)}
                          </span>
                        </div>
                        <div className="schedule-details">
                          <div><span><CalendarDays size={15} /> Collection day</span><strong>{weekdayLabel(item)}</strong></div>
                          <div><span><Clock3 size={15} /> Collection window</span><strong>{formatTimeWindow(item.nextPickup?.startTime, item.nextPickup?.endTime)}</strong></div>
                          <div>
                            <span><Truck size={15} /> Assigned truck</span>
                            <strong>{formatTruckIdentity(item.nextPickup?.truckName, item.nextPickup?.truckRegistrationNumber)}</strong>
                          </div>
                          <div>
                            <span><CalendarDays size={15} /> Next pickup</span>
                            <strong>{item.nextPickup ? formatDate(item.nextPickup.nextPickupDate) : 'Not published'}</strong>
                          </div>
                        </div>
                        <Link to="/schedule" className="schedule-card-link">
                          View full schedule <span aria-hidden="true">→</span>
                        </Link>
                      </motion.article>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </Reveal>

        <Reveal delay={0.16} className="schedule-footer-action">
          <Link to="/schedule" className="pill-button pill-button-primary">
            View All Schedules
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
