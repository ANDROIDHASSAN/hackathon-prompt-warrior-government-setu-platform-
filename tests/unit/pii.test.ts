import { describe, it, expect } from "vitest";
import { redactPII, redactWithReport, containsPII, hashValue } from "@/lib/pii";

describe("PII redaction + hashing (DPDP posture)", () => {
  it("redacts Aadhaar numbers", () => {
    const r = redactWithReport("my aadhaar is 1234 5678 9012");
    expect(r.text).not.toMatch(/1234 5678 9012/);
    expect(r.found).toContain("aadhaar");
  });

  it("redacts Indian phone numbers", () => {
    expect(redactPII("call 9876543210")).toMatch(/PHONE_REDACTED/);
    expect(redactPII("call +91 9876543210")).toMatch(/PHONE_REDACTED/);
  });

  it("redacts emails", () => {
    expect(redactPII("write to me@example.com")).toMatch(/EMAIL_REDACTED/);
  });

  it("leaves clean text unchanged", () => {
    const clean = "there is no water in my area since morning";
    expect(redactPII(clean)).toBe(clean);
    expect(containsPII(clean)).toBe(false);
  });

  it("hashes deterministically and irreversibly", () => {
    const h1 = hashValue("9876543210");
    const h2 = hashValue("9876543210");
    expect(h1).toBe(h2);
    expect(h1).not.toContain("9876543210");
    expect(h1).toHaveLength(64);
  });
});
