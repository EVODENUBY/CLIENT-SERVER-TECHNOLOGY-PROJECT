import { AboutPwcsSection } from '../../components/landing/AboutPwcsSection';
import { HeroSection } from '../../components/landing/HeroSection';
import { StatisticsSection } from '../../components/landing/StatisticsSection';

export function PublicHomePage() {
  return (
    <div className="landing-page public-home">
      <HeroSection />
      <div className="home-below-hero">
        <StatisticsSection />
        <AboutPwcsSection />
      </div>
    </div>
  );
}
