import { motion, useReducedMotion } from 'framer-motion';
import { impactMetrics } from '../../data/landingPageData';
import { SectionHeading } from './SectionHeading';

export function ImpactSection() {
  const reduceMotion = useReducedMotion();

  return (
    <section id="impact" className="section-block impact-section scroll-target" aria-labelledby="impact-title">
      <div className="page-container">
        <SectionHeading
          eyebrow="Our impact"
          title="Small Actions, Lasting Environmental Value."
          description="These are the practical benefits PWCS is designed to support — not measured impact figures."
        />
        <span id="impact-title" className="sr-only">Environmental impact</span>

        <div className="impact-grid">
          {impactMetrics.map(({ id, icon: Icon, title, description, tone }, index) => (
            <motion.article
              key={id}
              className={`impact-card impact-${tone}`}
              initial={reduceMotion ? false : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: reduceMotion ? 0 : 0.45, delay: reduceMotion ? 0 : index * 0.08 }}
              whileHover={reduceMotion ? undefined : { y: -5 }}
            >
              <span className="impact-icon"><Icon size={24} strokeWidth={2.1} /></span>
              <h3>{title}</h3>
              <p>{description}</p>
              <span className="impact-accent" aria-hidden="true" />
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
