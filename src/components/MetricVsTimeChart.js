import { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="metric-vs-time-tooltip">
      <p className="metric-vs-time-tooltip-label">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} style={{ color: p.stroke }}>
          {p.name}: <strong>{Number(p.value).toLocaleString()}</strong>
        </p>
      ))}
    </div>
  );
}

export default function MetricVsTimeChart({ data, metric }) {
  const [enlarged, setEnlarged] = useState(false);

  if (!data?.length) return null;

  const label = metric ? metric.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase()) : 'Value';

  const chart = (
    <ResponsiveContainer width="100%" height={enlarged ? 400 : 280}>
      <LineChart
        data={data}
        margin={{ top: 8, right: 16, left: 0, bottom: 24 }}
      >
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="rgba(255,255,255,0.07)"
          vertical={false}
        />
        <XAxis
          dataKey="date"
          tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 10 }}
          axisLine={{ stroke: 'rgba(255,255,255,0.12)' }}
          tickLine={false}
          tickFormatter={(v) => {
            try {
              const d = new Date(v);
              return isNaN(d) ? v : d.toLocaleDateString([], { month: 'short', year: '2-digit', day: 'numeric' });
            } catch {
              return v;
            }
          }}
        />
        <YAxis
          tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          width={55}
          tickFormatter={(v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(1)}k` : v)}
        />
        <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
        <Line
          type="monotone"
          dataKey="value"
          name={label}
          stroke="#818cf8"
          strokeWidth={2}
          dot={{ fill: '#818cf8', r: 3 }}
          activeDot={{ r: 5 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );

  return (
    <div className={`metric-vs-time-wrap ${enlarged ? 'enlarged' : ''}`}>
      <p className="metric-vs-time-label">
        {label} vs Time
      </p>
      <div
        className="metric-vs-time-chart-click"
        onClick={() => setEnlarged(true)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && setEnlarged(true)}
      >
        {chart}
      </div>
      <div className="metric-vs-time-actions">
        <button
          type="button"
          className="metric-vs-time-btn"
          onClick={() => setEnlarged(!enlarged)}
        >
          {enlarged ? 'Shrink' : 'Enlarge'}
        </button>
        <a
          href={dataToSvgUrl(data, metric)}
          download={`${metric}-vs-time.svg`}
          className="metric-vs-time-btn"
        >
          Download
        </a>
      </div>
      {enlarged && (
        <div
          className="metric-vs-time-overlay"
          onClick={() => setEnlarged(false)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Escape' && setEnlarged(false)}
        />
      )}
    </div>
  );
}

function dataToSvgUrl(data, metric) {
  if (!data?.length) return '#';
  const w = 600;
  const h = 300;
  const pad = { top: 20, right: 30, bottom: 40, left: 50 };
  const xMin = Math.min(...data.map((d) => new Date(d.date).getTime()));
  const xMax = Math.max(...data.map((d) => new Date(d.date).getTime()));
  const yMin = 0;
  const yMax = Math.max(...data.map((d) => d.value), 1);
  const scaleX = (v) => pad.left + ((v - xMin) / (xMax - xMin || 1)) * (w - pad.left - pad.right);
  const scaleY = (v) => h - pad.bottom - ((v - yMin) / (yMax - yMin || 1)) * (h - pad.top - pad.bottom);
  const pts = data
    .map((d) => `${scaleX(new Date(d.date).getTime())},${scaleY(d.value)}`)
    .join(' ');
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <polyline fill="none" stroke="#818cf8" stroke-width="2" points="${pts}"/>
  <line x1="${pad.left}" y1="${h - pad.bottom}" x2="${w - pad.right}" y2="${h - pad.bottom}" stroke="rgba(255,255,255,0.12)"/>
  <line x1="${pad.left}" y1="${pad.top}" x2="${pad.left}" y2="${h - pad.bottom}" stroke="rgba(255,255,255,0.12)"/>
</svg>`;
  return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
}
