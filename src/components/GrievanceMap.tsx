"use client";

import { useEffect, useRef, useState } from "react";
import type { Complaint } from "@/lib/types";

interface GrievanceMapProps {
  complaints?: Complaint[];
  mode?: "display" | "select";
  initialCenter?: { lat: number; lng: number };
  onLocationSelect?: (lat: number, lng: number) => void;
  onComplaintClick?: (complaint: Complaint) => void;
  selectedComplaintId?: string;
  height?: string;
}

export default function GrievanceMap({
  complaints = [],
  mode = "display",
  initialCenter,
  onLocationSelect,
  onComplaintClick,
  selectedComplaintId,
  height = "350px",
}: GrievanceMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const markersGroupRef = useRef<any>(null);
  const [leafletLoaded, setLeafletLoaded] = useState(false);
  const [LInstance, setLInstance] = useState<any>(null);

  // 1. Dynamically import Leaflet only on the client side
  useEffect(() => {
    if (typeof window === "undefined" || !mapContainerRef.current) return;

    let isMounted = true;
    Promise.all([
      import("leaflet"),
      import("leaflet/dist/leaflet.css")
    ]).then(([L]) => {
      if (!isMounted) return;
      
      // Fix default marker icon paths (though we'll use custom divIcons)
      // @ts-ignore
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
        iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
        shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
      });

      setLInstance(L);
      setLeafletLoaded(true);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Initialize Map Instance
  useEffect(() => {
    if (!leafletLoaded || !LInstance || !mapContainerRef.current) return;

    // Remove any existing map instance
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const defaultLat = 19.0760; // Mumbai default center
    const defaultLng = 72.8777;

    const startLat = initialCenter?.lat ?? defaultLat;
    const startLng = initialCenter?.lng ?? defaultLng;
    const startZoom = mode === "select" ? 15 : 11;

    const map = LInstance.map(mapContainerRef.current, {
      zoomControl: true,
      scrollWheelZoom: true,
    }).setView([startLat, startLng], startZoom);

    mapRef.current = map;

    // Add standard OpenStreetMap tiles
    LInstance.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    // Create a group for markers to manage them easily
    markersGroupRef.current = LInstance.layerGroup().addTo(map);

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [leafletLoaded, LInstance, mode]);

  // 3. Handle Select Mode (single draggable marker)
  useEffect(() => {
    if (!leafletLoaded || !LInstance || !mapRef.current || mode !== "select") return;

    const map = mapRef.current;
    const markersGroup = markersGroupRef.current;
    
    // Clear old markers in select mode
    markersGroup.clearLayers();

    const currentLat = initialCenter?.lat ?? 19.0760;
    const currentLng = initialCenter?.lng ?? 72.8777;

    // Custom marker style for drag location
    const selectIcon = LInstance.divIcon({
      html: `
        <div class="relative flex items-center justify-center">
          <div class="absolute w-8 h-8 bg-orange-500/20 rounded-full animate-ping"></div>
          <div class="w-5 h-5 bg-orange-600 rounded-full border-2 border-white shadow-lg flex items-center justify-center">
            <div class="w-1.5 h-1.5 bg-white rounded-full"></div>
          </div>
        </div>
      `,
      className: "custom-select-icon",
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });

    const marker = LInstance.marker([currentLat, currentLng], {
      draggable: true,
      icon: selectIcon
    }).addTo(markersGroup);

    markerRef.current = marker;

    // Event listener when marker is dragged
    marker.on("dragend", () => {
      const position = marker.getLatLng();
      if (onLocationSelect) {
        onLocationSelect(position.lat, position.lng);
      }
    });

    // Event listener when map is clicked (to reposition marker)
    map.on("click", (e: any) => {
      const { lat, lng } = e.latlng;
      marker.setLatLng([lat, lng]);
      if (onLocationSelect) {
        onLocationSelect(lat, lng);
      }
    });

    // Pan map to match coordinates changes from input fields
    map.setView([currentLat, currentLng]);

    return () => {
      map.off("click");
    };
  }, [leafletLoaded, LInstance, mode, initialCenter?.lat, initialCenter?.lng]);

  // 4. Handle Display Mode (multiple color-coded markers for complaints)
  useEffect(() => {
    if (!leafletLoaded || !LInstance || !mapRef.current || mode !== "display") return;

    const map = mapRef.current;
    const markersGroup = markersGroupRef.current;
    markersGroup.clearLayers();

    if (complaints.length === 0) return;

    const priorityColors: Record<string, string> = {
      critical: "#e11d48", // rose-600
      high: "#ea580c",     // orange-600
      medium: "#d97706",   // amber-600
      low: "#2563eb",      // blue-600
    };

    let bounds = LInstance.latLngBounds();
    let hasValidPoints = false;

    complaints.forEach((c) => {
      if (!c.geo || typeof c.geo.lat !== "number" || typeof c.geo.lng !== "number") return;
      
      const lat = c.geo.lat;
      const lng = c.geo.lng;
      
      const color = priorityColors[c.priority] || priorityColors.low;
      const isCritical = c.priority === "critical";
      const isSelected = c.trackingId === selectedComplaintId;

      // Custom HTML icon based on priority and state
      const htmlIcon = LInstance.divIcon({
        html: `
          <div class="relative flex items-center justify-center w-8 h-8">
            ${isCritical ? `<div class="absolute w-8 h-8 rounded-full animate-ping opacity-60" style="background-color: ${color};"></div>` : ""}
            ${isSelected ? `<div class="absolute w-10 h-10 rounded-full border-2 border-slate-700 animate-pulse bg-slate-100/10"></div>` : ""}
            <div class="w-4 h-4 rounded-full border-2 border-white shadow-md transition-all duration-200 ${isSelected ? "scale-125 ring-2 ring-slate-800" : ""}" style="background-color: ${color};"></div>
          </div>
        `,
        className: "custom-complaint-icon",
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = LInstance.marker([lat, lng], { icon: htmlIcon }).addTo(markersGroup);

      // Bind click event to trigger callback
      marker.on("click", () => {
        if (onComplaintClick) {
          onComplaintClick(c);
        }
      });

      // Create rich popup layout
      const popupContent = `
        <div style="font-family: inherit; font-size: 13px; max-width: 220px; line-height: 1.4;">
          <div style="font-weight: bold; font-family: monospace; color: var(--ashoka); margin-bottom: 2px;">
            ${c.trackingId}
          </div>
          <div style="font-weight: 700; font-size: 11px; margin-bottom: 6px; text-transform: uppercase;">
            <span style="background-color: ${color}20; color: ${color}; padding: 2px 6px; border-radius: 4px; border: 1px solid ${color}40;">
              ${c.priority} priority
            </span>
          </div>
          <div style="font-weight: 600; margin-bottom: 4px; color: #334155;">
            Category: ${c.category}
          </div>
          <div style="color: #475569; font-style: italic; margin-bottom: 6px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
            "${c.rawText}"
          </div>
          ${c.address ? `<div style="font-size: 11px; color: #64748b; margin-bottom: 6px;">📍 ${c.address}</div>` : ""}
          ${c.mediaUrl ? `<img src="${c.mediaUrl}" style="width: 100%; max-height: 80px; object-cover: cover; border-radius: 6px; margin-bottom: 4px; border: 1px solid #e2e8f0;"/>` : ""}
          <div style="font-size: 10px; color: #94a3b8; text-align: right;">Status: <b>${c.status}</b></div>
        </div>
      `;

      marker.bindPopup(popupContent, {
        closeButton: true,
        className: "custom-leaflet-popup"
      });

      bounds.extend([lat, lng]);
      hasValidPoints = true;

      // Automatically open popup if selected
      if (isSelected) {
        setTimeout(() => {
          marker.openPopup();
          map.setView([lat, lng], 14);
        }, 100);
      }
    });

    // Auto-fit bounds if we have points and no specific complaint is focused
    if (hasValidPoints && !selectedComplaintId) {
      map.fitBounds(bounds, { padding: [30, 30] });
    }
  }, [leafletLoaded, LInstance, mode, complaints, selectedComplaintId]);

  return (
    <div className="relative overflow-hidden rounded-xl border border-[var(--border)] shadow-sm bg-slate-50">
      {!leafletLoaded && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 gap-2 bg-slate-50/90 z-[400]">
          <div className="w-6 h-6 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin"></div>
          <span className="text-xs font-semibold">Loading Map Engine...</span>
        </div>
      )}
      <div ref={mapContainerRef} style={{ width: "100%", height }} />
    </div>
  );
}
