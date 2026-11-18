import { ArrowRight, Search, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Reveal } from './Reveal';

export function FinalCTASection() {
  return (
    <section id="cta" className="section-block final-cta-section" aria-labelledby="cta-title">
      <div className="page-container">
        <Reveal>
          <div className="final-cta-card">
            <div className="final-cta-pattern" aria-hidden="true" />
            <div className="final-cta-content">
              <span className="eyebrow-pill eyebrow-pill-light"><span className="eyebrow-dot" />Get started</span>
              <h2 id="cta-title">Let&apos;s Build a Cleaner Community Together.</h2>
              <p>
                Stay informed, prepare for collection and become part of a cleaner and healthier environment.
              </p>
              <div className="final-cta-actions">
                <a href="#schedule" className="pill-button pill-button-light">
                  <Search size={17} strokeWidth={2.3} />
                  Find My Schedule
                </a>
                <Link to="/register" className="pill-button pill-button-outline-light">
                  <UserPlus size={17} strokeWidth={2.3} />
                  Create Resident Account
                  <ArrowRight size={16} strokeWidth={2.2} className="button-arrow" />
                </Link>
              </div>
            </div>
            <div className="final-cta-art" aria-hidden="true">
              <div className="cta-leaf cta-leaf-a" />
              <div className="cta-leaf cta-leaf-b" />
              <div className="cta-leaf cta-leaf-c" />
              <div className="cta-orbit" />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
