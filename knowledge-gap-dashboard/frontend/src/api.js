const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

async function request(path, options = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed: ${res.status}`);
  }
  return data;
}

function qs(params = {}) {
  const clean = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "" && v !== "All");
  const s = new URLSearchParams(clean).toString();
  return s ? `?${s}` : "";
}

export const api = {
  API_URL,

  listBusinesses: () => request("/api/businesses").then((d) => d.businesses),

  listQuestions: (businessId, filters = {}) =>
    request(`/api/questions${qs({ businessId, ...filters })}`).then((d) => d.questions),

  duplicates: (businessId) =>
    request(`/api/questions/duplicates${qs({ businessId })}`).then((d) => d.groups),

  detect: (payload) => request("/api/questions/detect", { method: "POST", body: JSON.stringify(payload) }),

  update: (id, patch) => request(`/api/questions/${id}`, { method: "PATCH", body: JSON.stringify(patch) }).then((d) => d.question),

  approve: (id, payload) => request(`/api/questions/${id}/approve`, { method: "POST", body: JSON.stringify(payload) }),

  reject: (id) => request(`/api/questions/${id}/reject`, { method: "POST" }).then((d) => d.question),

  merge: (targetId, sourceId) => request(`/api/questions/${targetId}/merge`, { method: "POST", body: JSON.stringify({ sourceId }) }).then((d) => d.question),

  analyticsSummary: (businessId) => request(`/api/analytics/summary${qs({ businessId })}`),
  analyticsTopGaps: (businessId) => request(`/api/analytics/top-gaps${qs({ businessId })}`).then((d) => d.topGaps),
  analyticsConfidence: (businessId) => request(`/api/analytics/confidence-distribution${qs({ businessId })}`).then((d) => d.distribution),
  analyticsAgents: (businessId) => request(`/api/analytics/agents${qs({ businessId })}`).then((d) => d.agents),
  analyticsDetectionMix: (businessId) => request(`/api/analytics/detection-mix${qs({ businessId })}`).then((d) => d.mix),
  analyticsGrowth: (businessId) => request(`/api/analytics/growth${qs({ businessId })}`).then((d) => d.growth),

  kbArticles: (businessId) => request(`/api/kb${qs({ businessId })}`).then((d) => d.articles),
};
