import { AlertTriangle, Activity, Zap } from "lucide-react";

export const COLORS = {
  bg: "#0F1216",
  panel: "#171B21",
  panelRaised: "#1E232B",
  border: "#2A313B",
  borderSoft: "#232933",
  text: "#E7EAEE",
  muted: "#8B95A3",
  faint: "#545F6E",
  amber: "#E8A33D",
  green: "#49B57C",
  red: "#E0575B",
  cyan: "#4FB4D6",
  violet: "#9B8CFF",
};

// Intent categories that fit a phone-call AI receptionist/sales/support
// agent, rather than a text-chat software helpdesk.
export const CATEGORIES = [
  "Sales Inquiry", "Booking & Scheduling", "Pricing", "Support Issue",
  "Hours & Location", "Service Details", "Billing", "Other",
];

export const DETECTION_TYPES = [
  { key: "unanswered", label: "Unanswered", color: COLORS.amber, icon: AlertTriangle },
  { key: "low_confidence", label: "Low Confidence", color: COLORS.cyan, icon: Activity },
  { key: "hallucination", label: "Hallucination Risk", color: COLORS.violet, icon: Zap },
];

export function timeAgo(ts) {
  const mins = Math.round((Date.now() - ts) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export function keywordSet(str) {
  return new Set(
    String(str).toLowerCase().replace(/[^a-z0-9 ]/g, "").split(" ").filter((w) => w.length > 3)
  );
}

export function similarity(a, b) {
  const A = keywordSet(a);
  const B = keywordSet(b);
  if (A.size === 0 || B.size === 0) return 0;
  let overlap = 0;
  A.forEach((w) => { if (B.has(w)) overlap += 1; });
  return overlap / Math.min(A.size, B.size);
}
