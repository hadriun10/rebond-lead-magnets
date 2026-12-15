import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import LeadLoadingScreen from "@/components/LeadLoadingScreen";
import SEO from "@/components/SEO";
import { capture } from "@/lib/posthog";
import {
  clearOffersLoading,
  OffersLeadRequestError,
  readOffersDraft,
  readOffersLoading,
  submitOffersResult,
} from "@/lib/offersLeadApi";
import { OFFERS_LEAD_PATH, offersResultPath } from "@shared/offersLead";

const DURATION_MS = 7000;

const TIPS = [
  "Postulez dans la semaine qui suit la publication. Les premières candidatures sont lues avec plus d'attention.",
  "Reprenez dans votre CV les mots exacts de l'offre. Les logiciels de tri des recruteurs cherchent ces termes.",
  "Une lettre courte qui répond à un besoin précis de l'offre vaut mieux qu'une lettre générique.",
  "Postulez même s'il vous manque un critère. Une offre décrit un idéal, rarement la personne finalement recrutée.",
  "Après votre candidature, écrivez un message court à une personne de l'équipe sur LinkedIn. Votre nom lui restera.",
];

type Request = { status: "pending" } | { status: "done"; id: string } | { status: "failed"; message: string; retryable: boolean };

/**
 * Entre la confirmation du poste et de la ville et la liste des offres. Le serveur cherche les offres
 * pendant l'animation ; l'identifiant, choisi à la confirmation, rend un rechargement sans effet de bord.
 */
export default function OffersLeadLoading() {
  const [, setLocation] = useLocation();
  const [loading] = useState(readOffersLoading);
  const [draft] = useState(readOffersDraft);
  const [request, setRequest] = useState<Request>({ status: "pending" });
  const [animationDone, setAnimationDone] = useState(false);
  const [attempt, setAttempt] = useState(0);

  // Accès direct ou chargement déjà terminé : rien à préparer, retour à la landing.
  useEffect(() => {
    if (!loading || !draft) setLocation(OFFERS_LEAD_PATH, { replace: true });
  }, [loading, draft, setLocation]);

  useEffect(() => {
    if (!loading || !draft) return;
    const controller = new AbortController();
    setRequest({ status: "pending" });
    submitOffersResult(loading.id, draft.search, draft.profile, controller.signal).then((result) => {
      capture("offers_lead_completed", { total: result.counts.total, very_compatible: result.counts.veryCompatible, distance: result.search.distance });
      setRequest({ status: "done", id: result.id });
    }, (error) => {
      if (controller.signal.aborted) return;
      const status = error instanceof OffersLeadRequestError ? error.status : 0;
      capture("offers_lead_failed", { status });
      setRequest({
        status: "failed",
        message: error instanceof Error && error.message ? error.message : "La recherche de vos offres n’a pas abouti. Réessayez dans un instant.",
        retryable: status !== 400 && status !== 409 && status !== 422,
      });
    });
    return () => controller.abort();
  }, [loading, draft, attempt]);

  useEffect(() => {
    if (!animationDone || request.status !== "done") return;
    clearOffersLoading();
    setLocation(offersResultPath(request.id), { replace: true });
  }, [animationDone, request, setLocation]);

  if (!loading || !draft) return null;

  if (request.status === "failed") {
    return (
      <main className="min-h-[100dvh] bg-white text-[#123d28] flex items-center justify-center px-6 py-12">
        <SEO title="Recherche de vos offres" noindex />
        <section className="w-full max-w-xl text-center" role="alert" data-testid="offers-lead-loading-error">
          <h1 className="text-3xl font-semibold tracking-[-0.04em] text-[#082b1b]">Vos offres ne s'affichent pas encore</h1>
          <p className="mt-4 text-lg leading-relaxed text-[#526a59]">{request.message}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {request.retryable && (
              <button type="button" onClick={() => setAttempt((value) => value + 1)}
                className="h-12 rounded-xl bg-[#2d9326] px-6 font-semibold text-white hover:bg-[#247a1f] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#9fc792]">
                Relancer la recherche
              </button>
            )}
            <Link href={OFFERS_LEAD_PATH} onClick={clearOffersLoading}
              className="inline-flex h-12 items-center rounded-xl border border-[#cfdac8] px-6 font-semibold text-[#123d28] hover:bg-[#f4faef]">
              Modifier ma recherche
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <LeadLoadingScreen
      startedAt={loading.startedAt}
      durationMs={DURATION_MS}
      title="Recherche de vos offres en cours"
      phases={[
        "Nous relisons votre parcours.",
        `Nous cherchons les offres de ${draft.search.role} ouvertes autour de ${draft.search.city}.`,
        "Nous comparons chaque offre à votre expérience.",
        "Nous classons vos offres par compatibilité.",
      ]}
      ready="Vos offres sont prêtes."
      tipLabel="Conseil pour postuler"
      tips={TIPS}
      progressLabel="Recherche de vos offres"
      footnote="Vos offres s'affichent dans quelques secondes."
      onDone={() => setAnimationDone(true)}
    />
  );
}
