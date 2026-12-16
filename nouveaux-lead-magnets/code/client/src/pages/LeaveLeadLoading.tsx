import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import LeadLoadingScreen from "@/components/LeadLoadingScreen";
import {
  clearLeaveOrStayLoading,
  LEAVE_OR_STAY_PATH,
  leaveOrStayResultPath,
  readLeaveOrStayLoading,
} from "@shared/leaveOrStay";

const DURATION_MS = 6500;

const PHASES = [
  "Nous relisons ce qui compte pour vous.",
  "Nous comparons avec ce que votre poste vous apporte.",
  "Nous repérons ce qui vous manque.",
  "Nous préparons votre verdict.",
];

const TIPS = [
  "Ne décidez pas à chaud. Laissez passer quelques jours après une mauvaise semaine avant de trancher.",
  "Préparez votre entretien d'évolution avec des demandes précises. Un poste, un salaire, une date.",
  "Regardez ailleurs avant de décider. Vous négociez mieux quand une autre piste vous attend déjà.",
  "Notez ce qui vous pèse et depuis quand. Un malaise qui dure depuis des mois ne se règle pas comme une mauvaise passe.",
  "Avant de changer de métier, parlez à deux ou trois personnes qui l'exercent déjà.",
];

/** Entre la dernière réponse du questionnaire et le rapport, déjà enregistré par le serveur. */
export default function LeaveLeadLoading() {
  const [, setLocation] = useLocation();
  // Sans marque de chargement (accès direct, autre navigateur) : retour à la landing.
  const [loading] = useState(readLeaveOrStayLoading);

  useEffect(() => {
    if (loading) return;
    clearLeaveOrStayLoading();
    setLocation(LEAVE_OR_STAY_PATH, { replace: true });
  }, [loading, setLocation]);
  if (!loading) return null;

  return (
    <LeadLoadingScreen
      startedAt={loading.startedAt}
      durationMs={DURATION_MS}
      title="Préparation de votre diagnostic"
      phases={PHASES}
      ready="Votre diagnostic est prêt."
      tipLabel="Conseil avant de décider"
      tips={TIPS}
      progressLabel="Préparation du diagnostic"
      footnote="Votre diagnostic s'affiche dans quelques secondes."
      onDone={() => {
        clearLeaveOrStayLoading();
        setLocation(leaveOrStayResultPath(loading.id), { replace: true });
      }}
    />
  );
}
