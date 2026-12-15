// Sans dépendance : utilisable par les routes publiques sans charger le client HarvestAPI.

/** Accept only an actual LinkedIn /in URL or a bare public identifier. */
export function publicIdentifierFrom(value: unknown): string | null {
  if (typeof value !== "string") return null;
  let raw = value.trim();
  try {
    if (raw.includes("/") || /^https?:/i.test(raw)) {
      if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
      const url = new URL(raw);
      if (!["https:", "http:"].includes(url.protocol) || !["linkedin.com", "www.linkedin.com", "fr.linkedin.com"].includes(url.hostname) || url.username || url.password || url.port) return null;
      const match = url.pathname.match(/^\/in\/([^/]+)\/?$/);
      if (!match) return null;
      raw = match[1];
    }
    raw = decodeURIComponent(raw);
  } catch {
    return null;
  }
  return /^[\p{L}\p{N}_-]{2,100}$/u.test(raw) ? raw : null;
}
