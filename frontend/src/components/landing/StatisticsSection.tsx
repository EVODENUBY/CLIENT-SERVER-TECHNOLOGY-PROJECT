import { CalendarDays, Leaf, MapPin, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { homeStats, nextCollection } from '../../data/homePageData';
import { Reveal } from './Reveal';

export function StatisticsSection() {
  return (
    <section className="stats-section" aria-label="PWCS service overview">
      <div className="page-container">
        <Reveal>
          <div className="stats-shell">
            <div className="stats-grid">
              {homeStats.map(({ id, icon: Icon, value, label, detail, tone }) => (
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
                  <span>{nextCollection.label}</span>
                </div>
                <strong className="next-pickup-date">{nextCollection.date}</strong>
                <div className="next-pickup-meta">
                  <span><MapPin size={14} strokeWidth={2.3} /> {nextCollection.zone}</span>
                  <Link to="/schedule" className="next-truck-button">
                    <Truck size={14} strokeWidth={2.3} /> {nextCollection.truck}
                  </Link>
                </div>
                <Leaf className="next-pickup-leaf" size={62} strokeWidth={1.4} aria-hidden="true" />
              </article>
            </div>
            <p className="stats-note">Illustrative service overview for demonstration.</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
