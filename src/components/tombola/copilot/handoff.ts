/**
 * Replay handoff: same module seam as the production copilot handoff, but the
 * network calls resolve with the recorded run's responses. Timings are
 * compressed — generation really takes 1–3 minutes because it writes copy,
 * creates a test store and builds the page.
 */

import type { BlockBPayload, GenerateLandingResponse, LandingMode } from "../apptypes";
import type { PricingProposal } from "../apptypes";
import researchResultJson from "../replay/data/research-result.json";
import pricingProposalJson from "../replay/data/pricing-proposal.json";
import generateLandingJson from "../replay/data/generate-landing.json";

export type HandoffFailure = "session" | "research" | "generate";

export class HandoffError extends Error {
  constructor(
    message: string,
    readonly kind: HandoffFailure,
    readonly status?: number,
  ) {
    super(message);
    this.name = "HandoffError";
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function fetchResearchResult(_sessionId: string): Promise<unknown> {
  await wait(600);
  return structuredClone(researchResultJson);
}

export function blockBPayloadOf(researchResult: unknown): BlockBPayload {
  const outer = researchResult as { result?: unknown } | null;
  const result = (outer?.result ?? outer) as Partial<BlockBPayload> | null;
  if (!result?.profile || !result.decision) {
    throw new HandoffError("The research result doesn't contain a profile and a build decision yet.", "research");
  }
  return { profile: result.profile, report: result.report, decision: result.decision, trace: result.trace };
}

export interface PricingProposalResponse {
  proposal: PricingProposal;
  warnings: string[];
  derived: { cost_floor: number | null; annual_price: number | null };
}

export async function fetchPricingProposal(_payload: BlockBPayload): Promise<PricingProposalResponse> {
  await wait(1100);
  const recorded = structuredClone(pricingProposalJson) as unknown as PricingProposalResponse & { schema_version?: string; evidence?: unknown };
  return {
    proposal: recorded.proposal,
    warnings: recorded.warnings,
    derived: recorded.derived,
  };
}

/** Compressed for the replay: the recorded run's generation resolved in about two minutes. */
export async function generateLanding(_payload: BlockBPayload, _mode: LandingMode = "new"): Promise<GenerateLandingResponse> {
  await wait(8000);
  return structuredClone(generateLandingJson) as unknown as GenerateLandingResponse;
}

/**
 * In the replay the founder dashboard is a static snapshot of the recorded
 * run's dashboard, served inside the portfolio.
 */
export function founderPath(_founderUrl: string): string {
  return "/tombola/dashboard/";
}

export function downloadJson(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2) + "\n"], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
