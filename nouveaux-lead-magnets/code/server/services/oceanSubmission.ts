import crypto from "node:crypto";
import { configuredLimit, type Quota } from "../lib/publicLeadLimits";
import { scoreOcean, type OceanAnswers, type OceanLocale } from "../../shared/ocean";
import { interpretOcean } from "./oceanLeadInterpretation";
import { OCEAN_RESULT_TTL_MS } from "./oceanResultSchema";
import type { OceanStore, OceanSubmitOutcome } from "./oceanResults";

export type OceanSubmissionInput = { submissionId?: string; clientKey: string; userId: string | null;
  answers: OceanAnswers; locale: OceanLocale };

/** The browser nonce is scoped to the captured account and network, never an ownership credential. */
export function oceanSubmissionId(input: Pick<OceanSubmissionInput, "submissionId" | "clientKey" | "userId">) {
  const hex = crypto.createHash("sha256").update(JSON.stringify([
    "ocean-submission", input.submissionId || crypto.randomUUID(), input.clientKey, input.userId,
  ])).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

export function oceanQuotas(clientKey: string): Quota[] {
  return [
    { key: `ocean-ip-hour:${clientKey}`, limit: configuredLimit("OCEAN_LEAD_IP_HOUR_LIMIT", 5), seconds: 3600, reason: "ip_hour" },
    { key: "ocean-global-hour", limit: configuredLimit("OCEAN_LEAD_GLOBAL_HOUR_LIMIT", 500), seconds: 3600, reason: "global_hour" },
  ];
}

export async function submitOcean(store: OceanStore, input: OceanSubmissionInput): Promise<OceanSubmitOutcome> {
  const report = await interpretOcean(scoreOcean(input.answers), input.locale);
  return store.submit({
    id: oceanSubmissionId(input), clientKey: input.clientKey, userId: input.userId,
    answers: input.answers, report, expiresAt: new Date(Date.now() + OCEAN_RESULT_TTL_MS),
    quotas: oceanQuotas(input.clientKey),
  });
}
