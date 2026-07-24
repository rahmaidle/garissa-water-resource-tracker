import LandingNavbar from '@/components/landing/LandingNavbar';
import HeroSection from '@/components/landing/HeroSection';
import StatsSection from '@/components/landing/StatsSection';
import FeaturesSection from '@/components/landing/FeaturesSection';
import WhyChooseSection from '@/components/landing/WhyChooseSection';
import CoverageSection from '@/components/landing/CoverageSection';
import TestimonialsSection from '@/components/landing/TestimonialsSection';
import ImpactSection from '@/components/landing/ImpactSection';
import CTASection from '@/components/landing/CTASection';
import LandingFooter from '@/components/landing/LandingFooter';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-sand">
      <LandingNavbar />
      <HeroSection />
      <StatsSection />
      <FeaturesSection />
      <WhyChooseSection />
      <CoverageSection />
      <TestimonialsSection />
      <ImpactSection />
      <CTASection />
      <LandingFooter />
    </div>
  );
}
