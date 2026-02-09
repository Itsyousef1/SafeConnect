import { useContext, useEffect, useMemo, useState } from "react";
import api from "../api/api";
import { AuthContext } from "../auth/AuthContext";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

const timeOptions = [
  { label: "All Time", value: "all" },
  { label: "Today", value: "today" },
  { label: "This Week", value: "week" },
  { label: "This Month", value: "month" },
];

export default function Statistics() {
  const { user } = useContext(AuthContext);
  const isSuper = user?.role === "super_admin";
  const agencyId = user?.agency_id;

  const [range, setRange] = useState("all");
  const [overview, setOverview] = useState(null);
  const [agencies, setAgencies] = useState([]);
  const [selectedAgency, setSelectedAgency] = useState(null);

  const [loadingOverview, setLoadingOverview] = useState(false);
  const [loadingAgencies, setLoadingAgencies] = useState(false);
  const [error, setError] = useState("");

  // Decide endpoints based on role
  const endpoints = useMemo(() => {
    if (isSuper) {
      return {
        overview: `/admin/statistics/overview?range=${range}`,
        agencies: `/admin/statistics/agencies`,
      };
    }
    // agency admin
    return {
      overview: `/agency/${agencyId}/statistics?range=${range}`,
      agencies: null,
    };
  }, [isSuper, agencyId, range]);

  // Load Overview
  const loadOverview = async () => {
    setError("");
    setLoadingOverview(true);

    try {
      if (!isSuper && !agencyId) {
        setError("Agency ID not found for this user.");
        setOverview(null);
        return;
      }

      const res = await api.get(endpoints.overview);

      // Support both response shapes:
      // 1) { total_alerts, active_alerts, resolved_alerts }
      // 2) { success:true, statistics:{ total, active, resolved } }
      const data = res.data;

      const normalized = data?.statistics
        ? {
            total_alerts: data.statistics.total ?? 0,
            active_alerts: data.statistics.active ?? 0,
            resolved_alerts: data.statistics.resolved ?? 0,
          }
        : {
            total_alerts: data?.total_alerts ?? 0,
            active_alerts: data?.active_alerts ?? 0,
            resolved_alerts: data?.resolved_alerts ?? 0,
          };

      setOverview(normalized);
    } catch (e) {
      const msg =
        e?.response?.data?.message ||
        `Failed to load statistics (${e?.response?.status || "unknown"})`;
      setError(msg);
      setOverview(null);
    } finally {
      setLoadingOverview(false);
    }
  };

  // Load Agencies (Super Admin only)
  const loadAgencies = async () => {
    if (!isSuper) return;

    setLoadingAgencies(true);
    setError("");

    try {
      const res = await api.get(endpoints.agencies);

      // Support both:
      // 1) array directly
      // 2) { agencies: [...] }
      const list = Array.isArray(res.data) ? res.data : res.data?.agencies || [];

      setAgencies(list);
      if (list.length && !selectedAgency) setSelectedAgency(list[0]);
    } catch (e) {
      const msg =
        e?.response?.data?.message ||
        `Failed to load agencies (${e?.response?.status || "unknown"})`;
      setError(msg);
      setAgencies([]);
    } finally {
      setLoadingAgencies(false);
    }
  };

  useEffect(() => {
    loadOverview();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, isSuper, agencyId]);

  useEffect(() => {
    loadAgencies();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSuper]);

  // ✅ UPDATED EXPORT (Better "designed" CSV content)
  const exportCSV = () => {
    if (!overview) return;

    const now = new Date().toLocaleString();

    const rows = [
      ["SafeConnect Statistics Export"],
      ["Generated At", now],
      ["Range", range],
      ["Role", isSuper ? "Super Admin" : "Agency Admin"],
      ...(isSuper ? [] : [["Agency ID", agencyId]]),
      [],
      ["Metric", "Value"],
      ["Total Alerts", overview.total_alerts],
      ["Active Alerts", overview.active_alerts],
      ["Resolved Alerts", overview.resolved_alerts],
    ];

    const csv = rows
      .map((r) =>
        r
          .map((cell) => `"${String(cell ?? "").replaceAll('"', '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `statistics_${range}_${Date.now()}.csv`;
    a.click();

    URL.revokeObjectURL(url);
  };

  const loading = loadingOverview || (isSuper && loadingAgencies);

  const chartData = overview
    ? [
        { name: "Total", value: overview.total_alerts },
        { name: "Active", value: overview.active_alerts },
        { name: "Resolved", value: overview.resolved_alerts },
      ]
    : [];

  return (
    <div style={styles.page}>
      <div style={styles.headerRow}>
        <div>
          <h2 style={styles.title}>Statistics</h2>
          <p style={styles.subtitle}>
            View alerts overview and export a report.
          </p>
        </div>

        <div style={styles.rightHeader}>
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            style={styles.select}
          >
            {timeOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          {/* ✅ Redesigned Export Button */}
          <button
            onClick={exportCSV}
            disabled={!overview}
            style={{
              ...styles.exportBtn,
              background: overview ? "#111827" : "#9ca3af",
              cursor: overview ? "pointer" : "not-allowed",
            }}
          >
            ⬇ Export CSV
          </button>
        </div>
      </div>

      {/* Loading / Error */}
      {loading && <p style={styles.infoText}>Loading statistics…</p>}

      {error && <p style={styles.errorText}>{error}</p>}

      {/* Overview */}
      {!loading && overview && (
        <>
          <div style={styles.statsGrid}>
            <StatCard title="Total Alerts" value={overview.total_alerts} />
            <StatCard title="Active Alerts" value={overview.active_alerts} />
            <StatCard title="Resolved Alerts" value={overview.resolved_alerts} />
          </div>

          <div style={styles.chartsGrid}>
            <div style={styles.chartCard}>
              <h4 style={styles.cardTitle}>Bar Chart</h4>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div style={styles.chartCard}>
              <h4 style={styles.cardTitle}>Line Chart</h4>
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Line dataKey="value" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}

      
    </div>
  );
}

function StatCard({ title, value }) {
  return (
    <div style={styles.statCard}>
      <div style={styles.statTop}>
        <span style={styles.statTitle}>{title}</span>
      </div>
      <div style={styles.statValue}>{value}</div>
    </div>
  );
}

const styles = {
  page: {
    padding: 24,
    background: "#f8fafc",
    minHeight: "100vh",
  },
  headerRow: {
    display: "flex",
    justifyContent: "space-between",
    gap: 16,
    flexWrap: "wrap",
    alignItems: "center",
    marginBottom: 14,
  },
  title: {
    margin: 0,
    fontSize: 26,
    fontWeight: 800,
    color: "#0f172a",
  },
  subtitle: {
    margin: "6px 0 0",
    color: "#64748b",
    fontSize: 14,
  },
  rightHeader: {
    display: "flex",
    gap: 10,
    alignItems: "center",
    flexWrap: "wrap",
  },
  select: {
    padding: "10px 12px",
    borderRadius: 10,
    border: "1px solid #e5e7eb",
    background: "white",
    outline: "none",
  },
  exportBtn: {
    padding: "10px 14px",
    borderRadius: 10,
    border: "1px solid #e5e7eb",
    color: "white",
    fontWeight: 700,
    boxShadow: "0 8px 20px rgba(0,0,0,0.10)",
  },
  infoText: {
    marginTop: 16,
    color: "#334155",
  },
  errorText: {
    marginTop: 16,
    color: "crimson",
    fontWeight: 600,
  },
  statsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
    gap: 14,
    marginTop: 18,
  },
  statCard: {
    background: "white",
    border: "1px solid #e5e7eb",
    borderRadius: 14,
    padding: 16,
    boxShadow: "0 10px 30px rgba(15,23,42,0.06)",
  },
  statTop: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statTitle: {
    color: "#475569",
    fontWeight: 700,
    fontSize: 13,
  },
  statValue: {
    marginTop: 10,
    fontSize: 30,
    fontWeight: 900,
    color: "#0f172a",
  },
  chartsGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
    gap: 16,
    marginTop: 18,
  },
  chartCard: {
    background: "white",
    border: "1px solid #e5e7eb",
    borderRadius: 14,
    padding: 16,
    boxShadow: "0 10px 30px rgba(15,23,42,0.06)",
  },
  cardTitle: {
    margin: "0 0 10px",
    fontSize: 14,
    fontWeight: 800,
    color: "#0f172a",
  },
  sectionTitle: {
    margin: "0 0 10px",
    fontSize: 16,
    fontWeight: 900,
    color: "#0f172a",
  },
  agencyGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
    gap: 12,
    marginTop: 10,
  },
  agencyCard: {
    padding: 14,
    borderRadius: 14,
    border: "1px solid #e5e7eb",
    background: "white",
    cursor: "pointer",
    boxShadow: "0 10px 30px rgba(15,23,42,0.06)",
  },
  badge: {
    fontSize: 12,
    padding: "4px 10px",
    borderRadius: 999,
    background: "#0f172a",
    color: "white",
    fontWeight: 700,
  },
  smallText: {
    marginTop: 8,
    color: "#64748b",
    fontSize: 12,
  },
  selectedBox: {
    marginTop: 14,
    padding: 12,
    borderRadius: 12,
    border: "1px dashed #cbd5e1",
    background: "#ffffff",
    color: "#0f172a",
  },
};