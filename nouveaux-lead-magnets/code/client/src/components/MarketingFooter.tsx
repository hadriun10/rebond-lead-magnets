import { useState, memo } from "react";
import { useTranslation } from "react-i18next";
import { useInterfaceText } from "@/lib/use-interface-text";
import { changeAppLanguage } from "@/lib/languagePreference";
import { ChevronDown, Check, Facebook, Instagram, Linkedin } from "lucide-react";
import { LogoWhite } from "@/components/MarketingNavbar";
import { WaitlistButton } from "@/components/WaitlistButton";
import { trackSignupCta } from "@/lib/signupCtaTracking";
import { POPULAR_COMBOS } from "@shared/listingsMeta";

const figtree = (weight: number, size: number, lineHeight: string | number, extra?: object) => ({
  fontFamily: "'Figtree', sans-serif",
  fontWeight: weight,
  fontSize: size,
  lineHeight: typeof lineHeight === "number" ? `${lineHeight}px` : lineHeight,
  ...extra,
});

const Forme1Blanc4 = memo(function Forme1Blanc4() {
  return (
    <svg viewBox="0 0 1100 1100" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: "block" }}>
      <path fill="var(--forme1-fill, white)" d="M176.889 666.038C383.736 636.455 557.115 500.757 668.847 328.783C735.643 227.443 784.979 114.868 822.379 0H533.383C527.017 29.1149 519.668 57.9021 511.289 86.1277C485.685 171.226 450.064 253.796 398.481 325.272C348.443 395.157 282.817 452.826 204.319 489.289C141.128 518.826 69.9787 534.694 0 535.396V668.66C58.6979 676.009 118.332 674.745 176.796 666.038H176.843H176.889Z" />
      <path fill="var(--forme1-fill, white)" d="M915.621 0C883.277 99.5617 842.6 195.332 790.034 285.813C760.264 336.647 726.796 385.187 689.068 430.404C646.753 480.723 598.915 527.298 546.162 566.617C391.974 682.936 192.57 736.391 0 720.102V854.209C72.6468 866.098 146.651 869.187 220.281 864.834C443.791 852.055 658.128 755.723 822.004 603.689C935.702 498.885 1026.6 373.157 1099.95 237.506V0H915.621Z" />
      <g transform="translate(0,413.49)">
        <path fill="var(--forme1-fill, white)" d="M896.196 222.387C837.03 275.609 772.013 324.43 703.813 365.434C532.681 468.694 330.468 521.868 130.221 506.936C86.5958 503.706 42.9234 497.855 0 488.634V629.809C127.132 666.366 261.613 678.021 393.379 667.302C627.515 648.579 851.353 552.809 1040.41 415.66C1060.54 401.055 1080.39 385.983 1099.86 370.443V0C1038.54 79.8085 971.043 154.562 896.102 222.294H896.149L896.196 222.387Z" />
      </g>
    </svg>
  );
});

interface MarketingFooterProps {
  onOpenRegister?: () => void;
  onTrackSignupCta?: (location: string) => void;
  variant?: "default" | "reviews";
}

export default function MarketingFooter({ onOpenRegister, onTrackSignupCta = trackSignupCta, variant = "default" }: MarketingFooterProps) {
  const { i18n } = useTranslation();
  const ui = useInterfaceText();
  const [langOpen, setLangOpen] = useState(false);
  const isReviewsVariant = variant === "reviews";
  const footerText = (text: string) => isReviewsVariant ? text : ui(text);
  const rebondLinks = isReviewsVariant
    ? [
        { label: "Test CV ATS", href: "/analyse-cv" },
        { label: "Optimiser son profil LinkedIn", href: "/analyse-linkedin" },
        { label: "Test d'orientation", href: "/test-riasec" },
        { label: "Offres d'emploi", href: "/emploi" },
        { label: "Blog", href: "/blog" },
      ]
    : [
        { label: "Fonctionnalités", href: "/fonctionnalites" },
        { label: "Analyse CV gratuite", href: "/analyse-cv" },
        { label: "Analyse LinkedIn gratuite", href: "/analyse-linkedin" },
        { label: "Test RIASEC gratuit", href: "/test-riasec" },
        { label: "Test OCEAN gratuit", href: "/test-ocean" },
        { label: "Offres d'emploi", href: "/emploi" },
        { label: "Catégories de métiers", href: "/emploi/metiers" },
        { label: "Blog", href: "/blog" },
        { label: "F.A.Q", href: "/faq" },
        { label: "Contactez-nous", href: "mailto:contact@rebond.pro" },
      ];

  const handleLangChange = (lang: "fr" | "en") => {
    changeAppLanguage(lang, i18n);
    setLangOpen(false);
  };

  return (
      <div style={{ backgroundColor: isReviewsVariant ? "#0A1F08" : "#faf8f5", fontFamily: "'Figtree', sans-serif" }}>
      <style>{`
        .mf-inner a, .mf-inner a span { transition: color .15s ease, text-decoration-color .15s ease; }
        .mf-inner a:hover, .mf-inner a:hover span { color: #c6e2c2 !important; text-decoration: underline; text-underline-offset: 3px; }
        .mf-inner a:focus-visible { outline: 2px solid #c6e2c2; outline-offset: 4px; border-radius: 4px; }
        @media (prefers-reduced-motion: reduce) { .mf-inner a, .mf-inner a span { transition: none; } }
        @media (max-width: 640px) {
          .mf-inner { padding: 40px 20px !important; }
          .mf-columns { flex-direction: column !important; gap: 24px !important; }
          .mf-spacer { display: none !important; }
          .mf-col { width: 100% !important; flex-shrink: 1 !important; }
          .mf-newsletter-row { flex-direction: column !important; gap: 20px !important; align-items: flex-start !important; }
          .mf-newsletter-btn { width: 100% !important; }
          .mf-bottom-bar { flex-direction: column !important; gap: 12px !important; align-items: flex-start !important; }
          .mf-bottom-bar p { width: auto !important; }
        }
      `}</style>
      <footer
        style={{ backgroundColor: isReviewsVariant ? "#0A1F08" : "#0a2306", borderTopLeftRadius: 70, position: "relative", overflow: "hidden" }}
        data-testid="section-footer"
      >
        <div style={{ position: "absolute", right: 0, top: -27, width: 1100, height: 1100, opacity: 0.03, pointerEvents: "none", border: "none", outline: "none" }}>
          <Forme1Blanc4 />
        </div>

        <div className="mf-inner" style={{ maxWidth: 1280, margin: "0 auto", padding: "64px 32px" }}>

          <div className="mf-columns footer-top-row" style={{ display: "flex", flexWrap: "wrap", gap: 42, alignItems: "flex-start", paddingBottom: 32 }}>

            <div className="footer-logo" style={{ flexShrink: 0, paddingTop: 4 }}>
              <LogoWhite height={30} />
            </div>

            <div className="mf-col footer-col" style={{ display: "flex", flexDirection: "column", gap: 16, width: 217, flexShrink: 0 }}>
              <p style={figtree(600, 14, "21px", { color: "#688960", textTransform: "uppercase", margin: 0 })}>
                {footerText("À propos")}
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {[
                  { label: "La bande à Rebond", href: "/bande-a-rebond" },
                  { label: "Presse", href: "/presse" },
                  { label: "Témoignages", href: "/temoignages" },
                  { label: "Plan du site", href: "/plan-du-site" },
                ].map((item) => (
                  <a key={item.label} href={item.href} style={{ textDecoration: "none" }}>
                    <span style={figtree(400, 16, "24px", { color: "white" })}>{footerText(item.label)}</span>
                  </a>
                ))}
              </div>
            </div>

            <div className="mf-col footer-col" style={{ display: "flex", flexDirection: "column", gap: 16, width: 217, flexShrink: 0 }}>
              <p style={figtree(600, 14, "21px", { color: "#688960", textTransform: "uppercase", margin: 0 })}>
                Rebond
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {rebondLinks.map((item) => (
                  <a key={item.label} href={item.href} style={{ textDecoration: "none" }}>
                    <span style={figtree(400, 16, "24px", { color: "white" })}>{footerText(item.label)}</span>
                  </a>
                ))}
              </div>
            </div>

            <div className="mf-col footer-col" style={{ display: "flex", flexDirection: "column", gap: 16, width: 217, flexShrink: 0 }}>
              <p style={figtree(600, 14, "21px", { color: "#688960", textTransform: "uppercase", margin: 0 })}>
                {footerText("Informations légales")}
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {[
                  { label: "Mentions légales", href: "/legal" },
                  { label: "Confidentialité", href: "/confidentialite" },
                  { label: "Rebond dans Claude", href: "/claude" },
                  { label: "CGU", href: "/cgu" },
                  { label: "CGV", href: "/cgv" },
                  { label: "Tarif", href: "/plan" },
                ].map((item) => (
                  <a key={item.label} href={item.href} style={{ textDecoration: "none" }}>
                    <span style={figtree(400, 16, "24px", { color: "white" })}>{footerText(item.label)}</span>
                  </a>
                ))}
              </div>
            </div>

            <div className="mf-col footer-col" style={{ display: "flex", flexDirection: "column", gap: 16, width: 218, flexShrink: 0 }}>
              <p style={figtree(600, 14, "21px", { color: "#688960", textTransform: "uppercase", margin: 0 })}>
                {footerText("Langue")}
              </p>
              <div style={{ position: "relative" }}>
                <div
                  onClick={() => setLangOpen((v) => !v)}
                  data-testid="button-lang-selector-footer"
                  style={{
                    backgroundColor: "#21441b",
                    border: "1px solid #385f31",
                    borderRadius: 6,
                    padding: "9px 8px 9px 13px",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                    cursor: "pointer",
                  }}
                >
                  <span style={{ ...figtree(400, 14, "20px", { color: "white" }), flex: 1 }}>
                    {i18n.language.startsWith("fr") ? "Français" : "English"}
                  </span>
                  <ChevronDown size={16} color="white" style={{ transform: langOpen ? "rotate(180deg)" : "none", transition: "transform 0.15s" }} />
                </div>
                {langOpen && (
                  <>
                    <div onClick={() => setLangOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 10 }} />
                    <div style={{
                      position: "absolute",
                      bottom: "calc(100% + 4px)",
                      left: 0,
                      right: 0,
                      backgroundColor: "#21441b",
                      border: "1px solid #385f31",
                      borderRadius: 6,
                      overflow: "hidden",
                      zIndex: 11,
                    }}>
                      {[
                        { code: "fr", label: "Français" },
                        { code: "en", label: "English" },
                      ].map(({ code, label }) => (
                        <div
                          key={code}
                          onClick={() => handleLangChange(code as "fr" | "en")}
                          data-testid={`button-lang-${code}`}
                          style={{
                            padding: "9px 13px",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            backgroundColor: i18n.language.startsWith(code) ? "#2a5422" : "transparent",
                          }}
                        >
                          <span style={figtree(400, 14, "20px", { color: "white" })}>{label}</span>
                          {i18n.language.startsWith(code) && (
                            <Check size={14} color="white" style={{ marginLeft: "auto" }} />
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div style={{ borderTop: "1px solid #21441b", paddingTop: 32, paddingBottom: 48 }}>
            <div className="mf-newsletter-row" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 32 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <p style={figtree(600, 14, "21px", { color: "#688960", textTransform: "uppercase", margin: 0 })}>
                  {footerText("Accélérez votre recherche d'emploi")}
                </p>
                <div style={figtree(400, 16, "24px", { color: "white" })}>
                  <p style={{ margin: 0 }}>{footerText("Vous démarrez votre recherche ou vous cherchez depuis des mois ?")}</p>
                  <p style={{ margin: 0 }}>{footerText("Avec Rebond, avancez enfin de façon claire, structurée et efficace.")}</p>
                </div>
              </div>
              <WaitlistButton
                href={onOpenRegister ? undefined : "/signup"}
                onClick={() => { onTrackSignupCta("marketing_footer"); onOpenRegister?.(); }}
                data-testid="button-newsletter-subscribe"
                size="md"
                style={{ flexShrink: 0 }}
              />
            </div>
          </div>

          <div className="mf-bottom-bar" style={{ borderTop: "1px solid #21441b", paddingTop: 32, paddingBottom: 32, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <p style={figtree(400, 16, "24px", { color: "#688960", margin: 0, width: 315 })}>
              {isReviewsVariant ? "© Rebond" : ui("© 2026 Rebond・Tous droits réservés")}
            </p>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <a
                href="https://www.instagram.com/rebond.pro?utm_source=qr"
                target="_blank"
                rel="noopener noreferrer"
                aria-label={footerText("Rebond sur Instagram")}
                style={{ color: "white", display: "flex", alignItems: "center" }}
                data-testid="link-social-instagram-footer"
              >
                <Instagram size={24} />
              </a>
              <a
                href="https://www.facebook.com/people/Rebondpro/61591131054371/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label={footerText("Rebond sur Facebook")}
                style={{ color: "white", display: "flex", alignItems: "center" }}
                data-testid="link-social-facebook-footer"
              >
                <Facebook size={24} />
              </a>
              <a
                href="https://www.linkedin.com/company/rebondpro/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label={footerText("Rebond sur LinkedIn")}
                style={{ color: "white", display: "flex", alignItems: "center" }}
                data-testid="link-social-linkedin-footer"
              >
                <Linkedin size={24} />
              </a>
            </div>
          </div>

        </div>
      </footer>
    </div>
  );
}
