import { useEffect, useState } from "react";
import { ReplayPrivacyBoundary } from "@/lib/replayPrivacy";
import { useRoute } from "wouter";
import { useTranslation } from "react-i18next";
import SEO from "@/components/SEO";
import MarketingNavbar from "@/components/MarketingNavbar";
import MarketingFooter from "@/components/MarketingFooter";
import { OceanReport } from "@/components/OceanReport";
import { capture } from "@/lib/posthog";
import { useAuth } from "@/hooks/useAuth";
import { claimOceanResult, OCEAN_LEAD_RESULT_ROUTE, oceanIdentityKey, rememberOceanUnlock,
  pendingOceanUnlock, clearOceanUnlock, isCompleteMemberOcean, isUsableOceanResult,
  oceanFailureMessage, OceanReadFailure, oceanUnlockUrl, oceanSigninUrl, OCEAN_PROFILE_KEY } from "@/lib/oceanLeadJourney";
import { queryClient } from "@/lib/queryClient";
import type { OceanResult } from "@shared/ocean";
import type { PublicActions } from "@/lib/publicRoutes";
import { OceanAppFrame } from "@/components/OceanAppFrame";
import { isSignupPersonaQuestionPending } from "@shared/signupJourney";

export default function OceanLeadResult({ onOpenLogin, onOpenRegister, inApp = false }: PublicActions & { inApp?: boolean }) {
  const { user } = useAuth();
  const identity = oceanIdentityKey((user as any)?.id);
  return <ReplayPrivacyBoundary><OceanLeadResultJourney key={identity} identity={identity} inApp={inApp} onOpenLogin={onOpenLogin} onOpenRegister={onOpenRegister} /></ReplayPrivacyBoundary>;
}

function OceanLeadResultJourney({ onOpenLogin, onOpenRegister, identity, inApp }: PublicActions & { identity: string; inApp: boolean }) {
  const [, params] = useRoute<{ id: string }>(OCEAN_LEAD_RESULT_ROUTE);
  const id = params?.id || "";
  const { i18n } = useTranslation();
  const locale = i18n.language.toLowerCase().startsWith("en") ? "en" : "fr";
  const { user, isAuthenticated, isLoading: identityLoading } = useAuth();
  const signupPending = !(user as any)?.offboardingCompletedAt && isSignupPersonaQuestionPending(
    window.location.search,
    sessionStorage.getItem("signupPersonaPending") === "true",
    sessionStorage.getItem("newlyRegistered") === "true",
    sessionStorage.getItem("signupFlow"),
  );
    const [result, setResult] = useState<OceanResult | null>(null);
  const [loading, setLoading] = useState(!result);
  const [error, setError] = useState("");
  const [claimError, setClaimError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (identityLoading) return;
    const controller = new AbortController();
    setResult(null);
    setError("");
    setClaimError("");
    setLoading(true);
    void (async () => {
      try {
        const response = await fetch(`/api/public/ocean-lead/${encodeURIComponent(id)}`, { credentials: "include", signal: controller.signal, cache: "no-store" });
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          if ([400, 404, 410].includes(response.status) && pendingOceanUnlock(identity) === id) clearOceanUnlock(id);
          throw new OceanReadFailure(response.status);
        }
        if (controller.signal.aborted) return;
        if (!isUsableOceanResult(body) || body.id !== id) throw new OceanReadFailure(0);
        const pending = pendingOceanUnlock(identity);
        if (isAuthenticated && !signupPending && pending === id) {
          rememberOceanUnlock(id, identity);
          try {
            const full = body.unlocked ? body : await (await claimOceanResult(id, controller.signal)).json();
            if (controller.signal.aborted) return;
            if (!isCompleteMemberOcean(full, id)) throw new OceanReadFailure(0);
            let newAccount = false;
            try {
              newAccount = sessionStorage.getItem("signupPersonaPending") === "true";
            } catch { /* optional */ }
            clearOceanUnlock(id);
            void queryClient.invalidateQueries({ queryKey: [OCEAN_PROFILE_KEY] });
            void queryClient.invalidateQueries({ queryKey: ["/api/me"] });
            capture("ocean_lead_unlocked");
            capture("ocean_lead_account_created", { new_account: newAccount });
            // Le rapport complet reste sur cette page (le test d'orientation, lui, renvoie vers le profil).
            setResult({ ...(full as OceanResult), unlocked: true });
          } catch (cause) {
            if (controller.signal.aborted) return;
            if (cause instanceof Error && /^(400|404|410):/.test(cause.message)) clearOceanUnlock(id);
            setResult(body as OceanResult);
            setClaimError(oceanFailureMessage(cause, locale));
            capture("ocean_lead_claim_failed");
          }
        } else {
          setResult(body as OceanResult);
        }
      } catch (cause) {
        if (!controller.signal.aborted) setError(oceanFailureMessage(cause, locale));
      } finally { if (!controller.signal.aborted) setLoading(false); }
    })();
    return () => controller.abort();
  }, [id, identity, identityLoading, isAuthenticated, signupPending, retry, locale]);
  useEffect(() => {
    if (!result || result.id !== id) return;
    capture("ocean_lead_result_viewed", { locked: Boolean(result.report.locked) });
  }, [id, result?.id]);
  const unlock = () => {
    rememberOceanUnlock(id, identity);
    capture("ocean_lead_unlock_clicked", { method: "rebond_signup" });
    if (isAuthenticated) { setRetry(value => value + 1); return; }
    window.location.assign(oceanUnlockUrl(id, locale));
  };
  const content = <div className={inApp ? "" : "min-h-[100dvh] bg-background"}>
    <SEO title={locale === "fr" ? "Votre profil OCEAN | Rebond" : "Your OCEAN profile | Rebond"} noindex />
    {!inApp && <MarketingNavbar onOpenRegister={onOpenRegister} onOpenLogin={onOpenLogin} />}
    <main className={inApp ? "" : "min-h-[60dvh]"}>
      {loading && <div role="status" aria-label={locale === "fr" ? "Chargement du résultat OCEAN" : "Loading OCEAN result"} className="mx-auto max-w-4xl animate-pulse space-y-4 px-4"><div className="h-56 rounded-2xl bg-muted" /><div className="h-10 w-1/2 rounded bg-muted" /><div className="h-44 rounded-xl bg-muted" /></div>}
      {error && <section role="alert" className="mx-auto max-w-2xl px-4 py-20 text-center"><h1 className="text-2xl font-semibold">{locale === "fr" ? "Impossible d’ouvrir ce résultat" : "Unable to open this result"}</h1><p className="mt-3 text-muted-foreground">{error}</p><div className="mt-6 flex flex-wrap justify-center gap-3"><button className="rounded-lg border px-4 py-2" onClick={() => setRetry(v => v + 1)}>{locale === "fr" ? "Réessayer" : "Retry"}</button><a className="rounded-lg bg-primary px-4 py-2 text-primary-foreground" onClick={() => rememberOceanUnlock(id, "anonymous")} href={oceanSigninUrl(id, locale)}>{locale === "fr" ? "Se connecter à Rebond" : "Sign in to Rebond"}</a></div></section>}
      {result && result.id === id && <>{claimError && <div role="alert" className="mx-auto mb-4 max-w-5xl px-4"><div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 p-3 text-sm"><span>{claimError}</span><button className="underline underline-offset-4" onClick={() => setRetry(v => v + 1)}>{locale === "fr" ? "Réessayer" : "Retry"}</button><a className="underline underline-offset-4" onClick={() => rememberOceanUnlock(id, "anonymous")} href={oceanSigninUrl(id, locale)}>{locale === "fr" ? "Se connecter à Rebond" : "Sign in to Rebond"}</a></div></div>}<OceanReport result={result} locale={locale} showMasterclassPromotion
        onOpenLogin={result.report.locked ? unlock : onOpenLogin}
        onOpenRegister={result.report.locked ? unlock : onOpenRegister}
        retakeHref={inApp ? `/test-ocean${locale === "en" ? "?lng=en" : ""}` : undefined} /></>}
    </main>
  </div>;
  return inApp
    ? <OceanAppFrame
      title={locale === "fr" ? "Votre profil OCEAN" : "Your OCEAN profile"}
      subtitle={locale === "fr" ? "Votre façon de travailler, mise en perspective." : "How you work, put into perspective."}
    >{content}</OceanAppFrame>
    : <>{content}<MarketingFooter onOpenRegister={onOpenRegister} /></>;
}
