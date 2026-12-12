import React from 'react';
import { HeroSection } from '@/components/sections/HeroSection';
import { SolutionsShowcase } from '@/components/sections/SolutionsShowcase';
import { MetricsStrip } from '@/components/sections/MetricsStrip';
import { IndustryShowcase } from '@/components/sections/IndustryShowcase';
import { FlagshipModulesBento } from '@/components/sections/FlagshipModulesBento';
import { ProcessSection } from '@/components/sections/ProcessSection';
import { AboutSection } from '@/components/sections/AboutSection';
import { BlogSection } from '@/components/sections/BlogSection';
import { PricingSection } from '@/components/sections/PricingSection';
import { ContactAndLocationSection } from '@/components/sections/ContactAndLocationSection';

export default function LandingHomePage() {
  return (
    <>
      <HeroSection />
      <SolutionsShowcase />
      <MetricsStrip />
      <IndustryShowcase />
      <FlagshipModulesBento />
      <ProcessSection />
      <AboutSection compact />
      <BlogSection previewOnly />
      <PricingSection />
      <ContactAndLocationSection />
    </>
  );
}
