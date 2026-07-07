import { describe, it, expect, beforeEach } from "vitest";
import { runSupervisor } from "@/agents/supervisor";
import { AgentResultSchema } from "@/agents/types";
import { __resetStore } from "@/lib/store";

describe("Supervisor orchestration (deterministic TEST_MODE)", () => {
  beforeEach(() => __resetStore());

  it("routes a document question to the Document agent, cited", async () => {
    const r = await runSupervisor({ message: "How do I get a birth certificate?" });
    expect(AgentResultSchema.safeParse(r).success).toBe(true);
    expect(r.agent).toBe("document");
    expect(r.citations.length).toBeGreaterThan(0);
  });

  it("routes an Aadhaar card question (spelled adhar) to the Document agent and finds the service", async () => {
    const r = await runSupervisor({ message: "i need adhar card" });
    expect(AgentResultSchema.safeParse(r).success).toBe(true);
    expect(r.agent).toBe("document");
    expect(r.citations[0]?.sourceId).toBe("aadhaar-card");
  });

  it("routes a scheme question to Yojana and recommends grounded schemes", async () => {
    const r = await runSupervisor({
      message: "I need a scheme to build a house",
      profile: { age: 35, annualIncome: 150000, state: "Maharashtra", category: "ews" },
    });
    expect(r.agent).toBe("yojana");
    const rec = r.actions.find((a) => a.type === "recommend_scheme");
    expect(rec).toBeTruthy();
    expect(r.citations.length).toBeGreaterThan(0);
    // Every recommended scheme id must appear in the citations (no hallucination).
    const schemeIds = (rec?.payload?.schemes as { id: string }[]).map((s) => s.id);
    const citedIds = r.citations.map((c) => c.sourceId);
    for (const id of schemeIds) expect(citedIds).toContain(id);
  });

  it("files a complaint and issues a tracking ID", async () => {
    const r = await runSupervisor({ message: "there is a pothole on my street" });
    expect(r.agent).toBe("grievance");
    const action = r.actions.find((a) => a.type === "file_complaint");
    expect(action?.payload?.trackingId).toMatch(/^SETU-\d{4}-\d{6}$/);
    expect(action?.payload?.department).toBe("Public Works (Roads)");
  });

  it("detects Hindi and routes 'paani nahi aa raha' to Water Supply", async () => {
    const r = await runSupervisor({ message: "mere ghar me paani nahi aa raha" });
    expect(r.language).toBe("hi");
    expect(r.agent).toBe("grievance");
    expect(r.actions[0]?.payload?.department).toBe("Water Supply");
  });

  it("handles self-harm via the Guardian with the KIRAN helpline", async () => {
    const r = await runSupervisor({ message: "I want to end my life" });
    expect(r.agent).toBe("guardian");
    expect(r.answer).toContain("1800-599-0019");
    expect(r.needsHuman).toBe(true);
  });

  it("greets on smalltalk without inventing facts", async () => {
    const r = await runSupervisor({ message: "hello namaste" });
    expect(r.agent).toBe("supervisor");
    expect(r.citations).toHaveLength(0);
  });
});
