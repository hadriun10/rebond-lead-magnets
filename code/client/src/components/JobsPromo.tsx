import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import heroBg from "@assets/hero-bg-banner-1774607937452.jpg";

const CSS = `
  .jbp{margin-top:64px;border-radius:24px;background:#0b3a13 center/cover no-repeat;color:#fff;padding:40px;display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:40px;align-items:center;font-family:Figtree,sans-serif}
  .jbp-count{text-align:center}
  .jbp-count strong{display:block;font-size:64px;line-height:1;letter-spacing:-.04em;color:#b8e388;font-variant-numeric:tabular-nums}
  .jbp-count span{display:block;margin-top:10px;font-size:16px;color:#e3eedc}
  .jbp h2{margin:0;font-size:30px;line-height:1.2;letter-spacing:-.035em;color:#fff}
  .jbp h2 span{display:block;color:#b8e388}
  .jbp p{margin:16px 0 0;font-size:16px;line-height:1.6;color:#e3eedc}
  .jbp-cta{margin-top:24px;display:inline-flex;align-items:center;gap:8px;background:#fff;color:#082b1b;text-decoration:none;border-radius:12px;padding:13px 20px;font-size:16px;font-weight:700;transition:background-color .15s}
  .jbp-cta:hover{background:#e9f4e1}.jbp-cta:focus-visible{outline:3px solid #b8e388;outline-offset:2px}
  @media(max-width:800px){.jbp{grid-template-columns:1fr;gap:24px;padding:28px 22px}.jbp-count strong{font-size:48px}.jbp h2{font-size:25px}}
`;

/**
 * Bloc vert des lead magnets qui pousse les offres d'emploi Rebond : à gauche le nombre d'offres en
 * ligne (même source que la page d'accueil), à droite l'accroche et le bouton (nouvel onglet).
 */
export function JobsPromo({ jobTitle, onClick }: { jobTitle: string; onClick?: () => void }) {
  const { data } = useQuery<{ totalActiveJobs: number }>({
    queryKey: ["/api/public/job-pool-stats"],
    queryFn: async () => {
      const res = await fetch("/api/public/job-pool-stats");
      if (!res.ok) throw new Error("Failed to fetch job pool stats");
      return res.json();
    },
    staleTime: 10 * 60 * 1000,
  });
  const total = data?.totalActiveJobs;
  return (
    <section className="jbp" aria-labelledby="jbp-title" style={{ backgroundImage: `url(${heroBg})` }}>
      <style>{CSS}</style>
      {total ? (
        <div className="jbp-count">
          <strong>{total.toLocaleString("fr-FR")}</strong>
          <span>offres d'emploi en ligne sur Rebond</span>
        </div>
      ) : (
        <div className="jbp-count" aria-hidden="true" />
      )}
      <div>
        <h2 id="jbp-title">Un poste similaire, mieux payé ?<span>Rebond vous aide à le trouver.</span></h2>
        <p>France Travail, l'APEC, les sites d'entreprises : leurs offres sont réunies au même endroit et mises à jour chaque jour.</p>
        <a className="jbp-cta" href={`/emploi?q=${encodeURIComponent(jobTitle)}`} target="_blank" rel="noopener" onClick={onClick}>
          Voir nos offres d'emploi <ArrowRight size={16} />
        </a>
      </div>
    </section>
  );
}
