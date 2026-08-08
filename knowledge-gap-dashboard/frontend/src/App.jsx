import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { Sparkles } from "lucide-react";
import { COLORS, similarity } from "./constants.js";
import { api } from "./api.js";
import { socket } from "./socket.js";

import Sidebar from "./components/Sidebar.jsx";
import TopBar from "./components/TopBar.jsx";
import Overview from "./components/Overview.jsx";
import QueueView from "./components/QueueView.jsx";
import SimpleList from "./components/SimpleList.jsx";
import Analytics from "./components/Analytics.jsx";

const DEMO_QUESTIONS = [
  { q: "Can I get a callback instead of waiting on hold?", cat: "Support Issue" },
  { q: "Do you have same-day availability this week?", cat: "Booking & Scheduling" },
  { q: "Is there a discount for paying the full amount upfront?", cat: "Pricing" },
  { q: "Can someone else pick this up on my behalf?", cat: "Support Issue" },
  { q: "What happens if I need to cancel last minute?", cat: "Support Issue" },
];
const DEMO_LANGUAGES = ["English", "Spanish", "Hindi"];

function clusterDuplicates(pending) {
  const groups = [];
  const used = new Set();
  for (let i = 0; i < pending.length; i++) {
    if (used.has(pending[i].id)) continue;
    const matches = [];
    for (let j = 0; j < pending.length; j++) {
      if (i === j || used.has(pending[j].id)) continue;
      if (similarity(pending[i].question, pending[j].question) > 0.4) matches.push(pending[j]);
    }
    if (matches.length) {
      used.add(pending[i].id);
      matches.forEach((m) => used.add(m.id));
      groups.push({ primary: pending[i], dupes: matches });
    }
  }
  return groups;
}

export default function App() {
  const [businesses, setBusinesses] = useState([]);
  const [selectedBusinessId, setSelectedBusinessId] = useState(null);

  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [connected, setConnected] = useState(false);
  const [view, setView] = useState("overview");
  const [expandedId, setExpandedId] = useState(null);
  const [liveOn, setLiveOn] = useState(false);
  const [scanPulse, setScanPulse] = useState(false);
  const [toast, setToast] = useState(null);
  const [search, setSearch] = useState("");
  const [agentFilter, setAgentFilter] = useState("All");
  const [analyticsRefresh, setAnalyticsRefresh] = useState(0);

  const toastTimer = useRef(null);
  const fireToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  }, []);

  // load businesses (tenants) once on mount
  useEffect(() => {
    api.listBusinesses().then((list) => {
      setBusinesses(list);
      if (list.length) setSelectedBusinessId(list[0].id);
      else setLoading(false);
    }).catch((err) => {
      setLoadError(err.message);
      setLoading(false);
    });
  }, []);

  // (re)load questions whenever the selected business changes
  useEffect(() => {
    if (!selectedBusinessId) return;
    setLoading(true);
    setExpandedId(null);
    api.listQuestions(selectedBusinessId, {}).then((qs) => {
      setQuestions(qs);
      setLoading(false);
    }).catch((err) => {
      setLoadError(err.message);
      setLoading(false);
    });
  }, [selectedBusinessId]);

  // socket subscriptions — only apply events for the business currently in view
  useEffect(() => {
    function onConnect() { setConnected(true); }
    function onDisconnect() { setConnected(false); }
    function onNew(q) {
      if (q.businessId !== selectedBusinessId) return;
      setQuestions((prev) => [q, ...prev.filter((x) => x.id !== q.id)]);
      setScanPulse(true);
      setTimeout(() => setScanPulse(false), 900);
      fireToast(`New question captured: "${q.question.slice(0, 40)}${q.question.length > 40 ? "…" : ""}"`);
    }
    function onUpdated(q) {
      if (q.businessId !== selectedBusinessId) return;
      setQuestions((prev) => prev.map((x) => (x.id === q.id ? q : x)));
      if (q.status === "learned") {
        fireToast(`"${q.question.slice(0, 36)}${q.question.length > 36 ? "…" : ""}" is now live in the knowledge base`);
        setAnalyticsRefresh((n) => n + 1);
      }
    }
    function onRemoved({ id }) {
      setQuestions((prev) => prev.filter((x) => x.id !== id));
    }
    function onKbArticle(article) {
      if (article.businessId !== selectedBusinessId) return;
      setAnalyticsRefresh((n) => n + 1);
    }

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("question:new", onNew);
    socket.on("question:updated", onUpdated);
    socket.on("question:removed", onRemoved);
    socket.on("kb:article-added", onKbArticle);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("question:new", onNew);
      socket.off("question:updated", onUpdated);
      socket.off("question:removed", onRemoved);
      socket.off("kb:article-added", onKbArticle);
    };
  }, [fireToast, selectedBusinessId]);

  // demo live-traffic generator: posts real requests to /api/questions/detect
  // for whichever business is currently selected
  useEffect(() => {
    if (!liveOn || !selectedBusinessId) return;
    const business = businesses.find((b) => b.id === selectedBusinessId);
    const agentIds = business?.agents || [];
    const interval = setInterval(() => {
      const item = DEMO_QUESTIONS[Math.floor(Math.random() * DEMO_QUESTIONS.length)];
      const type = ["unanswered", "low_confidence", "hallucination"][Math.floor(Math.random() * 3)];
      const confidence = type === "unanswered" ? Math.round(Math.random() * 15)
        : type === "low_confidence" ? 25 + Math.round(Math.random() * 30)
        : 40 + Math.round(Math.random() * 25);
      api.detect({
        businessId: selectedBusinessId,
        agentId: agentIds.length ? agentIds[Math.floor(Math.random() * agentIds.length)] : null,
        question: item.q,
        category: item.cat,
        confidence,
        hallucinationRisk: type === "hallucination",
        language: DEMO_LANGUAGES[Math.floor(Math.random() * DEMO_LANGUAGES.length)],
        transcript: "Simulated call transcript excerpt for live-demo purposes.",
        callId: `sim_${Date.now()}`,
      }).catch(() => {});
    }, 8000);
    return () => clearInterval(interval);
  }, [liveOn, selectedBusinessId, businesses]);

  const pending = useMemo(() => questions.filter((q) => q.status === "pending"), [questions]);
  const approved = useMemo(() => questions.filter((q) => q.status === "approved"), [questions]);
  const rejected = useMemo(() => questions.filter((q) => q.status === "rejected"), [questions]);
  const learned = useMemo(() => questions.filter((q) => q.status === "learned"), [questions]);
  const duplicateGroups = useMemo(() => clusterDuplicates(pending), [pending]);

  const agentOptions = useMemo(() => {
    const fromBusiness = businesses.find((b) => b.id === selectedBusinessId)?.agents || [];
    const fromData = questions.map((q) => q.agentId).filter(Boolean);
    return [...new Set([...fromBusiness, ...fromData])];
  }, [businesses, selectedBusinessId, questions]);

  function filterItems(items) {
    return items.filter((q) => {
      const matchSearch = !search || q.question.toLowerCase().includes(search.toLowerCase());
      const matchAgent = agentFilter === "All" || q.agentId === agentFilter;
      return matchSearch && matchAgent;
    });
  }

  async function handleApprove(id, payload) {
    try {
      await api.approve(id, payload);
      fireToast("Approved — updating knowledge base…");
    } catch (err) {
      fireToast(`Approve failed: ${err.message}`);
    }
  }
  async function handleReject(id) {
    try {
      await api.reject(id);
      fireToast("Question rejected — no KB change made");
    } catch (err) {
      fireToast(`Reject failed: ${err.message}`);
    }
  }
  async function handleMerge(targetId, sourceId) {
    try {
      await api.merge(targetId, sourceId);
      fireToast("Duplicate merged into primary question");
    } catch (err) {
      fireToast(`Merge failed: ${err.message}`);
    }
  }
  async function handlePatch(id, patch) {
    setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, ...patch } : q))); // optimistic
    try {
      await api.update(id, patch);
    } catch (err) {
      fireToast(`Update failed: ${err.message}`);
    }
  }

  return (
    <div style={{
      fontFamily: "'Inter', sans-serif", background: COLORS.bg, color: COLORS.text,
      minHeight: "100vh", display: "flex", width: "100%", position: "relative",
    }}>
      <Sidebar
        view={view} setView={setView} pendingCount={pending.length}
        liveOn={liveOn} setLiveOn={setLiveOn} scanPulse={scanPulse} connected={connected}
      />

      <main style={{ flex: 1, minWidth: 0, padding: "28px 32px 60px", maxWidth: 1180, margin: "0 auto" }}>
        {loadError && (
          <div style={{
            background: COLORS.red + "18", border: `1px solid ${COLORS.red}55`, borderRadius: 10,
            padding: "12px 16px", marginBottom: 20, fontSize: 13, color: COLORS.red,
          }}>
            Couldn't reach the backend ({loadError}). Make sure the API server is running, MongoDB is connected, and VITE_API_URL points to the right place.
          </div>
        )}

        {!loadError && businesses.length === 0 && !loading && (
          <div style={{
            background: COLORS.amber + "18", border: `1px solid ${COLORS.amber}55`, borderRadius: 10,
            padding: "12px 16px", marginBottom: 20, fontSize: 13, color: COLORS.amber,
          }}>
            No businesses found. Run <code>npm run seed</code> in the backend to create demo data, or connect your own business records.
          </div>
        )}

        {loading ? (
          <div style={{ color: COLORS.faint, fontSize: 13 }}>Loading…</div>
        ) : (
          <>
            <TopBar
              search={search} setSearch={setSearch}
              businesses={businesses} selectedBusinessId={selectedBusinessId} setSelectedBusinessId={setSelectedBusinessId}
              agentOptions={agentOptions} agentFilter={agentFilter} setAgentFilter={setAgentFilter}
            />

            {view === "overview" && (
              <Overview questions={questions} pending={pending} learned={learned} duplicateGroups={duplicateGroups} setView={setView} />
            )}

            {view === "pending" && (
              <QueueView
                items={filterItems(pending)} duplicateGroups={duplicateGroups}
                expandedId={expandedId} setExpandedId={setExpandedId}
                onApprove={handleApprove} onReject={handleReject} onMerge={handleMerge} onPatch={handlePatch}
              />
            )}

            {view === "approved" && <SimpleList title="Approved Questions" items={filterItems(approved)} tone="approved" />}
            {view === "rejected" && <SimpleList title="Rejected Questions" items={filterItems(rejected)} tone="rejected" />}
            {view === "learned" && <SimpleList title="Recently Learned" items={filterItems(learned)} tone="learned" />}
            {view === "analytics" && <Analytics businessId={selectedBusinessId} refreshKey={analyticsRefresh} />}
          </>
        )}
      </main>

      {toast && (
        <div style={{
          position: "fixed", bottom: 24, right: 24, background: COLORS.panelRaised,
          border: `1px solid ${COLORS.border}`, borderRadius: 10, padding: "12px 16px",
          display: "flex", alignItems: "center", gap: 10, boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
          fontSize: 13, maxWidth: 340, zIndex: 50,
        }}>
          <Sparkles size={15} color={COLORS.cyan} style={{ flexShrink: 0 }} />
          <span style={{ color: COLORS.text }}>{toast}</span>
        </div>
      )}
    </div>
  );
}
