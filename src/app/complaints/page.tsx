"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "@/components/ComplaintViews";
import { listComplaints } from "@/lib/client";
import { useSession } from "@/store/session";
import { t } from "@/lib/i18n";
import type { Complaint } from "@/lib/types";
import { useVoice } from "@/hooks/useVoice";
import {
  Mic,
  MicOff,
  Image as ImageIcon,
  MapPin,
  Loader2,
  CheckCircle2,
  X,
  UploadCloud,
  ArrowRight,
  Clipboard,
  Map,
  Plus
} from "lucide-react";
import GrievanceMap from "@/components/GrievanceMap";

export default function ComplaintsPage() {
  const { lang, userId } = useSession();
  const router = useRouter();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [trackId, setTrackId] = useState("");
  const [loading, setLoading] = useState(true);

  // Form states
  const [showForm, setShowForm] = useState(false);
  const [text, setText] = useState("");
  const [address, setAddress] = useState("");
  const [lat, setLat] = useState<number | "">("");
  const [lng, setLng] = useState<number | "">("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successId, setSuccessId] = useState("");
  const [copied, setCopied] = useState(false);

  // Voice Speech states
  const { listening, start: startVoice, stop: stopVoice } = useVoice({
    lang,
    onFinal: (transcript) => {
      setText((prev) => (prev ? prev + " " + transcript : transcript));
    },
    onError: (err) => {
      console.error("Voice input error:", err);
      alert("Microphone or network error occurred during speech input.");
    }
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listComplaints(userId !== "guest" ? userId : undefined)
      .then(setComplaints)
      .catch(() => setComplaints([]))
      .finally(() => setLoading(false));
  }, [userId]);

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLat(position.coords.latitude);
        setLng(position.coords.longitude);
      },
      (error) => {
        console.error("Error getting location:", error);
        alert("Failed to retrieve your location. Please enter coordinates manually.");
      }
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error("Upload failed");
      const data = (await res.json()) as { url: string };
      setMediaUrl(data.url);
    } catch (error) {
      console.error("Error uploading file:", error);
      alert("Failed to upload image. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) {
      alert("Please provide details of your complaint.");
      return;
    }
    setSubmitting(true);
    try {
      const geoObj = lat !== "" && lng !== "" ? { lat: Number(lat), lng: Number(lng) } : undefined;
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          media: mediaUrl || undefined,
          address: address || undefined,
          geo: geoObj,
          language: lang,
          userId: userId !== "guest" ? userId : undefined,
        }),
      });
      if (!res.ok) throw new Error("Failed to file complaint");
      const data = (await res.json()) as { complaint: Complaint };

      setComplaints((prev) => [data.complaint, ...prev]);
      setSuccessId(data.complaint.trackingId);

      // Reset
      setText("");
      setAddress("");
      setLat("");
      setLng("");
      setMediaUrl("");
    } catch (error) {
      console.error("Error filing complaint:", error);
      alert("Failed to submit grievance. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const copyToClipboard = () => {
    if (!successId) return;
    navigator.clipboard.writeText(successId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-[720px] px-4 py-6">
      {/* Success Notification Banner */}
      {successId && (
        <Card className="mb-6 border-l-4 border-l-[var(--green)] bg-emerald-50/30 p-6 flex flex-col items-center text-center animate-in fade-in slide-in-from-top-4 duration-200">
          <div className="bg-emerald-100 p-2.5 rounded-full text-[var(--green)]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-800 mt-3">Grievance Submitted Successfully!</h2>
          <p className="text-sm text-[var(--muted)] mt-1">Your complaint has been received and routed. Write down your tracking ID:</p>
          <div className="mt-4 flex items-center gap-2 bg-white px-4 py-2 rounded-lg border border-[var(--border)] shadow-sm font-mono text-lg font-bold text-[var(--ashoka)] select-all">
            {successId}
            <button
              onClick={copyToClipboard}
              className="p-1 hover:bg-slate-50 rounded text-slate-400 hover:text-[var(--ashoka)] transition-colors"
              title="Copy ID"
            >
              {copied ? <span className="text-xs font-sans text-[var(--green)]">Copied</span> : <Clipboard className="h-4 w-4" />}
            </button>
          </div>
          <div className="mt-5 flex gap-3">
            <Button size="md" variant="outline" onClick={() => setSuccessId("")}>
              File Another Grievance
            </Button>
            <Button size="md" onClick={() => router.push(`/complaints/${successId}`)}>
              Track Grievance <ArrowRight className="ml-1 h-4 w-4" />
            </Button>
          </div>
        </Card>
      )}

      {/* Main Header & Form Toggle */}
      <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--ashoka)]">{t(lang, "complaints.title")}</h1>
          <p className="text-xs text-[var(--muted)] mt-0.5">Register, track and monitor public service grievances</p>
        </div>
        {!showForm && (
          <Button
            size="md"
            onClick={() => setShowForm(true)}
            className="flex items-center gap-1.5 bg-gradient-to-r from-[var(--saffron-strong)] to-[var(--saffron)] hover:from-[var(--saffron-strong)] hover:to-[var(--saffron-strong)] text-white border-none shadow-sm"
          >
            <Plus className="h-4 w-4" />
            File a Grievance
          </Button>
        )}
      </div>

      {showForm ? (
        /* Grievance Submission Form */
        <Card className="mt-6 border-t-4 border-t-[var(--saffron)] p-6 shadow-md relative animate-in fade-in zoom-in-95 duration-200">
          <button
            onClick={() => setShowForm(false)}
            className="absolute top-4 right-4 text-[var(--muted)] hover:text-black hover:bg-slate-50 p-1.5 rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>

          <h2 className="text-lg font-bold text-[var(--ink)] mb-4">Grievance Registration / शिकायत पंजीकरण</h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Description TextArea */}
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-sm font-bold text-slate-700">
                  Complaint Details / शिकायत का विवरण <span className="text-red-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={listening ? stopVoice : startVoice}
                  className={`flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border transition-all duration-200 font-semibold ${
                    listening
                      ? "bg-red-50 text-red-600 border-red-200 animate-pulse"
                      : "bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
                  }`}
                >
                  {listening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                  {listening ? "Stop Voice Typing" : "Voice Input (बोल कर लिखें)"}
                </button>
              </div>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Describe your grievance here (e.g. broken streetlight, drainage issues, etc.) in your language..."
                className="w-full min-h-[120px] rounded-lg border border-[var(--border)] p-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ashoka)]"
                required
              />
              <p className="text-[11px] text-[var(--muted)]">Provide street name, local landmarks, or describe the specific public issue.</p>
            </div>

            {/* Photo Attachment */}
            <div className="space-y-1">
              <label className="text-sm font-bold text-slate-700">Attach Photo / फोटो संलग्न करें (Optional)</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                ref={fileInputRef}
                className="hidden"
              />
              
              {mediaUrl ? (
                <div className="relative rounded-lg border border-[var(--border)] overflow-hidden max-w-xs group bg-slate-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={mediaUrl} alt="Complaint Attachment" className="w-full max-h-[160px] object-cover" />
                  <button
                    type="button"
                    onClick={() => setMediaUrl("")}
                    className="absolute top-1.5 right-1.5 bg-black/60 hover:bg-black/80 text-white rounded-full p-1.5 transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-[var(--border)] hover:border-[var(--saffron)] bg-slate-50 hover:bg-slate-100/50 rounded-lg p-5 text-center cursor-pointer transition-colors flex flex-col items-center justify-center gap-1"
                >
                  {uploading ? (
                    <Loader2 className="h-8 w-8 text-[var(--saffron)] animate-spin" />
                  ) : (
                    <UploadCloud className="h-8 w-8 text-[var(--muted)]" />
                  )}
                  <span className="text-xs font-semibold text-slate-700">
                    {uploading ? "Uploading image..." : "Upload civic issue photo"}
                  </span>
                  <span className="text-[10px] text-[var(--muted)]">Supports JPG, PNG, WEBP</span>
                </div>
              )}
            </div>

            {/* Physical Address */}
            <div className="space-y-1">
              <label className="text-sm font-bold text-slate-700">Physical Address / पता (Optional)</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter street, locality, district name..."
                className="w-full min-h-[40px] px-3 border border-[var(--border)] rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[var(--ashoka)]"
              />
            </div>

            {/* Coordinates and Geolocation */}
            <div className="space-y-3 bg-slate-50/50 p-4 rounded-xl border border-[var(--border)]">
              <div className="flex justify-between items-center">
                <span className="text-sm font-bold text-slate-700 flex items-center gap-1">
                  <MapPin className="h-4 w-4 text-[var(--saffron)]" />
                  Map Coordinates / भू-स्थानिक निर्देशांक
                </span>
                <button
                  type="button"
                  onClick={handleGetLocation}
                  className="flex items-center gap-1.5 text-xs bg-white border border-[var(--border)] hover:bg-slate-50 px-3 py-1.5 rounded-lg shadow-sm text-slate-700 font-semibold"
                >
                  <MapPin className="h-3.5 w-3.5 text-red-500" />
                  Use Current Location
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-slate-500 font-bold uppercase tracking-wider">Latitude</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={lat}
                    onChange={(e) => setLat(e.target.value === "" ? "" : Number(e.target.value))}
                    placeholder="28.6139"
                    className="w-full min-h-[38px] px-3 border border-[var(--border)] rounded-lg text-sm bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-slate-500 font-bold uppercase tracking-wider">Longitude</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={lng}
                    onChange={(e) => setLng(e.target.value === "" ? "" : Number(e.target.value))}
                    placeholder="77.2090"
                    className="w-full min-h-[38px] px-3 border border-[var(--border)] rounded-lg text-sm bg-white"
                  />
                </div>
              </div>

              {/* Interactive Leaflet Map for Live Location Selection */}
              {lat !== "" && lng !== "" && (
                <div className="mt-3 space-y-1">
                  <span className="text-[11px] text-[var(--muted)]">Drag the marker or click on the map to fine-tune your location:</span>
                  <GrievanceMap
                    mode="select"
                    initialCenter={{ lat: Number(lat), lng: Number(lng) }}
                    onLocationSelect={(selectedLat, selectedLng) => {
                      setLat(selectedLat);
                      setLng(selectedLng);
                      // Reverse geocode selected location to suggest physical address
                      fetch(
                        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${selectedLat}&lon=${selectedLng}&zoom=18`,
                        {
                          headers: {
                            "User-Agent": "setu-civic-assistant/1.0.0",
                          },
                        }
                      )
                        .then((res) => res.json())
                        .then((data) => {
                          if (data.display_name) {
                            setAddress(data.display_name);
                          }
                        })
                        .catch((err) => console.error("Error in reverse geocoding inside form:", err));
                    }}
                    height="240px"
                  />
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2">
              <Button type="button" variant="outline" className="flex-1" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit" className="flex-1 bg-[var(--ashoka)] text-white hover:bg-[var(--ashoka)]/90" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                    Submitting...
                  </>
                ) : (
                  "Submit Grievance"
                )}
              </Button>
            </div>
          </form>
        </Card>
      ) : (
        <>
          {/* Tracking Search Input */}
          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (trackId.trim()) router.push(`/complaints/${trackId.trim().toUpperCase()}`);
            }}
          >
            <label className="flex-1">
              <span className="sr-only">{t(lang, "complaints.track")}</span>
              <input
                value={trackId}
                onChange={(e) => setTrackId(e.target.value)}
                placeholder="SETU-2026-000001"
                className="tabular min-h-[48px] w-full rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-4 text-lg"
                data-testid="track-input"
              />
            </label>
            <Button type="submit" size="md">
              {t(lang, "complaints.track")}
            </Button>
          </form>

          {/* Map of all reported issues */}
          <div className="mt-6 space-y-2">
            <h3 className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
              <Map className="h-4 w-4 text-[var(--ashoka)]" />
              Civic Issues Map / शिकायत मानचित्र
            </h3>
            <GrievanceMap complaints={complaints} height="300px" />
          </div>

          {/* List of User's complaints */}
          <div className="mt-6 space-y-3">
            {loading ? (
              <p className="text-[var(--muted)]">Loading…</p>
            ) : complaints.length === 0 ? (
              <Card>
                <p className="text-[var(--muted)]">{t(lang, "complaints.empty")}</p>
                <Link
                  href="/chat"
                  className="mt-3 inline-block font-medium text-[var(--ashoka)] underline"
                >
                  {t(lang, "nav.chat")} →
                </Link>
              </Card>
            ) : (
              complaints.map((c) => (
                <Link key={c.trackingId} href={`/complaints/${c.trackingId}`} className="block">
                  <Card className="transition-colors hover:border-[var(--ashoka)]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="tabular font-semibold">{c.trackingId}</span>
                      <StatusBadge status={c.status} />
                    </div>
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      {c.department} · {c.priority}
                    </p>
                    <p className="mt-1 line-clamp-2">{c.rawText}</p>
                  </Card>
                </Link>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
