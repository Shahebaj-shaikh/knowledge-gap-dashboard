import React, { useState } from "react";
import {
  ChevronDown, ChevronRight, PhoneCall, Sparkles, Tag, Link2, Paperclip,
  CheckCircle2, XCircle, GitMerge, Languages,
} from "lucide-react";
import { COLORS, CATEGORIES, timeAgo } from "../constants.js";
import { ConfidenceGauge, TypeBadge, SectionHeader, EmptyState } from "./Primitives.jsx";

export default function QueueView({ items, duplicateGroups, expandedId, setExpandedId, onApprove, onReject, onMerge, onPatch }) {
  return (
    <div>
      <SectionHeader title="Pending Questions" count={items.length} />

      {duplicateGroups.length > 0 && (
        <div style={{
          background: COLORS.violet + "0F", border: `1px solid ${COLORS.violet}44`, borderRadius: 10,
          padding: "12px 14px", marginBottom: 16, display: "flex", flexDirection: "column", gap: 10,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: COLORS.violet, fontWeight: 600 }}>
            <GitMerge size={14} /> {duplicateGroups.length} likely duplicate {duplicateGroups.length === 1 ? "cluster" : "clusters"} detected
          </div>
          {duplicateGroups.map((g) => (
            <div key={g.primary.id} style={{ display: "flex", alignItems: "flex-start", gap: 10, fontSize: 12.5, flexWrap: "wrap" }}>
              <span style={{ color: COLORS.text, flex: 1, minWidth: 200 }}>
                "{g.primary.question}" <span style={{ color: COLORS.faint }}>≈</span> {g.dupes.map((d) => `"${d.question}"`).join(", ")}
              </span>
              {g.dupes.map((d) => (
                <button key={d.id} className="btn" onClick={() => onMerge(g.primary.id, d.id)} style={{
                  background: COLORS.violet + "22", border: `1px solid ${COLORS.violet}55`, color: COLORS.violet,
                  borderRadius: 6, padding: "4px 9px", fontSize: 11.5, fontWeight: 600, flexShrink: 0,
                }}>Merge</button>
              ))}
            </div>
          ))}
        </div>
      )}

      {items.length === 0 && <EmptyState label="No pending questions — the queue is clear." />}

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {items.map((q) => (
          <QuestionCard
            key={q.id} q={q} expanded={expandedId === q.id}
            onToggle={() => setExpandedId(expandedId === q.id ? null : q.id)}
            onApprove={onApprove} onReject={onReject} onPatch={onPatch}
          />
        ))}
      </div>
    </div>
  );
}

function suggestionFor(q) {
  const templates = {
    "Sales Inquiry": "Here's what I'd tell them about availability/pricing for this: ",
    "Booking & Scheduling": "Here's the current availability and how to confirm a booking: ",
    "Pricing": "Here's how our pricing/policy applies to this case: ",
    "Support Issue": "Here's how to resolve this for the caller: ",
    "Hours & Location": "Here's our current hours/location info relevant to this: ",
    "Service Details": "Here's what's included/covered for this: ",
    "Billing": "Here's how billing works for this situation: ",
  };
  return (templates[q.category] || "Here's a proposed answer: ") + "[fill in the specific detail before approving]";
}

function QuestionCard({ q, expanded, onToggle, onApprove, onReject, onPatch }) {
  const [draft, setDraft] = useState(q.editedAnswer || suggestionFor(q));
  const [urlInput, setUrlInput] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleApprove() {
    setSaving(true);
    try {
      await onApprove(q.id, { answer: draft, category: q.category, urls: q.urls, attachments: q.attachments });
    } finally {
      setSaving(false);
    }
  }

  function addUrl() {
    if (!urlInput.trim()) return;
    onPatch(q.id, { urls: [...q.urls, urlInput.trim()] });
    setUrlInput("");
  }

  function addAttachmentStub() {
    onPatch(q.id, { attachments: [...q.attachments, `call-recording-${q.attachments.length + 1}.mp3`] });
  }

  return (
    <div className="qrow" style={{
      background: COLORS.panel, border: `1px solid ${COLORS.borderSoft}`, borderRadius: 12,
      transition: "border-color 0.15s", overflow: "hidden",
    }}>
      <button onClick={onToggle} style={{
        width: "100%", background: "none", border: "none", padding: "14px 16px", display: "flex",
        alignItems: "center", gap: 12, textAlign: "left",
      }}>
        <ConfidenceGauge value={q.confidence} size={38} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 13.5, color: COLORS.text, fontWeight: 500 }}>{q.question}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 5, flexWrap: "wrap" }}>
            <TypeBadge type={q.type} />
            <span style={{ fontSize: 11.5, color: COLORS.faint }}>{q.agentId || "Unassigned agent"}</span>
            <span style={{ fontSize: 11.5, color: COLORS.faint }}>·</span>
            <span style={{ fontSize: 11.5, color: COLORS.faint, display: "flex", alignItems: "center", gap: 3 }}>
              <Languages size={11} />{q.language || "English"}
            </span>
            <span style={{ fontSize: 11.5, color: COLORS.faint }}>·</span>
            <span style={{ fontSize: 11.5, color: COLORS.faint }}>{timeAgo(q.timestamp)}</span>
            {q.occurrences > 1 && (
              <span style={{
                fontSize: 10.5, fontFamily: "'JetBrains Mono', monospace", background: COLORS.amber + "1A",
                color: COLORS.amber, padding: "1px 6px", borderRadius: 10, fontWeight: 600,
              }}>asked {q.occurrences}×</span>
            )}
          </div>
        </div>
        {expanded ? <ChevronDown size={16} color={COLORS.faint} /> : <ChevronRight size={16} color={COLORS.faint} />}
      </button>

      {expanded && (
        <div style={{ padding: "0 16px 18px", display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{
            background: COLORS.panelRaised, border: `1px solid ${COLORS.borderSoft}`, borderRadius: 9,
            padding: "10px 12px", display: "flex", gap: 8, alignItems: "flex-start",
          }}>
            <PhoneCall size={13} color={COLORS.faint} style={{ marginTop: 2, flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: 11, color: COLORS.faint, fontWeight: 600, marginBottom: 3, textTransform: "uppercase", letterSpacing: 0.4 }}>
                Call transcript excerpt {q.callId && <span style={{ color: COLORS.faint, fontWeight: 400, textTransform: "none" }}>· {q.callId}</span>}
              </div>
              <div style={{ fontSize: 12.5, color: COLORS.muted, lineHeight: 1.5 }}>{q.transcript || "No transcript excerpt captured."}</div>
            </div>
          </div>

          {q.kbSuggestions?.length > 0 && (
            <div>
              <div style={{ fontSize: 11, color: COLORS.faint, fontWeight: 600, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.4 }}>Recommended KB articles</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {q.kbSuggestions.map((k, i) => (
                  <span key={i} style={{
                    fontSize: 11.5, background: COLORS.panelRaised, border: `1px solid ${COLORS.border}`,
                    borderRadius: 6, padding: "4px 9px", color: COLORS.cyan, fontFamily: "'JetBrains Mono', monospace",
                  }}>{k}</span>
                ))}
              </div>
            </div>
          )}

          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
              <Sparkles size={12} color={COLORS.cyan} />
              <span style={{ fontSize: 11, color: COLORS.faint, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4 }}>
                Suggested answer — edit before approving
              </span>
            </div>
            <textarea
              value={draft} onChange={(e) => setDraft(e.target.value)} rows={3}
              style={{
                width: "100%", background: COLORS.panelRaised, border: `1px solid ${COLORS.border}`, borderRadius: 8,
                padding: "10px 12px", color: COLORS.text, fontSize: 13, lineHeight: 1.5, resize: "vertical",
              }}
            />
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Tag size={13} color={COLORS.faint} />
              <select value={q.category} onChange={(e) => onPatch(q.id, { category: e.target.value })} style={{
                background: COLORS.panelRaised, border: `1px solid ${COLORS.border}`, borderRadius: 6,
                padding: "6px 8px", color: COLORS.text, fontSize: 12,
              }}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <Link2 size={13} color={COLORS.faint} />
              <input
                value={urlInput} onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Add reference URL" onKeyDown={(e) => e.key === "Enter" && addUrl()}
                style={{
                  background: COLORS.panelRaised, border: `1px solid ${COLORS.border}`, borderRadius: 6,
                  padding: "6px 8px", color: COLORS.text, fontSize: 12, width: 160,
                }}
              />
            </div>
            <button className="btn" onClick={addAttachmentStub} style={{
              display: "flex", alignItems: "center", gap: 5, background: COLORS.panelRaised,
              border: `1px solid ${COLORS.border}`, borderRadius: 6, padding: "6px 9px", color: COLORS.muted, fontSize: 12,
            }}><Paperclip size={12} /> Attach call recording</button>
          </div>

          {(q.urls?.length > 0 || q.attachments?.length > 0) && (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {q.urls.map((u, i) => <span key={i} style={{ fontSize: 11, color: COLORS.cyan, background: COLORS.cyan + "12", padding: "3px 8px", borderRadius: 6 }}>{u}</span>)}
              {q.attachments.map((a, i) => <span key={i} style={{ fontSize: 11, color: COLORS.muted, background: COLORS.panelRaised, padding: "3px 8px", borderRadius: 6 }}>📎 {a}</span>)}
            </div>
          )}

          <div style={{ display: "flex", gap: 10, paddingTop: 4, borderTop: `1px solid ${COLORS.borderSoft}`, marginTop: 2 }}>
            <button className="btn" disabled={saving} onClick={handleApprove} style={{
              flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              background: COLORS.green, border: "none", borderRadius: 8, padding: "9px 0", color: "#0F1216",
              fontWeight: 700, fontSize: 13, opacity: saving ? 0.6 : 1,
            }}><CheckCircle2 size={15} /> {saving ? "Approving…" : "Approve & update KB"}</button>
            <button className="btn" onClick={() => onReject(q.id)} style={{
              display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
              background: "none", border: `1px solid ${COLORS.red}66`, borderRadius: 8, padding: "9px 16px", color: COLORS.red,
              fontWeight: 600, fontSize: 13,
            }}><XCircle size={15} /> Reject</button>
          </div>
        </div>
      )}
    </div>
  );
}
