import { SiteNav } from "@/components/SiteNav";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/landing/Hero";
import { GroundedInStandards } from "@/components/landing/GroundedInStandards";
import { PersonaRoster } from "@/components/landing/PersonaRoster";
import { PersonaShowcase } from "@/components/landing/PersonaShowcase";
import { Comparison } from "@/components/landing/Comparison";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Evidence } from "@/components/landing/Evidence";
import { ConcernCloud } from "@/components/landing/ConcernCloud";
import { CapabilityGrid } from "@/components/landing/CapabilityGrid";
import { FinalCta } from "@/components/landing/FinalCta";
import { CheckFlow } from "@/components/landing/CheckFlow";

// Section order: hero -> how a check works -> standards strip -> personas
// -> all fourteen -> comparison -> evidence -> the loop -> concerns -> what
// every check gives you -> closing CTA. Every claim is built and measured;
// numbers come from evaluation/ (see Evidence.tsx).
export default function Landing() {
  return (
    <>
      <SiteNav variant="landing" />
      <main>
        <Hero />
        <CheckFlow />
        <GroundedInStandards />
        <PersonaShowcase />
        <PersonaRoster />
        <Comparison />
        <Evidence />
        <HowItWorks />
        <ConcernCloud />
        <CapabilityGrid />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
