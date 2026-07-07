/** Document agent — requirements checklist + DigiLocker fetch (spec §6.3). */
import { findService } from "@/lib/corpus";
import { phraseAnswer } from "@/lib/groq";
import { capabilities, env } from "@/lib/env";
import { type AgentResult, type AgentInput } from "./types";

export interface DigiLockerDoc {
  docType: string;
  status: "fetched" | "manual";
  sandbox: boolean;
}

/** Sandbox/mocked DigiLocker fetch — clearly labelled sandbox:true (spec §6.3). */
export function digilockerFetch(docType: string): DigiLockerDoc {
  return {
    docType,
    status: capabilities.digilocker ? "fetched" : "manual",
    sandbox: env.digilockerSandbox || !capabilities.digilocker,
  };
}

export async function runDocument(input: AgentInput): Promise<AgentResult> {
  const service = findService(input.message);

  if (!service) {
    const grounded =
      "I can help with documents for services like a birth certificate, ration card, income or caste certificate, driving licence, or voter ID. Which one do you need?";
    return {
      agent: "document",
      answer: await phraseAnswer({ grounded, language: input.language }),
      citations: [],
      actions: [],
      language: input.language,
      confidence: 0.4,
      needsHuman: false,
      trace: [{ step: "get_document_requirements", detail: "no matching service" }],
    };
  }

  const viaDigi = service.documentsRequired.filter((d) => d.viaDigiLocker);
  const manual = service.documentsRequired.filter((d) => !d.viaDigiLocker);
  const fetched = viaDigi.map((d) => digilockerFetch(d.name));

  const grounded =
    `For a ${service.name}, you need: ${service.documentsRequired
      .map((d) => d.name)
      .join(", ")}. ` +
    (viaDigi.length > 0
      ? `SETU can pull ${viaDigi.length} of these from DigiLocker; you'll need to arrange ${manual.length} yourself. `
      : "") +
    `The usual processing time is about ${service.sla} days. Shall I read out the steps?`;

  return {
    agent: "document",
    answer: await phraseAnswer({ grounded, language: input.language }),
    citations: [
      {
        sourceId: service.serviceId,
        title: `${service.name} — official portal`,
        url: service.officialUrl,
        snippet: `Documents and steps for ${service.name}, ${service.department}.`,
      },
    ],
    actions: [
      {
        type: "fetch_document",
        payload: {
          serviceId: service.serviceId,
          checklist: service.documentsRequired,
          steps: service.steps,
          sla: service.sla,
          digilocker: fetched,
        },
      },
    ],
    language: input.language,
    confidence: 0.88,
    needsHuman: false,
    trace: [
      { step: "get_document_requirements", detail: `matched ${service.serviceId}` },
      { step: "digilocker_fetch", detail: `${fetched.length} docs, sandbox-labelled` },
    ],
  };
}
