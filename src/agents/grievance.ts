/** Grievance agent — file + track complaints (spec §6.4). */
import { categorizeAndRoute } from "@/lib/routing";
import { fileComplaint, getComplaint, listComplaints } from "@/lib/store";
import { analyzeImage, phraseAnswer } from "@/lib/groq";
import { type AgentResult, type AgentInput } from "./types";

const TRACKING_RE = /SETU-\d{4}-\d{6}/i;
const STATUS_HINT =
  /\b(status|track|where is|kahan|कहाँ|kya hua|क्या हुआ|update|progress)\b/i;

export async function runGrievance(input: AgentInput): Promise<AgentResult> {
  // --- Status / tracking path ---
  const idMatch = input.message.match(TRACKING_RE);
  if (idMatch || STATUS_HINT.test(input.message)) {
    return statusResult(input, idMatch?.[0]);
  }

  // --- Filing path ---
  const routing = categorizeAndRoute(input.message);

  // Low confidence → ask exactly one clarifying question; do NOT file yet.
  if (routing.confidence < 0.6) {
    const grounded =
      "I want to send this to the right office. Is your problem about water, electricity, roads, garbage, or something else?";
    return {
      agent: "grievance",
      answer: await phraseAnswer({ grounded, language: input.language }),
      citations: [],
      actions: [],
      language: input.language,
      confidence: routing.confidence,
      needsHuman: false,
      trace: [
        { step: "categorize_and_route", detail: `low confidence ${routing.confidence.toFixed(2)}` },
      ],
    };
  }

  const trace = [
    { step: "categorize_and_route", detail: `${routing.department} (${routing.confidence.toFixed(2)})` },
  ];

  let severityFromVision: string | undefined;
  if (input.media) {
    const vision = await analyzeImage(input.media);
    severityFromVision = vision.severity;
    trace.push({ step: "analyze_complaint_media", detail: vision.description });
  }

  const complaint = fileComplaint({
    rawText: input.message,
    department: routing.department,
    departmentId: routing.departmentId,
    category: routing.category,
    priority: routing.priority,
    language: input.language,
    userId: input.userId,
    mediaUrl: input.media,
    severityFromVision,
    geo: input.geo,
  });
  trace.push({ step: "file_complaint", detail: `issued ${complaint.trackingId}` });

  const spokenId = complaint.trackingId.split("").join(" ");
  const grounded =
    `Done. I've filed your complaint with the ${routing.department} department. ` +
    `Your tracking ID is ${complaint.trackingId} — that's ${spokenId}. ` +
    `You should hear back within ${daysUntil(complaint.slaDueAt)} days. Say "track my complaint" any time to check the status.`;

  return {
    agent: "grievance",
    answer: await phraseAnswer({ grounded, language: input.language }),
    citations: [
      {
        sourceId: "cpgrams",
        title: "CPGRAMS — Government grievance system",
        url: "https://cpgrams.gov.in",
        snippet: `Complaint routed to ${routing.department}. SLA ${daysUntil(complaint.slaDueAt)} days.`,
      },
    ],
    actions: [
      {
        type: "file_complaint",
        payload: {
          trackingId: complaint.trackingId,
          department: complaint.department,
          priority: complaint.priority,
          status: complaint.status,
          slaDueAt: complaint.slaDueAt,
        },
      },
    ],
    language: input.language,
    confidence: Math.max(0.8, routing.confidence),
    needsHuman: false,
    trace,
  };
}

async function statusResult(
  input: AgentInput,
  trackingId?: string,
): Promise<AgentResult> {
  const complaint = trackingId
    ? getComplaint(trackingId)
    : listComplaints(input.userId)[0];

  if (!complaint) {
    const grounded = trackingId
      ? `I couldn't find a complaint with the ID ${trackingId}. Could you say the ID again, slowly?`
      : "I don't see any complaint filed yet. Tell me what's wrong and I'll file one for you.";
    return {
      agent: "grievance",
      answer: await phraseAnswer({ grounded, language: input.language }),
      citations: [],
      actions: [],
      language: input.language,
      confidence: 0.5,
      needsHuman: false,
      trace: [{ step: "get_complaint_status", detail: "not found" }],
    };
  }

  const last = complaint.timeline[complaint.timeline.length - 1]!;
  const grounded =
    `Your complaint ${complaint.trackingId} with the ${complaint.department} department is currently "${complaint.status}". ` +
    `Latest update: ${last.note} Is there anything else you'd like to do?`;

  return {
    agent: "grievance",
    answer: await phraseAnswer({ grounded, language: input.language }),
    citations: [],
    actions: [
      {
        type: "none",
        payload: {
          trackingId: complaint.trackingId,
          status: complaint.status,
          timeline: complaint.timeline,
        },
      },
    ],
    language: input.language,
    confidence: 0.9,
    needsHuman: false,
    trace: [{ step: "get_complaint_status", detail: complaint.status }],
  };
}

function daysUntil(iso: string): number {
  return Math.max(1, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));
}
