import React from "react";
import { COLORS, DETECTION_TYPES } from "../constants.js";

export function ConfidenceGauge({ value, size = 44 }) {
  const r = size / 2 - 4;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  const color = pct < 30 ? COLORS.amber : pct < 60 ? COLORS.cyan : COLORS.green;
  return (
    <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke={COLORS.border} strokeWidth="4" fill="none" />
        <circle
          cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="4" fill="none"
          strokeDasharray={c} strokeDashoffset={c - (pct / 100) * c} strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.6s ease" }}
        />
      </svg>
      <div style={{
        position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: "'JetBrains Mono', monospace", fontSize: size > 36 ? 11 : 9, fontWeight: 600, color,
      }}>{pct}</div>
    </div>
  );
}

export function TypeBadge({ type }) {
  const meta = DETECTION_TYPES.find((d) => d.key === type) || DETECTION_TYPES[0];
  const Icon = meta.icon;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5, padding: "3px 8px", borderRadius: 20,
      background: meta.color + "1A", color: meta.color, fontSize: 11, fontWeight: 600,
      border: `1px solid ${meta.color}33`, whiteSpace: "nowrap",
    }}>
      <Icon size={11} strokeWidth={2.5} />{meta.label}
    </span>
  );
}

export function StatusPill({ status }) {
  const map = {
    pending: { color: COLORS.amber, label: "Pending" },
    approved: { color: COLORS.green, label: "Approved" },
    rejected: { color: COLORS.red, label: "Rejected" },
    learned: { color: COLORS.cyan, label: "Learned" },
  };
  const m = map[status] || map.pending;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5, fontSize: 11, fontWeight: 600,
      color: m.color, fontFamily: "'JetBrains Mono', monospace", textTransform: "uppercase", letterSpacing: 0.5,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: m.color, display: "inline-block" }} />
      {m.label}
    </span>
  );
}

export function SectionHeader({ title, count }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 16 }}>
      <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 19, fontWeight: 700, margin: 0 }}>{title}</h2>
      {count !== null && count !== undefined && (
        <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12.5, color: COLORS.faint }}>{count}</span>
      )}
    </div>
  );
}

export function EmptyState({ label }) {
  return (
    <div style={{
      border: `1px dashed ${COLORS.border}`, borderRadius: 12, padding: "40px 20px", textAlign: "center",
      color: COLORS.faint, fontSize: 13,
    }}>{label}</div>
  );
}

export const tooltipStyle = {
  background: COLORS.panelRaised, border: `1px solid ${COLORS.border}`, borderRadius: 8,
  fontSize: 12, color: COLORS.text,
};

export function ChartPanel({ title, children, span }) {
  return (
    <div style={{
      background: COLORS.panel, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: "16px 18px",
      gridColumn: span ? `span ${span}` : undefined,
    }}>
      <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13.5, margin: "0 0 10px", color: COLORS.text }}>{title}</h3>
      {children}
    </div>
  );
}
