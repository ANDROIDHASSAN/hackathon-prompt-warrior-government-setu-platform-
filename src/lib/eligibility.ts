/**
 * DETERMINISTIC eligibility engine (claude.md §7, §16).
 * The LLM never decides eligibility — this pure function does. Given a scheme's
 * machine-readable rules and a citizen profile, it returns a boolean + the exact
 * reasons, so answers are auditable and never hallucinated.
 */
import type { Scheme, UserProfile } from "./types";

export interface EligibilityResult {
  eligible: boolean;
  reasons: string[]; // human-readable, in English; translated downstream
  unknowns: string[]; // profile fields that were missing to fully decide
}

function norm(s: string): string {
  return s.trim().toLowerCase();
}

export function checkEligibility(
  scheme: Scheme,
  profile: UserProfile,
): EligibilityResult {
  const e = scheme.eligibility;
  const reasons: string[] = [];
  const unknowns: string[] = [];
  let eligible = true;

  // Age.
  if (e.minAge !== undefined || e.maxAge !== undefined) {
    if (profile.age === undefined) {
      unknowns.push("age");
    } else {
      if (e.minAge !== undefined && profile.age < e.minAge) {
        eligible = false;
        reasons.push(`Requires minimum age ${e.minAge}; you are ${profile.age}.`);
      }
      if (e.maxAge !== undefined && profile.age > e.maxAge) {
        eligible = false;
        reasons.push(`Requires maximum age ${e.maxAge}; you are ${profile.age}.`);
      }
    }
  }

  // Income ceiling.
  if (e.maxIncome !== undefined) {
    if (profile.annualIncome === undefined) {
      unknowns.push("annualIncome");
    } else if (profile.annualIncome > e.maxIncome) {
      eligible = false;
      reasons.push(
        `Annual income must be at most ₹${e.maxIncome.toLocaleString("en-IN")}.`,
      );
    }
  }

  // Gender.
  if (e.gender && e.gender.length > 0) {
    if (!profile.gender || profile.gender === "unspecified") {
      unknowns.push("gender");
    } else if (!e.gender.map(norm).includes(norm(profile.gender))) {
      eligible = false;
      reasons.push(`Available for: ${e.gender.join(", ")}.`);
    }
  }

  // Occupation (any-match).
  if (e.occupation && e.occupation.length > 0) {
    if (!profile.occupation) {
      unknowns.push("occupation");
    } else {
      const occ = norm(profile.occupation);
      const match = e.occupation.some(
        (o) => occ.includes(norm(o)) || norm(o).includes(occ),
      );
      if (!match) {
        eligible = false;
        reasons.push(`For occupations: ${e.occupation.join(", ")}.`);
      }
    }
  }

  // State (central schemes have no state restriction).
  if (e.states && e.states.length > 0) {
    if (!profile.state) {
      unknowns.push("state");
    } else if (!e.states.map(norm).includes(norm(profile.state))) {
      eligible = false;
      reasons.push(`Available in: ${e.states.join(", ")}.`);
    }
  }

  // Social category.
  if (e.categories && e.categories.length > 0) {
    if (!profile.category || profile.category === "unspecified") {
      unknowns.push("category");
    } else if (!e.categories.map(norm).includes(norm(profile.category))) {
      eligible = false;
      reasons.push(`For categories: ${e.categories.join(", ").toUpperCase()}.`);
    }
  }

  if (eligible && reasons.length === 0) {
    reasons.push("You meet all listed criteria for this scheme.");
  }

  return { eligible, reasons, unknowns };
}

/** Fit score in [0,1] for ranking (eligibility first, then completeness of match). */
export function fitScore(result: EligibilityResult): number {
  if (!result.eligible) return 0.15;
  const penalty = Math.min(result.unknowns.length * 0.1, 0.4);
  return Math.max(0.6, 1 - penalty);
}
