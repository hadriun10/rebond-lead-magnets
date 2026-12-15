import { apiRequest } from "@/lib/queryClient";
import type { LeaveOrStayAnswers, LeaveOrStayLinkedin, LeaveOrStayResult } from "@shared/leaveOrStay";

/** Erreur lisible par la personne, avec le statut HTTP pour la mesure. */
export class LeaveLeadError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export type LeaveLeadProfile = { publicIdentifier: string; name: string; position: string; location: string; photo: string | null };

async function readJson(response: Response, fallback: string) {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new LeaveLeadError(typeof body.error === "string" && body.error ? body.error : fallback, response.status);
  return body;
}

export function newLeaveLeadId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** L'identifiant est choisi avant l'envoi : un double clic ou un nouvel essai ne crée qu'un diagnostic. */
export async function submitLeaveOrStay(answers: LeaveOrStayAnswers, linkedin: LeaveOrStayLinkedin | null, id = newLeaveLeadId()): Promise<LeaveOrStayResult> {
  const response = await fetch("/api/public/leave-lead/result", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ id, answers, linkedin }),
  });
  return readJson(response, "Votre diagnostic n’a pas pu être enregistré. Vos réponses sont gardées, réessayez dans un instant.");
}

export async function fetchLeaveOrStay(id: string, signal?: AbortSignal): Promise<LeaveOrStayResult> {
  const response = await fetch(`/api/public/leave-lead/${encodeURIComponent(id)}`, { credentials: "include", cache: "no-store", signal });
  return readJson(response, "Impossible d’ouvrir ce diagnostic pour le moment.");
}

export async function claimLeaveOrStay(id: string): Promise<LeaveOrStayResult> {
  const response = await apiRequest(`/api/leave-lead/${encodeURIComponent(id)}/claim`, { method: "POST" });
  return response.json();
}

export async function searchLeaveLinkedin(firstName: string, lastName: string): Promise<LeaveLeadProfile[]> {
  const response = await fetch("/api/public/leave-lead/search", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ firstName, lastName }),
  });
  const body = await readJson(response, "La recherche n’a pas abouti. Collez l’adresse de votre profil, onglet « Par lien ».");
  return Array.isArray(body.profiles) ? body.profiles : [];
}
