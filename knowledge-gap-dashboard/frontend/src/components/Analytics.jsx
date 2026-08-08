import React, { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Legend, AreaChart, Area, PieChart, Pie, Cell,
} from "recharts";
import { COLORS, DETECTION_TYPES } from "../constants.js";
import { SectionHeader, ChartPanel, tooltipStyle } from "./Primitives.jsx";
import { api } from "../api.js";

export default function Analytics({ businessId, refreshKey }) {
  const [topGaps, setTopGaps] = useState([]);
  const [confidenceDist, setConfidenceDist] = useState([]);
  const [agents, setAgents] = useState([]);
  const [growth, setGrowth] = useState([]);
  const [mix, setMix] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!businessId) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([
      api.analyticsTopGaps(businessId),
      api.analyticsConfidence(businessId),
      api.analyticsAgents(businessId),
      api.analyticsGrowth(businessId),
      api.analyticsDetectionMix(businessId),
    ]).then(([tg, cd, ag, gr, mx]) => {
      if (cancelled) return;
      setTopGaps(tg.map((g) => ({ ...g, question: g.question.length > 28 ? g.question.slice(0, 28) + "…" : g.question })));
      setConfidenceDist(cd);
      setAgents(ag);
      setGrowth(gr);
      setMix(mx.map((m) => ({
        name: DETECTION_TYPES.find((d) => d.key === m.type)?.label || m.type,
        value: m.count,
        color: DETECTION_TYPES.find((d) => d.key === m.type)?.color || COLORS.muted,
      })));
    }).catch(() => {}).finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [businessId, refreshKey]);

  return (
    <div>
      <SectionHeader title="Analytics" count={null} />
      {loading && <div style={{ color: COLORS.faint, fontSize: 13 }}>Loading analytics…</div>}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <ChartPanel title="Most frequently unanswered questions">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={topGaps} layout="vertical" margin={{ left: 8, right: 16, top: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={COLORS.borderSoft} horizontal={false} />
              <XAxis type="number" tick={{ fill: COLORS.faint, fontSize: 11 }} axisLine={{ stroke: COLORS.border }} tickLine={false} />
              <YAxis dataKey="question" type="category" width={150} tick={{ fill: COLORS.muted, fontSize: 11 }} axisLine={{ stroke: COLORS.border }} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="occurrences" fill={COLORS.amber} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartPanel>

        <ChartPanel title="AI confidence distribution">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={confidenceDist} margin={{ left: 0, right: 16, top: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={COLORS.borderSoft} vertical={false} />
              <XAxis dataKey="range" tick={{ fill: COLORS.faint, fontSize: 11 }} axisLine={{ stroke: COLORS.border }} tickLine={false} />
              <YAxis tick={{ fill: COLORS.faint, fontSize: 11 }} axisLine={{ stroke: COLORS.border }} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="count" fill={COLORS.cyan} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartPanel>

        <ChartPanel title="Learning growth (cumulative questions learned)">
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={growth} margin={{ left: 0, right: 16, top: 4, bottom: 4 }}>
              <defs>
                <linearGradient id="growthFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={COLORS.green} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={COLORS.green} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={COLORS.borderSoft} vertical={false} />
              <XAxis dataKey="day" tick={{ fill: COLORS.faint, fontSize: 10.5 }} axisLine={{ stroke: COLORS.border }} tickLine={false} />
              <YAxis tick={{ fill: COLORS.faint, fontSize: 11 }} axisLine={{ stroke: COLORS.border }} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Area type="monotone" dataKey="learned" stroke={COLORS.green} fill="url(#growthFill)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartPanel>

        <ChartPanel title="Agent-wise breakdown">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={agents} margin={{ left: 0, right: 16, top: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={COLORS.borderSoft} vertical={false} />
              <XAxis dataKey="agent" tick={{ fill: COLORS.faint, fontSize: 10.5 }} axisLine={{ stroke: COLORS.border }} tickLine={false} />
              <YAxis tick={{ fill: COLORS.faint, fontSize: 11 }} axisLine={{ stroke: COLORS.border }} tickLine={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 11.5, color: COLORS.muted }} />
              <Bar dataKey="pending" name="Pending" fill={COLORS.amber} radius={[4, 4, 0, 0]} />
              <Bar dataKey="learned" name="Learned" fill={COLORS.green} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartPanel>

        <ChartPanel title="Detection type mix" span={2}>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={mix} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={82} paddingAngle={3}>
                {mix.map((d, i) => <Cell key={i} fill={d.color} stroke={COLORS.panel} strokeWidth={2} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend layout="vertical" verticalAlign="middle" align="right" wrapperStyle={{ fontSize: 12, color: COLORS.muted }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartPanel>
      </div>
    </div>
  );
}
