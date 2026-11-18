import { Leaf, Recycle, Users } from 'lucide-react';
import scene from '../../assets/illustrations/residential-community.svg';
import { Reveal } from './Reveal';

export function CommunitySection() {
  return (
    <section id="community" className="section-block community-section scroll-target" aria-labelledby="community-title">
      <div className="page-container">
        <Reveal>
          <div className="community-banner">
            <img
              src={scene}
              alt="Clean residential streets, green public spaces and a PWCS collection truck serving the neighbourhood"
              loading="lazy"
              decoding="async"
              width={960}
              height={330}
            />
            <div className="community-banner-shade" aria-hidden="true" />
            <div className="community-banner-content">
              <span className="eyebrow-pill eyebrow-pill-light"><span className="eyebrow-dot" />Our community</span>
              <h2 id="community-title">Working Together for a Cleaner Tomorrow.</h2>
              <p>
                Reliable waste collection begins with informed residents, organized schedules and
                communities that work together.
              </p>
              <div className="community-chips">
                <span><Users size={15} /> Informed residents</span>
                <span><Recycle size={15} /> Shared responsibility</span>
                <span><Leaf size={15} /> Greener public spaces</span>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
