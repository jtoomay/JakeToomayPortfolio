import { Analytics } from "@/components/analytics";
import { MobileCtaBar } from "@/components/marketing/mobile-cta-bar";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SiteNav } from "@/components/marketing/site-nav";
import { MotionProvider } from "@/components/ui/motion-provider";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <MotionProvider>
      <div className="flex flex-1 flex-col">
        <SiteNav />
        <main id="content" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </div>
      <MobileCtaBar />
      <Analytics />
    </MotionProvider>
  );
}
