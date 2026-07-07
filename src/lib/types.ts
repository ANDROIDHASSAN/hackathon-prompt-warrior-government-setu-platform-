/** Shared domain types used across agents, lib, API and UI. */
import { z } from "zod";

export const GenderSchema = z.enum(["male", "female", "other", "unspecified"]);
export type Gender = z.infer<typeof GenderSchema>;

export const CategorySchema = z.enum([
  "general",
  "obc",
  "sc",
  "st",
  "ews",
  "unspecified",
]);
export type SocialCategory = z.infer<typeof CategorySchema>;

export const UserProfileSchema = z.object({
  age: z.number().int().min(0).max(120).optional(),
  gender: GenderSchema.optional(),
  annualIncome: z.number().min(0).optional(),
  occupation: z.string().optional(),
  state: z.string().optional(),
  district: z.string().optional(),
  category: CategorySchema.optional(),
  disabilities: z.array(z.string()).optional(),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

export const SchemeEligibilitySchema = z.object({
  minAge: z.number().optional(),
  maxAge: z.number().optional(),
  maxIncome: z.number().optional(),
  gender: z.array(z.string()).optional(),
  occupation: z.array(z.string()).optional(),
  states: z.array(z.string()).optional(),
  categories: z.array(z.string()).optional(),
});
export type SchemeEligibility = z.infer<typeof SchemeEligibilitySchema>;

export const SchemeSchema = z.object({
  schemeId: z.string(),
  name: z.string(),
  ministry: z.string().optional(),
  level: z.enum(["central", "state"]),
  state: z.string().nullable().optional(),
  category: z.string(),
  summary: z.string(),
  benefits: z.string(),
  eligibility: SchemeEligibilitySchema,
  documentsRequired: z.array(z.string()).default([]),
  applyUrl: z.string(),
  sourceUrl: z.string(),
  lang: z.string().default("en"),
});
export type Scheme = z.infer<typeof SchemeSchema>;

export const ServiceSchema = z.object({
  serviceId: z.string(),
  name: z.string(),
  department: z.string(),
  documentsRequired: z.array(
    z.object({ name: z.string(), viaDigiLocker: z.boolean() }),
  ),
  steps: z.array(z.string()),
  officialUrl: z.string(),
  sla: z.number(),
});
export type Service = z.infer<typeof ServiceSchema>;

export type ComplaintStatus =
  | "filed"
  | "acknowledged"
  | "in_progress"
  | "resolved"
  | "escalated";

export interface Complaint {
  trackingId: string;
  userId?: string;
  rawText: string;
  department: string;
  category: string;
  priority: "low" | "medium" | "high" | "critical";
  severityFromVision?: string;
  mediaUrl?: string;
  geo?: { lat: number; lng: number };
  address?: string;
  status: ComplaintStatus;
  slaDueAt: string;
  timeline: { status: string; note: string; at: string }[];
  language: string;
  createdAt: string;
  updatedAt: string;
  nagarSevakName?: string;
  nagarSevakPhone?: string;
  nagarSevakMessage?: string;
  nagarSevakMessageStatus?: "sent" | "failed" | "not_applicable";
}
