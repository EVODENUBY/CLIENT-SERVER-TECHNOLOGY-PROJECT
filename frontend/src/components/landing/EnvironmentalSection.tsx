import { ArrowRight } from 'lucide-react';
import scene from '../../assets/illustrations/community-collection.svg';
import { environmentalBenefits } from '../../data/landingPageData';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

export function EnvironmentalSection() {
  return (
    <section id="about" className="section-block environmental-section scroll-target" aria-labelledby="environment-title">
      <div className="page-container environmental-grid">
        <Reveal className="environmental-art">
          <div className="environmental-art-frame">
            <img
              src={scene}
              alt="Sanitation workers collecting household waste beside a PWCS truck and recycling containers"
              loading="lazy"
              decoding="async"
              width={960}
              height={330}
            />
          </div>
          <div className="environmental-art-note">
            <span className="note-dot" />
            Collection teams working with the community
          </div>
        </Reveal>

        <div className="environmental-copy">
          <SectionHeading
            align="left"
            eyebrow="Environmental responsibility"
            title="Cleaner Communities Start With Everyone."
            description="Organized collection works best when residents, local teams and public services move together."
          />
          <span id="environment-title" className="sr-only">Environmental responsibility</span>

          <div className="benefit-list">
            {environmentalBenefits.map(({ id, icon: Icon, title, description }, index) => (
              <Reveal key={id} delay={0.08 + index * 0.08}>
                <div className="benefit-item">
                  <span className="benefit-icon"><Icon size={21} strokeWidth={2.2} /></span>
                  <div>
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.32}>
            <a href="#community" className="inline-link">
              See how the community takes part <ArrowRight size={16} />
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
