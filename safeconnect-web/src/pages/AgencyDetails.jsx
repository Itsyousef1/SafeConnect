import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/api";

const timeOptions = [
  { label: "All Time", value: "all" },
  { label: "Today", value: "today" },
  { label: "This Week", value: "week" },
  { label: "This Month", value: "month" },
];

export default function AgencyDetails() {
  const { agencyId } = useParams();
  const navigate = useNavigate();

  const [agency, setAgency] = useState(null);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [range, setRange] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAgency = async (selectedRange) => {
    setLoading(true);
    try {
      const res = await api.get(
        `/admin/agencies/${agencyId}?range=${selectedRange}`
      );

      setAgency(res.data.agency);
      setUsers(res.data.users || []);
      setStats(res.data.stats);
    } catch (err) {
      console.error(err);
      setError("Failed to load agency details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAgency(range);
  }, [agencyId, range]);

  if (loading) return <p>Loading agency details...</p>;
  if (error) return <p style={{ color: "red" }}>{error}</p>;

  return (
    <div>
      {/* Back */}
      <button onClick={() => navigate(-1)} style={backBtn}>
        ← Back
      </button>

      {/* Header */}
      <h2>{agency.name}</h2>
      <p><strong>Type:</strong> {agency.type}</p>
      <p><strong>Email:</strong> {agency.email}</p>
      <p><strong>Phone:</strong> {agency.phone}</p>

      {/* Time Filter */}
      <div style={{ margin: "15px 0" }}>
        <label>
          Time Range:{" "}
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
          >
            {timeOptions.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Stats */}
      <div style={statsGrid}>
        <StatCard title="Total Alerts" value={stats.total_alerts} />
        <StatCard title="Active Alerts" value={stats.active_alerts} />
        <StatCard title="Resolved Alerts" value={stats.resolved_alerts} />
      </div>

      {/* Users */}
      <h3>Agency Users</h3>

      {users.length === 0 ? (
        <p>No users assigned to this agency.</p>
      ) : (
        <table style={table}>
          <thead>
            <tr>
              <th style={th}>Name</th>
              <th style={th}>Email</th>
              <th style={th}>Role</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td style={td}>{u.full_name}</td>
                <td style={td}>{u.email}</td>
                <td style={td}>{u.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

/* ---------- Components ---------- */

function StatCard({ title, value }) {
  return (
    <div style={card}>
      <h4>{title}</h4>
      <p style={{ fontSize: "26px", fontWeight: "bold" }}>{value}</p>
    </div>
  );
}

/* ---------- Styles ---------- */

const backBtn = {
  marginBottom: "15px",
};

const statsGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(3, 1fr)",
  gap: "15px",
  margin: "20px 0",
};

const card = {
  padding: "15px",
  background: "#f9f9f9",
  border: "1px solid #ddd",
  borderRadius: "6px",
  textAlign: "center",
};

const table = {
  width: "100%",
  borderCollapse: "collapse",
  background: "#fff",
};

const th = {
  textAlign: "left",
  padding: "10px",
  borderBottom: "1px solid #ddd",
};

const td = {
  padding: "10px",
  borderBottom: "1px solid #eee",
};