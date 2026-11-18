import { ArrowRight, Leaf, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Reveal } from './Reveal';

export function HeroSection() {
  return (
    <section id="home" className="home-hero scroll-target" aria-labelledby="home-hero-title">
      <div className="home-hero-media">
        <img
          src="/hero-bg.png"
          alt=""
          width={1672}
          height={941}
          fetchPriority="high"
          aria-hidden="true"
        />
      </div>
      <div className="home-hero-shade" aria-hidden="true" />

      <div className="page-container home-hero-inner">
        <div className="home-hero-copy">
          <Reveal delay={0.04}>
            <span className="hero-kicker">
              <Leaf size={15} strokeWidth={2.4} />
              Clean City. Healthy Community.
            </span>
          </Reveal>

          <Reveal delay={0.12}>
            <h1 id="home-hero-title" className="home-hero-title">
              Public Waste Collection <span>Scheduler</span>
            </h1>
          </Reveal>

          <Reveal delay={0.2}>
            <p className="home-hero-description">
              Smart scheduling for a cleaner, greener and healthier community.
            </p>
          </Reveal>

          <Reveal delay={0.28}>
            <div className="home-hero-actions">
              <a href="#zones" className="hero-cta hero-cta-primary">
                <Search size={16} strokeWidth={2.4} />
                Find my zone
              </a>
              <Link to="/schedule" className="hero-cta hero-cta-secondary">
                View schedules
                <ArrowRight size={16} strokeWidth={2.2} />
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
