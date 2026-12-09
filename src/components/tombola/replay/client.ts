/**
 * Replay client: drives the real copilot UI with the data of one recorded
 * live run (8 Dec 2026, ShiftSwap demo interview, Claude-powered extraction,
 * sample research fixture). It implements the same CopilotClient seam as the
 * production client, but instead of calling the intake API it steps through
 * the recorded states.
 *
 * The recording is stateless-friendly: the next state is derived from the
 * incoming state's message count, so switching away and back never loses the
 * thread. Timings are compressed — the real extraction took ~20–30 s a turn,
 * live research minutes. Everything the visitor sees is otherwise the run as
 * it happened.
 */

import type { CopilotClient, ProgressListener } from "../copilot/client";
import type { InterviewState, Progress, ProgressStep, StartMode } from "../copilot/types";
import recordingJson from "./data/interview-steps.json";
import researchResultJson from "./data/research-result.json";

interface RecordedStep {
  label: string;
  state: InterviewState;
}

interface Recording {
  sessionId: string;
  sentAnswers: { key: string; text: string }[];
  steps: RecordedStep[];
}

const recording = recordingJson as unknown as Recording;
const steps = recording.steps;

const clone = <T>(value: T): T => structuredClone(value);

/** Milliseconds a reply takes in the replay. Real extraction ran much longer. */
const THINK_MS = 1400;
const CONFIRM_MS = 1600;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The step whose state has exactly this many messages. */
function stepWithMessages(count: number): RecordedStep | undefined {
  return steps.find((s) => s.state.messages.length === count);
}

const confirmStep = steps.find((s) => s.label === "confirm")!;
const finalRefresh = steps.find((s) => s.label.startsWith("refresh"))!;

const RESEARCH_TITLE = "Sample research findings loaded";

/** A research frame: the recorded final refresh with execution/steps rewritten. */
function researchFrame(executionStatus: "running" | "completed", stepStates: ProgressStep["state"][]): InterviewState {
  const frame = clone(finalRefresh.state);
  const execution = frame.research?.execution;
  if (execution) execution.status = executionStatus;
  const last = frame.messages.at(-1);
  if (last?.progress) {
    // The recorded frame is titled "Sample market research loaded"; display the
    // agent-framed wording (also the matcher researchProgressOf looks for).
    last.progress.title = RESEARCH_TITLE;
    last.progress.steps = last.progress.steps.map((s, i) => ({ ...s, state: stepStates[i] ?? s.state }));
  }
  return frame;
}

function researchProgressOf(state: InterviewState): Progress | null {
  const last = state.messages.at(-1);
  return last?.progress?.title === RESEARCH_TITLE ? last.progress : null;
}

export const replayClient: CopilotClient = {
  async start(_mode: StartMode): Promise<InterviewState> {
    return clone(steps[0].state);
  },

  async send(state: InterviewState, _text: string, onProgress?: ProgressListener): Promise<InterviewState> {
    void onProgress;
    const count = state.messages.length;
    const next = stepWithMessages(count + 2);
    if (!next) {
      // Past the recording (e.g. a message sent after confirmation): answer in character.
      const stalled = clone(state);
      stalled.messages = [
        ...stalled.messages,
        {
          id: `replay-note-${Date.now()}`,
          role: "copilot" as const,
          text: "This is where the recorded run ends. Start a new idea to walk through it again — in the live product the interview simply goes on.",
        },
      ];
      return stalled;
    }
    await wait(THINK_MS + Math.random() * 700);
    return clone(next.state);
  },

  async confirm(_state: InterviewState, onProgress?: ProgressListener): Promise<InterviewState> {
    onProgress?.({
      title: "Locking in your profile",
      steps: [
        { label: "Saving the confirmed profile", state: "active" },
        { label: "Releasing the research agent", state: "pending" },
      ],
    });
    await wait(CONFIRM_MS);
    return clone(confirmStep.state);
  },

  requestCorrection(state: InterviewState): Promise<InterviewState> {
    const corrected = clone(state);
    corrected.messages = [
      ...corrected.messages,
      {
        id: `replay-note-${Date.now()}`,
        role: "copilot" as const,
        text: "In this recorded run the founder confirmed without corrections, so the replay has nothing to correct. Press Confirm to follow the run as it happened — in the live product this is where you would re-answer any field.",
      },
    ];
    return Promise.resolve(corrected);
  },

  async refresh(state: InterviewState): Promise<InterviewState> {
    if (state.research?.execution?.status !== "running") return clone(state);
    const progress = researchProgressOf(state);
    if (!progress) {
      // first poll after the confirm: the sample report is being loaded
      return researchFrame("running", ["done", "done", "active", "pending", "pending"]);
    }
    const done = progress.steps.filter((s) => s.state === "done").length;
    if (done < 3) {
      return researchFrame("running", ["done", "done", "done", "pending", "pending"]);
    }
    return researchFrame("completed", ["done", "done", "done", "pending", "pending"]);
  },

  exportProfile(_state: InterviewState): Promise<unknown> {
    const outer = (researchResultJson as { result?: unknown }).result ?? researchResultJson;
    return Promise.resolve((outer as { profile?: unknown }).profile ?? outer);
  },
};

/** The recorded founder text that advanced the run from this state, for composer prefill. */
export function replayPrefill(state: InterviewState | null): string | null {
  // A null state is the untouched landing screen: the run begins with the initial brief.
  if (!state) return recording.sentAnswers[0]?.text ?? null;
  if (state.confirmed || state.awaitingConfirmation) return null;
  const count = state.messages.length;
  if (count % 2 !== 0 || count > 12) return null;
  return recording.sentAnswers[count / 2]?.text ?? null;
}
