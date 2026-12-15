import { useState, type FormEvent } from "react";
import { ArrowRight, Loader2, Search, UserRound } from "lucide-react";
import { capture } from "@/lib/posthog";
import { LeaveLeadError, searchLeaveLinkedin, type LeaveLeadProfile } from "@/lib/leaveLeadApi";
import type { LeaveOrStayLinkedin } from "@shared/leaveOrStay";

/*
 * Question 26 du diagnostic « Partir ou rester » : retrouver son profil LinkedIn par prénom et nom,
 * ou coller son lien. Même interface que l'estimation de salaire (SalaryLeadAnalysis).
 */

type FindMode = "name" | "link";
type SearchState = "idle" | "searching" | "results" | "empty" | "error";

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]?.toUpperCase()).join("");
}

function Avatar({ photo, name }: { photo: string | null; name: string }) {
  const [broken, setBroken] = useState(false);
  if (photo && !broken) return <img className="lli-avatar" src={photo} alt="" referrerPolicy="no-referrer" onError={() => setBroken(true)} />;
  return <span className="lli-avatar lli-avatar-initials" aria-hidden="true">{initials(name) || <UserRound size={18} />}</span>;
}

/** Lien de profil LinkedIn plausible ; le serveur fait la vérification complète. */
const looksLikeProfile = (value: string) => /(^|\/\/|\.)linkedin\.com\/in\/[^/?#\s]{2,}/i.test(value.trim());

export function LeaveLeadLinkedin({ onSubmit, onSkip, submitting, error }: {
  onSubmit: (linkedin: LeaveOrStayLinkedin) => void;
  onSkip: () => void;
  submitting: boolean;
  error: string;
}) {
  const [findMode, setFindMode] = useState<FindMode>("name");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [profileUrl, setProfileUrl] = useState("");
  const [searchState, setSearchState] = useState<SearchState>("idle");
  const [results, setResults] = useState<LeaveLeadProfile[]>([]);
  const [selected, setSelected] = useState<LeaveLeadProfile | null>(null);
  const [message, setMessage] = useState("");

  const search = async (event: FormEvent) => {
    event.preventDefault();
    if (!firstName.trim() || !lastName.trim() || searchState === "searching") return;
    setSearchState("searching");
    setSelected(null);
    setMessage("");
    capture("leave_lead_search_started");
    try {
      const profiles = await searchLeaveLinkedin(firstName.trim(), lastName.trim());
      setResults(profiles);
      setSearchState(profiles.length ? "results" : "empty");
      capture("leave_lead_search_succeeded", { result_count: profiles.length });
    } catch (cause) {
      const status = cause instanceof LeaveLeadError ? cause.status : 0;
      setSearchState("error");
      setMessage(cause instanceof LeaveLeadError ? cause.message : "La recherche n’a pas abouti. Collez l’adresse de votre profil, onglet « Par lien ».");
      capture("leave_lead_search_failed", { error_type: status === 429 ? "rate_limit" : status >= 500 || !status ? "unavailable" : "validation" });
    }
  };
  const submitLink = (event: FormEvent) => {
    event.preventDefault();
    if (!profileUrl.trim() || submitting) return;
    if (!looksLikeProfile(profileUrl)) {
      setMessage("Cette adresse ne mène pas à un profil LinkedIn. Elle ressemble à linkedin.com/in/votre-nom.");
      return;
    }
    setMessage("");
    onSubmit({ publicIdentifier: profileUrl.trim(), name: "" });
  };
  const switchMode = (mode: FindMode) => { setFindMode(mode); setMessage(""); };
  const shown = message || error;

  return <div className="lli">
    <style>{CSS}</style>
    <div className="lli-find" role="tablist" aria-label="Retrouver mon profil">
      <button type="button" role="tab" aria-selected={findMode === "name"} className={findMode === "name" ? "active" : ""} onClick={() => switchMode("name")}>Par nom et prénom</button>
      <button type="button" role="tab" aria-selected={findMode === "link"} className={findMode === "link" ? "active" : ""} onClick={() => switchMode("link")}>Par lien</button>
    </div>

    {findMode === "name" && !selected && <form className="lli-search" onSubmit={search}>
      <div className="lli-fields">
        <input className="lli-input" value={firstName} onChange={event => setFirstName(event.target.value)} placeholder="Prénom" aria-label="Prénom"
          autoComplete="given-name" maxLength={60} data-testid="leave-first-name" />
        <input className="lli-input" value={lastName} onChange={event => setLastName(event.target.value)} placeholder="Nom" aria-label="Nom"
          autoComplete="family-name" maxLength={60} data-testid="leave-last-name" />
      </div>
      <button type="submit" className="lli-submit" disabled={!firstName.trim() || !lastName.trim() || searchState === "searching"} data-testid="leave-search">
        {searchState === "searching" ? <Loader2 size={17} className="animate-spin" /> : <Search size={17} />}
        {searchState === "searching" ? "Recherche de votre profil…" : "Trouver mon profil"}
      </button>
      {searchState === "results" && <div className="lli-results" role="listbox" aria-label="Profils trouvés">
        <p className="lli-results-head">Lequel est le vôtre ? ({results.length} profil{results.length > 1 ? "s" : ""})</p>
        {results.map((found, index) => <button type="button" role="option" aria-selected={false} key={found.publicIdentifier} className="lli-option"
          onClick={() => { setSelected(found); capture("leave_lead_profile_selected", { result_rank: index + 1, result_count: results.length }); }}
          data-testid={`leave-result-${found.publicIdentifier}`}>
          <Avatar photo={found.photo} name={found.name} />
          <span className="lli-option-text">
            <strong>{found.name}</strong>
            {found.position && <em>{found.position}</em>}
            {found.location && <small>{found.location}</small>}
          </span>
        </button>)}
      </div>}
      {searchState === "empty" && <p className="lli-hint">Aucun profil public ne porte ce nom. Essayez avec l’adresse de votre profil, onglet « Par lien ».</p>}
    </form>}

    {findMode === "name" && selected && <div className="lli-search">
      <div className="lli-selected" data-testid="leave-selected">
        <Avatar photo={selected.photo} name={selected.name} />
        <span className="lli-option-text">
          <strong>{selected.name}</strong>
          {selected.position && <em>{selected.position}</em>}
          {selected.location && <small>{selected.location}</small>}
        </span>
        <button type="button" className="lli-change" onClick={() => setSelected(null)}>Changer</button>
      </div>
      <button type="button" className="lli-submit" disabled={submitting} data-testid="leave-linkedin-submit"
        onClick={() => onSubmit({ publicIdentifier: selected.publicIdentifier, name: selected.name })}>
        {submitting ? <Loader2 size={17} className="animate-spin" /> : null}
        Voir mon diagnostic{!submitting && <ArrowRight size={17} aria-hidden="true" />}
      </button>
    </div>}

    {findMode === "link" && <form className="lli-search" onSubmit={submitLink}>
      <input className="lli-input" value={profileUrl} onChange={event => setProfileUrl(event.target.value)} placeholder="https://linkedin.com/in/votre-profil"
        aria-label="Adresse de votre profil LinkedIn" autoComplete="off" data-testid="leave-linkedin-url" />
      <button type="submit" className="lli-submit" disabled={!profileUrl.trim() || submitting} data-testid="leave-linkedin-url-submit">
        {submitting ? <Loader2 size={17} className="animate-spin" /> : null}
        Voir mon diagnostic{!submitting && <ArrowRight size={17} aria-hidden="true" />}
      </button>
    </form>}

    {shown && <p className="lli-error" role="alert">{shown}</p>}
    <p className="lli-hint">Nous lisons uniquement ce que votre profil affiche publiquement. Aucun mot de passe demandé.</p>
    <button type="button" className="lli-skip" onClick={onSkip} disabled={submitting} data-testid="leave-linkedin-skip">Passer cette question</button>
  </div>;
}

const CSS = `
  .lli{display:flex;flex-direction:column;gap:14px;width:100%;max-width:520px;margin:0 auto;text-align:left}
  .lli-find{display:flex;gap:18px;border-bottom:1px solid #e3e9de}
  .lli-find button{border:0;background:none;padding:6px 0 10px;font:inherit;font-size:14px;font-weight:600;color:#7b8c7e;cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px}
  .lli-find button.active{color:var(--deep);border-bottom-color:var(--green)}
  .lli-search{display:grid;gap:12px;min-width:0}
  .lli-fields{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  .lli-input{width:100%;border:1px solid #cfdac8;border-radius:12px;background:#fff;padding:13px 14px;font:inherit;font-size:15px;color:var(--ink)}
  .lli-input:focus{outline:none;border-color:var(--green);box-shadow:0 0 0 3px rgba(45,147,38,.15)}
  .lli-submit{display:inline-flex;align-items:center;justify-content:center;gap:8px;width:100%;height:50px;border:1px solid var(--green);border-radius:12px;background:var(--green);color:#fff;font:inherit;font-size:16px;font-weight:600;cursor:pointer;box-shadow:0 7px 16px rgba(45,147,38,.2)}
  .lli-submit:disabled{opacity:.5;cursor:default;box-shadow:none}
  .lli-submit:focus-visible,.lli-option:focus-visible,.lli-skip:focus-visible,.lli-change:focus-visible,.lli-find button:focus-visible{outline:3px solid var(--green);outline-offset:2px}
  .lli-results{background:#fff;border:1px solid #d6e0d0;border-radius:16px;overflow:hidden auto;max-height:300px;box-shadow:0 14px 34px rgba(18,61,40,.12)}
  .lli-results-head{margin:0;padding:9px 14px;font-size:12px;color:#6a7d6e;background:#f6f8f3;border-bottom:1px solid #e3e9de}
  .lli-option{display:flex;align-items:center;gap:12px;width:100%;min-width:0;text-align:left;background:#fff;border:0;border-bottom:1px solid #edf1ea;padding:11px 14px;cursor:pointer;font:inherit;color:inherit}
  .lli-option:last-child{border-bottom:0}.lli-option:hover{background:#f1f8eb}
  .lli-option-text{display:flex;flex-direction:column;min-width:0;flex:1}
  .lli-option-text strong{font-size:14px;color:#191919;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .lli-option-text em{font-size:12px;font-style:normal;color:#6b7280;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .lli-option-text small{font-size:11px;color:#9ca3af;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .lli-selected{display:flex;align-items:center;gap:12px;min-width:0;background:#f1f8eb;border:1px solid #a9ce9e;border-radius:14px;padding:12px 14px}
  .lli-avatar{width:44px;height:44px;border-radius:50%;object-fit:cover;flex:0 0 auto}
  .lli-avatar-initials{display:grid;place-items:center;background:#dff1c9;color:var(--green);font-weight:700;font-size:14px}
  .lli-change{background:none;border:0;padding:0;font:inherit;font-size:13px;color:var(--ink);text-decoration:underline;text-underline-offset:3px;cursor:pointer;flex:0 0 auto}
  .lli-hint{margin:0;font-size:13px;color:#6b7d6e;line-height:1.5}
  .lli-error{margin:0;color:#a5432a;font-size:14px;line-height:1.45}
  .lli-skip{align-self:center;margin-top:4px;padding:8px 12px;border:0;background:none;color:var(--soft);font:inherit;font-size:15px;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
  .lli-skip:disabled{opacity:.5;cursor:default}
  @media(max-width:520px){.lli-fields{grid-template-columns:1fr}}
`;
