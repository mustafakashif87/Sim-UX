import { SiteNav } from "@/components/SiteNav";
import { BinaryTrail } from "@/components/BinaryTrail";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/landing/Hero";
import { GroundedInStandards } from "@/components/landing/GroundedInStandards";
import { PersonaExplorer } from "@/components/landing/PersonaExplorer";
import { Comparison } from "@/components/landing/Comparison";
import { PipelineStages } from "@/components/landing/PipelineStages";
import { ConcernCloud } from "@/components/landing/ConcernCloud";
import { CapabilityGrid } from "@/components/landing/CapabilityGrid";
import { FinalCta } from "@/components/landing/FinalCta";
import { CheckFlow } from "@/components/landing/CheckFlow";

// Section order: hero -> how a check works -> standards strip -> the
// persona explorer -> why not a chat model -> the seven-stage walkthrough
// -> concerns -> what every check gives you -> closing CTA. Every claim is
// built; the measured numbers live on /results and in the presentation.
export default function Landing() {
  return (
    <div className="isolate">
      <BinaryTrail />
      <SiteNav variant="landing" />
      <main>
        <Hero />
        <CheckFlow />
        <GroundedInStandards />
        <PersonaExplorer />
        <Comparison />
        <PipelineStages />
        <ConcernCloud />
        <CapabilityGrid />
        <FinalCta />
      </main>
      <Footer />
    </div>
  );
}
