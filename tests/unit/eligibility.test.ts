import { describe, it, expect } from "vitest";
import { checkEligibility } from "@/lib/eligibility";
import type { Scheme, UserProfile } from "@/lib/types";

function scheme(eligibility: Scheme["eligibility"]): Scheme {
  return {
    schemeId: "test",
    name: "Test Scheme",
    level: "central",
    category: "Test",
    summary: "s",
    benefits: "b",
    eligibility,
    documentsRequired: [],
    applyUrl: "https://example.gov.in",
    sourceUrl: "https://example.gov.in",
    lang: "en",
  };
}

describe("checkEligibility — deterministic truth table", () => {
  it("passes when all criteria met", () => {
    const s = scheme({ minAge: 18, maxAge: 40, maxIncome: 200000, gender: ["female"] });
    const p: UserProfile = { age: 30, annualIncome: 100000, gender: "female" };
    const r = checkEligibility(s, p);
    expect(r.eligible).toBe(true);
    expect(r.unknowns).toHaveLength(0);
  });

  it("fails on age below minimum", () => {
    const r = checkEligibility(scheme({ minAge: 60 }), { age: 45 });
    expect(r.eligible).toBe(false);
    expect(r.reasons.join(" ")).toMatch(/minimum age 60/);
  });

  it("fails on income above ceiling", () => {
    const r = checkEligibility(scheme({ maxIncome: 100000 }), { annualIncome: 500000 });
    expect(r.eligible).toBe(false);
    expect(r.reasons.join(" ")).toMatch(/income/i);
  });

  it("fails on gender mismatch", () => {
    const r = checkEligibility(scheme({ gender: ["female"] }), { gender: "male" });
    expect(r.eligible).toBe(false);
  });

  it("reports unknowns instead of failing when profile is incomplete", () => {
    const r = checkEligibility(scheme({ minAge: 18, maxIncome: 100000 }), {});
    expect(r.eligible).toBe(true); // not disqualified, just unknown
    expect(r.unknowns).toContain("age");
    expect(r.unknowns).toContain("annualIncome");
  });

  it("matches occupation loosely", () => {
    const r = checkEligibility(scheme({ occupation: ["farmer"] }), { occupation: "small farmer" });
    expect(r.eligible).toBe(true);
  });

  it("respects state restriction", () => {
    const s = scheme({ states: ["Maharashtra"] });
    expect(checkEligibility(s, { state: "Maharashtra" }).eligible).toBe(true);
    expect(checkEligibility(s, { state: "Kerala" }).eligible).toBe(false);
  });

  it("matches social category case-insensitively", () => {
    const r = checkEligibility(scheme({ categories: ["sc", "st"] }), { category: "sc" });
    expect(r.eligible).toBe(true);
  });
});
