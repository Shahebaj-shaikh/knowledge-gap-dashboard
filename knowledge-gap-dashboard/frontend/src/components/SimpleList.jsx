import React from "react";
import { COLORS, timeAgo } from "../constants.js";
import { StatusPill, SectionHeader, EmptyState } from "./Primitives.jsx";

export default function SimpleList({ title, items, tone }) {
  const toneColor = { approved: COLORS.green, rejected: COLORS.red, learned: COLORS.cyan }[tone];
  return (
    <div>
      <SectionHeader title={title} count={items.length} />
      {items.length === 0 && <EmptyState label={`No ${title.toLowerCase()} yet.`} />}
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {items.map((q) => (
          <div key={q.id} style={{
            background: COLORS.panel, border: `1px solid ${COLORS.borderSoft}`, borderRadius: 10,
            padding: "12px 16px", display: "flex", alignItems: "center", gap: 12,
          }}>
            <div style={{ width: 3, height: 30, borderRadius: 2, background: toneColor, flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, color: COLORS.text }}>{q.question}</div>
              <div style={{ fontSize: 11.5, color: COLORS.faint, marginTop: 3 }}>
                {q.agentId || "Unassigned agent"} · {q.category} · {q.language || "English"} · {timeAgo(q.timestamp)}
              </div>
            </div>
            <StatusPill status={q.status} />
          </div>
        ))}
      </div>
    </div>
  );
}
