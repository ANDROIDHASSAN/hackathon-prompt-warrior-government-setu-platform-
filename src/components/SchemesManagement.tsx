"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, Search, RefreshCw, X, Sparkles, BookOpen, 
  MapPin, Check, FileText, Globe, DollarSign 
} from "lucide-react";
import type { Scheme } from "@/lib/types";

export function SchemesManagement() {
  const [schemes, setSchemes] = useState<Scheme[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Form states
  const [schemeId, setSchemeId] = useState("");
  const [name, setName] = useState("");
  const [ministry, setMinistry] = useState("");
  const [level, setLevel] = useState<"central" | "state">("central");
  const [state, setState] = useState("");
  const [category, setCategory] = useState("");
  const [summary, setSummary] = useState("");
  const [benefits, setBenefits] = useState("");
  
  // Eligibility criteria states
  const [minAge, setMinAge] = useState("");
  const [maxAge, setMaxAge] = useState("");
  const [maxIncome, setMaxIncome] = useState("");
  const [gender, setGender] = useState("");
  const [occupation, setOccupation] = useState("");
  const [statesList, setStatesList] = useState("");
  const [categoriesList, setCategoriesList] = useState("");
  
  const [documentsRequired, setDocumentsRequired] = useState("");
  const [applyUrl, setApplyUrl] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");

  async function loadSchemes() {
    setLoading(true);
    try {
      const res = await fetch("/api/schemes/search");
      if (res.ok) {
        const data = await res.json();
        // search returns { results: { scheme: Scheme }[] }
        const mapped = data.results.map((r: any) => r.scheme);
        setSchemes(mapped);
      }
    } catch {
      console.error("Failed to load schemes");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadSchemes();
  }, []);

  const filtered = schemes.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.schemeId.toLowerCase().includes(searchQuery.toLowerCase())
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);

    if (!schemeId || !name || !category || !summary || !benefits || !applyUrl || !sourceUrl) {
      setError("Please fill in all required fields.");
      setSubmitting(false);
      return;
    }

    const payload = {
      schemeId: schemeId.trim().toLowerCase().replace(/\s+/g, "-"),
      name: name.trim(),
      ministry: ministry.trim() || undefined,
      level,
      state: level === "state" ? state.trim() : null,
      category: category.trim(),
      summary: summary.trim(),
      benefits: benefits.trim(),
      eligibility: {
        minAge: minAge ? Number(minAge) : undefined,
        maxAge: maxAge ? Number(maxAge) : undefined,
        maxIncome: maxIncome ? Number(maxIncome) : undefined,
        gender: gender ? gender.split(",").map(x => x.trim()) : undefined,
        occupation: occupation ? occupation.split(",").map(x => x.trim()) : undefined,
        states: statesList ? statesList.split(",").map(x => x.trim()) : undefined,
        categories: categoriesList ? categoriesList.split(",").map(x => x.trim()) : undefined,
      },
      documentsRequired: documentsRequired
        ? documentsRequired.split(",").map(x => x.trim()).filter(Boolean)
        : [],
      applyUrl: applyUrl.trim(),
      sourceUrl: sourceUrl.trim(),
      lang: "en",
    };

    try {
      const res = await fetch("/api/admin/schemes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setSuccess("Scheme created successfully and indexed for RAG!");
        // Reset form
        setSchemeId("");
        setName("");
        setMinistry("");
        setState("");
        setCategory("");
        setSummary("");
        setBenefits("");
        setMinAge("");
        setMaxAge("");
        setMaxIncome("");
        setGender("");
        setOccupation("");
        setStatesList("");
        setCategoriesList("");
        setDocumentsRequired("");
        setApplyUrl("");
        setSourceUrl("");
        
        // Refresh catalog
        await loadSchemes();
        setTimeout(() => {
          setShowModal(false);
          setSuccess("");
        }, 1500);
      } else {
        const errorData = await res.json();
        setError(errorData.error || "Failed to create scheme. Verify inputs.");
      }
    } catch {
      setError("An unexpected network error occurred.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-6 space-y-6">
      {/* Top action header */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white p-4 rounded-xl border border-[var(--border)] shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--muted)]" />
          <input
            type="text"
            placeholder="Search schemes by name, category, or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-[var(--border)] rounded-lg text-sm bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--ashoka)]"
          />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="md" onClick={loadSchemes} disabled={loading} className="min-h-[38px] px-3">
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
          <Button
            size="md"
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1.5 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white border-none min-h-[38px] px-4 font-semibold"
          >
            <Plus className="h-4 w-4" /> Add New Scheme
          </Button>
        </div>
      </div>

      {/* Schemes Grid */}
      {loading && schemes.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-slate-400">
          <RefreshCw className="h-8 w-8 animate-spin text-[var(--ashoka)] mb-2" />
          <p className="text-sm">Loading Scheme Catalog...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.length === 0 ? (
            <div className="col-span-full bg-slate-50 border border-dashed border-slate-200 rounded-xl p-12 text-center text-[var(--muted)]">
              No matching schemes found in the catalog.
            </div>
          ) : (
            filtered.map((s) => (
              <Card key={s.schemeId} className="p-5 border border-slate-100 bg-white hover:shadow-md transition-shadow relative flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-bold text-slate-800 text-lg leading-tight">{s.name}</h3>
                    <Badge tone={s.level === "central" ? "green" : "neutral"} className="whitespace-nowrap uppercase tracking-wider text-[10px] font-bold">
                      {s.level === "central" ? "Central" : s.state}
                    </Badge>
                  </div>
                  <p className="text-xs text-[var(--muted)] mt-1 mb-2">
                    ID: <span className="font-mono font-bold bg-slate-100 px-1 py-0.5 rounded text-[var(--ink)]">{s.schemeId}</span> &middot; {s.ministry || "No Ministry"}
                  </p>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-2.5">Category</p>
                  <span className="inline-block text-xs font-bold text-[var(--ashoka)] bg-indigo-50 border border-indigo-100 rounded-full px-2.5 py-0.5 mt-1">
                    {s.category}
                  </span>
                  
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-4">Summary</p>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-3 leading-relaxed">{s.summary}</p>

                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-4">Benefits</p>
                  <p className="text-xs text-slate-700 font-medium mt-1 leading-relaxed">{s.benefits}</p>
                </div>

                <div className="border-t border-slate-100 pt-4 mt-5 flex items-center justify-between text-[11px] text-[var(--muted)]">
                  <a href={s.sourceUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-[var(--ashoka)] hover:underline font-semibold">
                    <Globe className="h-3 w-3" /> Official Site
                  </a>
                  <span className="font-bold text-slate-400">Indexed ✓</span>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Add Scheme Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl border border-[var(--border)] shadow-2xl w-full max-w-[800px] my-8 animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4 bg-slate-50">
              <div className="flex items-center gap-2">
                <div className="bg-amber-100 p-2 rounded-full text-amber-700">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-lg leading-none">Register New Scheme</h3>
                  <p className="text-xs text-[var(--muted)] mt-1">Adds scheme to database, generates embeddings & enables immediate voice query RAG.</p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 hover:bg-slate-200 rounded-full text-slate-400 hover:text-slate-600 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Content / Form */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* Primary Identity Section */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider border-b pb-1">1. Scheme Identity</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                      Scheme ID (slug) <span className="text-rose-500">*</span>
                    </label>
                    <Input
                      placeholder="e.g. housing-pmay-rural"
                      value={schemeId}
                      onChange={(e) => setSchemeId(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">
                      Scheme Name <span className="text-rose-500">*</span>
                    </label>
                    <Input
                      placeholder="e.g. Pradhan Mantri Awas Yojana"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">
                      Ministry/Department
                    </label>
                    <Input
                      placeholder="e.g. Ministry of Rural Development"
                      value={ministry}
                      onChange={(e) => setMinistry(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">
                      Category <span className="text-rose-500">*</span>
                    </label>
                    <Input
                      placeholder="e.g. Housing, Agriculture, Education"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">
                      Level <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={level}
                      onChange={(e) => setLevel(e.target.value as any)}
                      className="w-full min-h-[40px] px-3 border border-[var(--border)] rounded-lg bg-slate-50 focus:bg-white text-sm"
                    >
                      <option value="central">Central</option>
                      <option value="state">State</option>
                    </select>
                  </div>
                  {level === "state" && (
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">
                        Target State <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        placeholder="e.g. Uttar Pradesh, Maharashtra"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        required
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Descriptions */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider border-b pb-1">2. Description & Benefits</h4>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5 text-slate-500" /> Summary <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      placeholder="Summarize the scheme objectives in 2-3 sentences. This summary is used for speech answers."
                      value={summary}
                      onChange={(e) => setSummary(e.target.value)}
                      className="w-full min-h-[70px] p-3 border border-[var(--border)] rounded-lg text-sm"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                      <DollarSign className="h-3.5 w-3.5 text-slate-500" /> Benefits Details <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      placeholder="Detail the financial or physical benefit (e.g. ₹1.2 Lakh subsidy, 100% tuition refund)."
                      value={benefits}
                      onChange={(e) => setBenefits(e.target.value)}
                      className="w-full min-h-[70px] p-3 border border-[var(--border)] rounded-lg text-sm"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Eligibility Criteria */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider border-b pb-1">3. Eligibility Criteria Rules</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Min Age (Years)</label>
                    <Input
                      type="number"
                      placeholder="No limit"
                      value={minAge}
                      onChange={(e) => setMinAge(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Max Age (Years)</label>
                    <Input
                      type="number"
                      placeholder="No limit"
                      value={maxAge}
                      onChange={(e) => setMaxAge(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Max Annual Income (₹)</label>
                    <Input
                      type="number"
                      placeholder="No limit"
                      value={maxIncome}
                      onChange={(e) => setMaxIncome(e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Genders (comma-separated)</label>
                    <Input
                      placeholder="e.g. male, female, other"
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Occupations (comma-separated)</label>
                    <Input
                      placeholder="e.g. Farmer, Student, Artisan"
                      value={occupation}
                      onChange={(e) => setOccupation(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Eligible States (comma-separated)</label>
                    <Input
                      placeholder="e.g. Uttar Pradesh, Bihar, Maharashtra"
                      value={statesList}
                      onChange={(e) => setStatesList(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700">Social Categories (comma-separated)</label>
                    <Input
                      placeholder="e.g. general, obc, sc, st, ews"
                      value={categoriesList}
                      onChange={(e) => setCategoriesList(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Supporting details & URLs */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider border-b pb-1">4. Verification & Linkage</h4>
                <div className="space-y-3">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                      <FileText className="h-3.5 w-3.5 text-slate-500" /> Documents Required (comma-separated)
                    </label>
                    <Input
                      placeholder="e.g. Aadhaar Card, Income Certificate, Caste Certificate"
                      value={documentsRequired}
                      onChange={(e) => setDocumentsRequired(e.target.value)}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">
                        Application URL <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        type="url"
                        placeholder="e.g. https://pmayg.nic.in"
                        value={applyUrl}
                        onChange={(e) => setApplyUrl(e.target.value)}
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700">
                        Official Info Source URL <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        type="url"
                        placeholder="e.g. https://india.gov.in"
                        value={sourceUrl}
                        onChange={(e) => setSourceUrl(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>

              {error && <p className="text-sm font-semibold text-rose-500">{error}</p>}
              {success && (
                <p className="text-sm font-semibold text-emerald-600 flex items-center gap-1">
                  <Check className="h-4 w-4" /> {success}
                </p>
              )}
            </form>

            {/* Modal Footer */}
            <div className="border-t border-[var(--border)] px-6 py-4 bg-slate-50 flex justify-end gap-2">
              <Button
                variant="outline"
                size="md"
                onClick={() => setShowModal(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                size="md"
                onClick={handleSubmit}
                disabled={submitting}
                className="bg-amber-600 hover:bg-amber-700 text-white border-none font-semibold min-w-[120px]"
              >
                {submitting ? "Processing..." : "Publish Scheme"}
              </Button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
