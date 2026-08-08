import React from "react";
import { Search, Building2 } from "lucide-react";
import { COLORS } from "../constants.js";

export default function TopBar({
  search, setSearch,
  businesses, selectedBusinessId, setSelectedBusinessId,
  agentOptions, agentFilter, setAgentFilter,
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 26, flexWrap: "wrap" }}>
      <div style={{
        display: "flex", alignItems: "center", gap: 8, background: COLORS.panel,
        border: `1px solid ${COLORS.border}`, borderRadius: 9, padding: "8px 10px",
      }}>
        <Building2 size={14} color={COLORS.faint} />
        <select
          value={selectedBusinessId || ""} onChange={(e) => setSelectedBusinessId(e.target.value)}
          style={{ background: "transparent", border: "none", outline: "none", color: COLORS.text, fontSize: 13 }}
        >
          {businesses.length === 0 && <option value="">No businesses yet</option>}
          {businesses.map((b) => (
            <option key={b.id} value={b.id} style={{ background: COLORS.panel }}>{b.name}</option>
          ))}
        </select>
      </div>

      <div style={{
        flex: 1, minWidth: 200, display: "flex", alignItems: "center", gap: 8, background: COLORS.panel,
        border: `1px solid ${COLORS.border}`, borderRadius: 9, padding: "8px 12px",
      }}>
        <Search size={14} color={COLORS.faint} />
        <input
          value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search questions…"
          style={{ background: "transparent", border: "none", outline: "none", color: COLORS.text, fontSize: 13, width: "100%" }}
        />
      </div>

      <select value={agentFilter} onChange={(e) => setAgentFilter(e.target.value)} style={{
        background: COLORS.panel, border: `1px solid ${COLORS.border}`, borderRadius: 9, padding: "9px 10px",
        color: COLORS.text, fontSize: 13,
      }}>
        <option value="All">All agents</option>
        {agentOptions.map((a) => <option key={a} value={a}>{a}</option>)}
      </select>
    </div>
  );
}
