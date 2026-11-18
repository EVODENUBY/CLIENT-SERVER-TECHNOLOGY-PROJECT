import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CircleHelp, Mail, Plus } from 'lucide-react';
import { useState } from 'react';
import { faqItems } from '../../data/landingPageData';
import { Reveal } from './Reveal';
import { SectionHeading } from './SectionHeading';

export function FAQSection() {
  const [openId, setOpenId] = useState<string | null>(faqItems[0]?.id ?? null);
  const reduceMotion = useReducedMotion();

  return (
    <section id="faq" className="section-block faq-section scroll-target" aria-labelledby="faq-title">
      <div className="page-container faq-layout">
        <SectionHeading
          align="left"
          eyebrow="Frequently asked questions"
          title="Answers When You Need Them."
          description="A quick guide to finding your zone, reading your schedule and staying prepared."
        />
        <span id="faq-title" className="sr-only">Frequently asked questions</span>

        <Reveal className="faq-support-card">
          <span className="faq-support-icon"><CircleHelp size={22} strokeWidth={2.2} /></span>
          <h3>Need more help?</h3>
          <p>For account or collection questions, contact your local administration. Public schedules remain available to everyone.</p>
          <a href="#schedule" className="inline-link">Check a schedule <Mail size={15} /></a>
        </Reveal>
      </div>

      <div className="page-container faq-list">
        {faqItems.map((item, index) => {
          const isOpen = openId === item.id;
          return (
            <Reveal key={item.id} delay={index * 0.04}>
              <div className={`faq-item ${isOpen ? 'faq-item-open' : ''}`}>
                <h3>
                  <button
                    type="button"
                    id={`faq-question-${item.id}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-answer-${item.id}`}
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                    className="faq-question"
                  >
                    <span>{item.question}</span>
                    <span className="faq-toggle" aria-hidden="true"><Plus size={18} strokeWidth={2.4} /></span>
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {isOpen ? (
                    <motion.div
                      key="answer"
                      id={`faq-answer-${item.id}`}
                      role="region"
                      aria-labelledby={`faq-question-${item.id}`}
                      initial={reduceMotion ? false : { height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      transition={{ duration: reduceMotion ? 0 : 0.28, ease: 'easeInOut' }}
                      className="faq-answer-wrap"
                    >
                      <p>{item.answer}</p>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}
