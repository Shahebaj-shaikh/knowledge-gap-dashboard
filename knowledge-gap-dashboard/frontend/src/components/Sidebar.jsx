import React from "react";
import { Radar, Clock, CheckCircle2, XCircle, Sparkles, TrendingUp } from "lucide-react";
import { COLORS } from "../constants.js";

export default function Sidebar({ view, setView, pendingCount, liveOn, setLiveOn, scanPulse, connected }) {
  const items = [
    { key: "overview", label: "Overview", icon: Radar },
    { key: "pending", label: "Pending Queue", icon: Clock, count: pendingCount },
    { key: "approved", label: "Approved", icon: CheckCircle2 },
    { key: "rejected", label: "Rejected", icon: XCircle },
    { key: "learned", label: "Recently Learned", icon: Sparkles },
    { key: "analytics", label: "Analytics", icon: TrendingUp },
  ];
  return (
    <aside className="sidebar" style={{
      width: 240, flexShrink: 0, borderRight: `1px solid ${COLORS.border}`, padding: "24px 14px",
      display: "flex", flexDirection: "column", gap: 4, background: COLORS.panel,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 10px", marginBottom: 20 }}>
        <div style={{
          width: 32, height: 32, borderRadius: 8, background: `linear-gradient(135deg, ${COLORS.cyan}, ${COLORS.violet})`,
          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
        }}>
          <Radar size={17} color="#0F1216" strokeWidth={2.5} style={{ animation: scanPulse ? "sweep 0.9s linear" : "none" }} />
        </div>
        <div>
          <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 15, lineHeight: 1.1 }}>Gapwatch</div>
          <div style={{ fontSize: 10.5, color: COLORS.faint, fontFamily: "'JetBrains Mono', monospace" }}>knowledge radar</div>
        </div>
      </div>

      <div style={{
        display: "flex", alignItems: "center", gap: 6, padding: "4px 10px 16px", fontSize: 10.5,
        color: connected ? COLORS.green : COLORS.red, fontFamily: "'JetBrains Mono', monospace",
      }}>
        <span style={{ width: 6, height: 6, borderRadius: "50%", background: connected ? COLORS.green : COLORS.red }} />
        {connected ? "Connected to API" : "Disconnected — check backend"}
      </div>

      {items.map((it) => {
        const Icon = it.icon;
        const active = view === it.key;
        return (
          <button key={it.key} className="navitem" onClick={() => setView(it.key)} style={{
            display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 8,
            background: active ? COLORS.panelRaised : "transparent", border: "none",
            color: active ? COLORS.text : COLORS.muted, fontSize: 13.5, fontWeight: active ? 600 : 500,
            textAlign: "left", transition: "background 0.15s",
          }}>
            <Icon size={16} strokeWidth={2} color={active ? COLORS.cyan : COLORS.faint} />
            <span style={{ flex: 1 }}>{it.label}</span>
            {it.count !== undefined && it.count > 0 && (
              <span style={{
                fontSize: 10.5, fontFamily: "'JetBrains Mono', monospace", background: COLORS.amber + "22",
                color: COLORS.amber, padding: "1px 6px", borderRadius: 10, fontWeight: 600,
              }}>{it.count}</span>
            )}
          </button>
        );
      })}

      <div style={{ flex: 1 }} />

      <div style={{
        border: `1px solid ${COLORS.border}`, borderRadius: 10, padding: "12px 12px", display: "flex",
        flexDirection: "column", gap: 8, background: COLORS.panelRaised,
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontSize: 12, color: COLORS.muted, fontWeight: 600 }}>Simulate live traffic</span>
          <button className="btn" onClick={() => setLiveOn(!liveOn)} style={{
            width: 34, height: 19, borderRadius: 20, border: "none", position: "relative",
            background: liveOn ? COLORS.green : COLORS.border, transition: "background 0.2s",
          }}>
            <span style={{
              position: "absolute", top: 2, left: liveOn ? 17 : 2, width: 15, height: 15, borderRadius: "50%",
              background: "#fff", transition: "left 0.2s",
            }} />
          </button>
        </div>
        <div style={{ fontSize: 10.5, color: COLORS.faint, lineHeight: 1.4 }}>
          {liveOn
            ? "Posting demo questions to /api/detect every few seconds. Turn off once your real AI agent is wired up."
            : "Off. Your AI agent should call POST /api/detect directly in production."}
        </div>
      </div>
    </aside>
  );
}
