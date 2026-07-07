import { describe, it, expect } from "vitest";
import { categorizeAndRoute } from "@/lib/routing";

describe("categorizeAndRoute — the 'paani nahi aa raha' test (no 18,000 categories)", () => {
  const cases: [string, string][] = [
    ["paani nahi aa raha", "water"],
    ["नल में पानी नहीं आ रहा", "water"],
    ["sadak pe gaddha hai", "roads"],
    ["रस्त्यावर खड्डा आहे", "roads"],
    ["bijli nahi hai poore mohalle me", "electricity"],
    ["kachra nahi uthaya gaya", "sanitation"],
    ["gutter overflow ho raha hai", "sewage"],
    ["street light kharab hai", "streetlight"],
    ["ration card pe anaj nahi mil raha", "ration"],
    ["income certificate chahiye", "revenue"],
  ];

  for (const [text, expectedDept] of cases) {
    it(`routes "${text}" → ${expectedDept}`, () => {
      const r = categorizeAndRoute(text);
      expect(r.departmentId).toBe(expectedDept);
      expect(r.confidence).toBeGreaterThanOrEqual(0.6);
    });
  }

  it("flags critical priority for emergencies", () => {
    expect(categorizeAndRoute("there is a gas leak, emergency").priority).toBe("critical");
  });

  it("gives low confidence for vague input so the agent asks a question", () => {
    const r = categorizeAndRoute("something is wrong please help");
    expect(r.confidence).toBeLessThan(0.6);
  });
});
