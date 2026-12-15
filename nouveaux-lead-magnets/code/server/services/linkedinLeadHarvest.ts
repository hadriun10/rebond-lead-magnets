import { trimText } from "./linkedinLeadAnalysis";
import { publicIdentifierFrom } from "../lib/linkedinPublicIdentifier";

export { publicIdentifierFrom };

type HarvestOperation = "search" | "profile" | "posts";
type HarvestFailureKind = "configuration" | "access" | "payment_required" | "rate_limit" | "upstream" |
  "http" | "application" | "invalid_response" | "network" | "deadline";

/** Only controlled metadata: never retain a provider message, body or URL. */
export class HarvestError extends Error {
  constructor(
    public readonly operation: HarvestOperation,
    public readonly kind: HarvestFailureKind,
    public readonly httpStatus?: number,
    public readonly providerStatus?: number,
  ) {
    super(`Harvest ${operation}: ${kind}`);
    this.name = "HarvestError";
  }

  diagnostic() {
    return { operation: this.operation, category: this.kind,
      ...(this.httpStatus === undefined ? {} : { httpStatus: this.httpStatus }),
      ...(this.providerStatus === undefined ? {} : { providerStatus: this.providerStatus }) };
  }
}

function statusKind(status: number): HarvestFailureKind {
  if (status === 401 || status === 403) return "access";
  if (status === 402) return "payment_required";
  if (status === 429) return "rate_limit";
  if (status >= 500) return "upstream";
  // HTTP 404 can mean a missing endpoint; it does not prove a missing person.
  return "http";
}

async function harvest<T>(
  operation: HarvestOperation, path: string, params: Record<string, string>,
  parse: (body: any) => T,
): Promise<T> {
  const apiKey = process.env.HARVESTAPI_API_KEY;
  if (!apiKey?.trim()) throw new HarvestError(operation, "configuration");
  const url = new URL(path, "https://api.harvestapi.io");
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  let httpStatus: number | undefined;
  try {
    const response = await fetch(url, { headers: { "X-API-Key": apiKey }, signal: controller.signal, redirect: "error" });
    httpStatus = response.status;
    if (!response.ok) {
      await response.body?.cancel().catch(() => {});
      throw new HarvestError(operation, statusKind(response.status), httpStatus);
    }
    let body: any;
    try { body = await response.json(); }
    catch (error) {
      throw new HarvestError(operation, controller.signal.aborted ? "deadline" :
        error instanceof SyntaxError ? "invalid_response" : "network", httpStatus);
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new HarvestError(operation, "invalid_response", httpStatus);
    }
    const providerStatus = Number.isInteger(body.status) && body.status >= 100 && body.status <= 599 ? body.status : undefined;
    if (body.error || body.success === false || (providerStatus !== undefined && providerStatus >= 400)) {
      const kind = providerStatus !== undefined && [401, 402, 403, 429].includes(providerStatus)
        ? statusKind(providerStatus) : "application";
      throw new HarvestError(operation, kind, httpStatus, providerStatus);
    }
    try { return parse(body); }
    catch { throw new HarvestError(operation, "invalid_response", httpStatus, providerStatus); }
  } catch (error) {
    if (error instanceof HarvestError) throw error;
    throw new HarvestError(operation, controller.signal.aborted ? "deadline" : "network", httpStatus);
  } finally {
    clearTimeout(timer);
  }
}

export async function searchProfiles(firstName: string, lastName: string) {
  return harvest("search", "/linkedin/profile-search", { firstName, lastName }, body => {
  if (!Array.isArray(body.elements)) throw new Error("invalid");
  return body.elements
    .filter((item: any) => publicIdentifierFrom(item?.publicIdentifier))
    .slice(0, 10)
    .map((item: any) => ({
      publicIdentifier: publicIdentifierFrom(item.publicIdentifier)!,
      name: trimText(item.name, 120),
      position: item.position && item.position !== "--" ? trimText(item.position, 160) : "",
      location: trimText(item.location?.linkedinText, 80),
      photo: typeof item.photo === "string" && item.photo.startsWith("https://media.licdn.com/") ? item.photo : null,
      linkedinUrl: `https://www.linkedin.com/in/${encodeURIComponent(publicIdentifierFrom(item.publicIdentifier)!)}`,
    }));
  });
}

export async function fetchProfile(publicIdentifier: string): Promise<any> {
  return harvest("profile", "/linkedin/profile", { query: publicIdentifier }, body => {
  // An absent/malformed element is not evidence that the person doesn't exist.
  if (!body.element || typeof body.element !== "object" || Array.isArray(body.element)) throw new Error("invalid");
  if (![body.element.firstName, body.element.lastName, body.element.headline].some(value => typeof value === "string" && value.trim())) throw new Error("invalid");
  return { ...body.element, publicIdentifier };
  });
}

/** A posts outage is not an empty activity history. */
export async function fetchPosts(publicIdentifier: string, requestId?: string): Promise<any[] | null> {
  try {
    return await harvest("posts", "/linkedin/profile-posts", { profile: `https://www.linkedin.com/in/${encodeURIComponent(publicIdentifier)}` }, body => {
      if (!Array.isArray(body.elements)) throw new Error("invalid");
      return body.elements.slice(0, 10);
    });
  } catch (error) {
    console.warn("[LinkedIn Lead] posts unavailable", {
      ...(requestId && /^[0-9a-f-]{36}$/i.test(requestId) ? { requestId } : {}),
      ...(error instanceof HarvestError ? error.diagnostic() : { operation: "posts", category: "unavailable" }),
    });
    return null;
  }
}
