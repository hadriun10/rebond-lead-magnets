import type { ReactNode } from "react";
import { PageBanner, PageContainer } from "@/components/PageHeader";

export function OceanAppFrame({ title, subtitle, children }: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return <PageContainer maxWidth="max-w-[1200px]">
    <div className="-mx-3 mb-4 -mt-8 overflow-hidden bg-[#0A3400] px-3 pb-8 pt-8 sm:-mx-4 sm:px-4 md:mx-0 md:mb-6 md:mt-0 md:overflow-visible md:bg-transparent md:px-0 md:pb-0 md:pt-0">
      <PageBanner title={title} subtitle={subtitle} />
    </div>
    <div data-testid="ocean-app-page" className="ocean-app-content">{children}</div>
    <style>{`
      [data-testid="ocean-app-page"] .olr-report{min-height:0}
      [data-testid="ocean-app-page"] .olr-top{margin-top:0;padding-top:48px}
    `}</style>
  </PageContainer>;
}
