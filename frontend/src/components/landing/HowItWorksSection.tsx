import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { howItWorksSteps } from '../../data/landingPageData';
import { StepArtwork } from '../illustrations/LandingIllustrations';
import { SectionHeading } from './SectionHeading';

export function HowItWorksSection() {
  const reduceMotion = useReducedMotion();

  return (
    <section id="how-it-works" className="section-block how-it-works-section scroll-target" aria-labelledby="how-title">
      <div className="page-container">
        <SectionHeading
          eyebrow="How it works"
          title="Simple, Organized Waste Collection."
          description="Access your collection information in a few simple steps."
        />
        <span id="how-title" className="sr-only">How PWCS works</span>

        <div className="steps-grid">
          {howItWorksSteps.map((step, index) => (
            <motion.article
              key={step.id}
              className={`step-card step-card-${step.tone}`}
              initial={reduceMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: reduceMotion ? 0 : 0.5, delay: reduceMotion ? 0 : index * 0.09 }}
              whileHover={reduceMotion ? undefined : { y: -6 }}
            >
              <div className="step-card-top">
                <span className="step-number">{step.number}</span>
                <span className="step-icon"><step.icon size={19} strokeWidth={2.2} /></span>
              </div>
              <div className="step-art-wrap">
                <StepArtwork variant={step.illustration} className="step-art" />
              </div>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
              <span className="step-link">
                Learn more <ArrowUpRight size={14} strokeWidth={2.3} />
              </span>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
