import React, { useMemo } from "react";
import { Clock, Activity, CheckCircle2, GitMerge, ArrowRight } from "lucide-react";
import { COLORS, DETECTION_TYPES } from "../constants.js";

function StatCard({ label, value, sub, accent, icon: Icon }) {
  return (
    <div style={{
      background: COLORS.panel, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: "16px 18px",
      flex: 1, minWidth: 150, display: "flex", flexDirection: "column", gap: 6,
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: 11.5, color: COLORS.muted, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4 }}>{label}</span>
        <Icon size={14} color={accent} />
      </div>
      <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 28, fontWeight: 700, color: COLORS.text }}>{value}</div>
      {sub && <div style={{ fontSize: 11.5, color: COLORS.faint }}>{sub}</div>}
    </div>
  );
}

export default function Overview({ questions, pending, learned, duplicateGroups, setView }) {
  const avgConfidence = pending.length
    ? Math.round(pending.reduce((a, q) => a + q.confidence, 0) / pending.length)
    : 0;
  const coverage = questions.length ? Math.round((learned.length / questions.length) * 100) : 0;

  const topGaps = useMemo(() => {
    const byQuestion = {};
    questions.forEach((q) => {
      byQuestion[q.question] = (byQuestion[q.question] || 0) + (q.occurrences || 1);
    });
    return Object.entries(byQuestion)
      .map(([question, occurrences]) => ({ question, occurrences }))
      .sort((a, b) => b.occurrences - a.occurrences)
      .slice(0, 5);
  }, [questions]);

  return (
    <div>
      <div style={{ marginBottom: 22 }}>
        <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 22, fontWeight: 700, margin: "0 0 4px" }}>Knowledge radar</h1>
        <p style={{ color: COLORS.muted, fontSize: 13.5, margin: 0 }}>
          Every question the agent couldn't confidently answer, caught before it becomes a repeat support ticket.
        </p>
      </div>

      <div style={{ display: "flex", gap: 14, marginBottom: 24, flexWrap: "wrap" }}>
        <StatCard label="Pending review" value={pending.length} sub="awaiting admin decision" accent={COLORS.amber} icon={Clock} />
        <StatCard label="Avg. confidence" value={`${avgConfidence}%`} sub="across pending questions" accent={COLORS.cyan} icon={Activity} />
        <StatCard label="KB coverage" value={`${coverage}%`} sub={`${learned.length} of ${questions.length} questions learned`} accent={COLORS.green} icon={CheckCircle2} />
        <StatCard label="Duplicate clusters" value={duplicateGroups.length} sub="ready to merge" accent={COLORS.violet} icon={GitMerge} />
      </div>

      <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
        <div style={{ flex: 2, minWidth: 320, background: COLORS.panel, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: 20 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 15, margin: 0 }}>Most frequent knowledge gaps</h3>
            <button className="btn" onClick={() => setView("pending")} style={{
              background: "none", border: "none", color: COLORS.cyan, fontSize: 12.5, display: "flex", alignItems: "center", gap: 4,
            }}>Review queue <ArrowRight size={12} /></button>
          </div>
          {topGaps.length === 0 && <div style={{ fontSize: 12.5, color: COLORS.faint }}>No questions logged yet.</div>}
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {topGaps.map((g, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: COLORS.faint, width: 16 }}>{String(i + 1).padStart(2, "0")}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, color: COLORS.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{g.question}</div>
                  <div style={{ height: 4, background: COLORS.border, borderRadius: 4, marginTop: 5, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${Math.min(100, g.occurrences * 14)}%`, background: `linear-gradient(90deg, ${COLORS.cyan}, ${COLORS.violet})`, borderRadius: 4 }} />
                  </div>
                </div>
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: COLORS.muted, flexShrink: 0 }}>×{g.occurrences}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ flex: 1, minWidth: 260, background: COLORS.panel, border: `1px solid ${COLORS.border}`, borderRadius: 12, padding: 20 }}>
          <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 15, margin: "0 0 14px" }}>Detection breakdown</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {DETECTION_TYPES.map((dt) => {
              const count = questions.filter((q) => q.type === dt.key && q.status === "pending").length;
              const Icon = dt.icon;
              return (
                <div key={dt.key} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 28, height: 28, borderRadius: 7, background: dt.color + "1A", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Icon size={13} color={dt.color} />
                  </div>
                  <div style={{ flex: 1 }}><div style={{ fontSize: 12.5, color: COLORS.text }}>{dt.label}</div></div>
                  <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 13, fontWeight: 600, color: dt.color }}>{count}</span>
                </div>
              );
            })}
          </div>
          <div style={{ marginTop: 18, paddingTop: 14, borderTop: `1px solid ${COLORS.borderSoft}` }}>
            <div style={{ fontSize: 11.5, color: COLORS.faint, lineHeight: 1.5 }}>
              Hallucination-risk answers are held back from the customer and routed here even when confidence looks moderate, since a wrong-but-fluent answer is worse than none.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
