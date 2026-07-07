/**
 * Deterministic complaint categorization + department routing (claude.md §7).
 * The citizen NEVER picks a category. Free speech (any language, incl. Hinglish
 * and Devanagari) maps to one of ~15 departments with a confidence score. If
 * confidence < 0.6 the Grievance agent asks one clarifying question.
 *
 * This is keyword-first (fast, offline, testable). When Groq is live, the agent
 * may refine the department, but this function is the deterministic backstop and
 * the thing the unit tests assert against.
 */

export interface Department {
  id: string;
  name: string;
  slaDays: number;
}

export const DEPARTMENTS: Department[] = [
  { id: "water", name: "Water Supply", slaDays: 3 },
  { id: "electricity", name: "Electricity", slaDays: 2 },
  { id: "roads", name: "Public Works (Roads)", slaDays: 7 },
  { id: "sanitation", name: "Sanitation & Waste", slaDays: 3 },
  { id: "sewage", name: "Sewage & Drainage", slaDays: 4 },
  { id: "streetlight", name: "Street Lighting", slaDays: 5 },
  { id: "health", name: "Public Health", slaDays: 3 },
  { id: "ration", name: "Food & Civil Supplies (Ration)", slaDays: 7 },
  { id: "revenue", name: "Revenue & Certificates", slaDays: 10 },
  { id: "police", name: "Police & Safety", slaDays: 1 },
  { id: "transport", name: "Transport (RTO)", slaDays: 10 },
  { id: "education", name: "Education", slaDays: 14 },
  { id: "housing", name: "Housing & Urban Development", slaDays: 15 },
  { id: "pension", name: "Social Welfare & Pension", slaDays: 21 },
  { id: "other", name: "General Administration", slaDays: 15 },
];

// Multilingual keyword bank per department (Latin + Devanagari + Hinglish).
const KEYWORDS: Record<string, string[]> = {
  water: ["paani", "pani", "water", "पानी", "nal", "नल", "tap", "supply", "leak", "पाणी"],
  electricity: ["bijli", "बिजली", "electric", "power", "current", "light nahi", "transformer", "meter", "वीज"],
  roads: ["sadak", "sad ak", "road", "रास्ता", "रस्ता", "gaddha", "गड्ढा", "pothole", "khadda", "खड्डा", "footpath"],
  sanitation: ["kachra", "कचरा", "garbage", "waste", "safai", "सफाई", "dustbin", "trash", "कचरा उचलला नाही"],
  sewage: ["gutter", "नाली", "naali", "sewage", "drain", "drainage", "sewer", "गटार", "overflow"],
  streetlight: ["streetlight", "street light", "khamba", "खांब", "lamp post", "roshni", "रोशनी", "andhera", "अंधेरा"],
  health: ["hospital", "अस्पताल", "clinic", "doctor", "dawai", "दवाई", "dengue", "malaria", "बुखार", "bimari"],
  ration: ["ration", "राशन", "pds", "kerosene", "anaj", "अनाज", "fair price", " राशन कार्ड नहीं"],
  revenue: ["certificate", "प्रमाणपत्र", "praman patra", "income certificate", "caste", "जाति", "domicile", "mutation", "jameen", "जमीन"],
  police: ["police", "पुलिस", "theft", "chori", "चोरी", "harassment", "safety", "fir", "crime", "गुंडागर्दी"],
  transport: ["licence", "license", "लाइसेंस", "rto", "bus", "auto", "permit", "driving", "vehicle", "registration"],
  education: ["school", "स्कूल", "scholarship", "छात्रवृत्ति", "teacher", "admission", "fees", "college", "किताब"],
  housing: ["ghar", "घर", "house", "awas", "आवास", "slum", "makan", "मकान", "colony", "encroachment"],
  pension: ["pension", "पेंशन", "vidhwa", "विधवा", "widow", "old age", "budhapa", "बुढ़ापा", "disability pension", "divyang"],
};

export interface RoutingResult {
  departmentId: string;
  department: string;
  category: string;
  priority: "low" | "medium" | "high" | "critical";
  confidence: number;
  matched: string[];
}

const CRITICAL_HINTS = ["fire", "आग", "aag", "gas leak", "flood", "बाढ़", "electrocution", "जान", "danger", "emergency", "collapse"];
const HIGH_HINTS = ["days", "din se", "दिन से", "week", "hafte", "sewage", "overflow", "no water", "paani nahi"];

function departmentById(id: string): Department {
  return DEPARTMENTS.find((d) => d.id === id) ?? DEPARTMENTS[DEPARTMENTS.length - 1]!;
}

export function categorizeAndRoute(text: string): RoutingResult {
  const t = text.toLowerCase();
  let bestId = "other";
  let bestScore = 0;
  let bestMatches: string[] = [];

  for (const [id, words] of Object.entries(KEYWORDS)) {
    const matches = words.filter((w) => t.includes(w.toLowerCase()));
    if (matches.length > bestScore) {
      bestScore = matches.length;
      bestId = id;
      bestMatches = matches;
    }
  }

  const dept = departmentById(bestId);
  // Confidence: 1 match => 0.62, 2 => 0.78, 3+ => 0.9. No match => 0.3.
  const confidence =
    bestScore === 0 ? 0.3 : Math.min(0.9, 0.46 + bestScore * 0.16);

  let priority: RoutingResult["priority"] = "medium";
  if (CRITICAL_HINTS.some((h) => t.includes(h))) priority = "critical";
  else if (HIGH_HINTS.some((h) => t.includes(h))) priority = "high";
  else if (bestScore === 0) priority = "low";

  return {
    departmentId: dept.id,
    department: dept.name,
    category: dept.name,
    priority,
    confidence,
    matched: bestMatches,
  };
}

export function slaFor(departmentId: string): number {
  return departmentById(departmentId).slaDays;
}
