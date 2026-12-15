import { Lock } from "lucide-react";
import type { ReactNode } from "react";

export function OceanReportLocked({
  label,
  children,
  onUnlock,
  first = false,
  list = false,
  partial = false,
  id,
  locale = "fr",
  enabled = true,
}: {
  label: string;
  children: ReactNode;
  onUnlock?: () => void;
  first?: boolean;
  list?: boolean;
  partial?: boolean;
  id?: string;
  locale?: "fr" | "en";
  enabled?: boolean;
}) {
  if (!enabled) return <>{children}</>;
  const Outer = list ? "li" : "div";
  const Inner = list ? "ul" : "div";

  return (
    <Outer className="olr-locked">
      <Inner
        className={partial ? "olr-locked-partial" : "olr-locked-content"}
        aria-hidden="true"
        ref={(element: HTMLElement | null) => element?.setAttribute("inert", "")}
      >
        {children}
      </Inner>
      <div className="olr-lock-stack">
        <div
          id={first ? id : undefined}
          data-testid={first ? "ocean-unlock" : undefined}
          tabIndex={first ? -1 : undefined}
          className="olr-lock-pill"
          role="group"
          aria-label={label}
        >
          <Lock size={15} aria-hidden="true" />
          <span>{label}</span>
          <button
            type="button"
            onClick={onUnlock}
            disabled={!onUnlock}
            data-testid="lead-unlock-linkedin"
          >
            {locale === "fr" ? "Débloquer gratuitement" : "Unlock for free"}
          </button>
        </div>
      </div>
    </Outer>
  );
}
