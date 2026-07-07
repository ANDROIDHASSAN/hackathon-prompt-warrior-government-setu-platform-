import { describe, it, expect } from "vitest";
import { getSchemes, getServices } from "@/lib/corpus";
import { SchemeSchema, ServiceSchema } from "@/lib/types";

describe("Corpus integrity", () => {
  it("loads a substantial scheme corpus, all schema-valid", () => {
    const schemes = getSchemes();
    expect(schemes.length).toBeGreaterThanOrEqual(26);
    for (const s of schemes) {
      const { embedding: _e, ...rest } = s;
      expect(SchemeSchema.safeParse(rest).success).toBe(true);
    }
  });

  it("has unique scheme ids", () => {
    const ids = getSchemes().map((s) => s.schemeId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every scheme carries a source URL for citations", () => {
    for (const s of getSchemes()) expect(s.sourceUrl).toMatch(/^https?:\/\//);
  });

  it("loads services, all schema-valid", () => {
    const services = getServices();
    expect(services.length).toBeGreaterThanOrEqual(10);
    for (const s of services) expect(ServiceSchema.safeParse(s).success).toBe(true);
  });
});
