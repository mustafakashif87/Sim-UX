import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * M6b: the flat `bg-stock-3` fill from M6 is replaced with a soft
 * persona-tint gradient (no real photography exists to use the way
 * Wispr's closing section does).
 *
 * Scroll-triggered reveal (scale-up card arrival, staggered heading/
 * copy/button fade-in) removed by request — the card now renders in
 * its final state immediately.
 */
export function FinalCta() {
  return (
    <section className="py-20 md:py-28">
      <div className="container">
        {/* Fixed navy text (not theme-adaptive --ink) — this card's
            persona-tint gradient is always a light pastel, so its text
            must stay dark regardless of which way the page theme flips. */}
        <div className="card-glass-lg bg-gradient-to-br from-persona-accessibility to-persona-motor px-6 py-14 text-center text-navy md:px-10 md:py-20">
          <h2 className="text-d2 font-hero text-navy">Check your page.</h2>
          <p className="mx-auto mt-4 max-w-[50ch] text-[0.9375rem] leading-relaxed opacity-80">
            Paste your HTML, upload a file or give a web address. Choose who checks it, watch them
            work, and take the report away as PDF, Word or Markdown.
          </p>
          <div className="mt-8">
            <Button asChild size="lg" variant="accent" className="group">
              <Link to="/new-run">
                Check a page
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
