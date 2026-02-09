import { useContext, useEffect, useMemo, useState } from "react"
import { AuthContext } from "../auth/AuthContext"
import api from "../api/api"

export default function Dashboard() {
  const { user } = useContext(AuthContext)
  const isSuper = user?.role === "super_admin"

  const [stats, setStats] = useState({
    today_total: 0,
    today_active: 0,
    today_resolved: 0,
  })
  const [loading, setLoading] = useState(true)

  const endpoint = useMemo(() => {
    if (isSuper) return "/admin/statistics/overview"
    if (user?.agency_id) return `/agency/${user.agency_id}/statistics`
    return null
  }, [isSuper, user?.agency_id])

  useEffect(() => {
    const load = async () => {
      if (!endpoint) {
        setLoading(false)
        return
      }

      setLoading(true)
      try {
        const res = await api.get(endpoint)
        const data = res.data

        // ✅ SUPER ADMIN response shape
        // { today_total, today_active, today_resolved, ... }
        if (isSuper) {
          setStats({
            today_total: Number(data?.today_total ?? 0),
            today_active: Number(data?.today_active ?? 0),
            today_resolved: Number(data?.today_resolved ?? 0),
          })
          return
        }

        // ✅ AGENCY ADMIN response shape
        // if your agency statistics returns today_* directly use them, otherwise fallback
        setStats({
          today_total: Number(data?.today_total ?? data?.today_alerts ?? 0),
          today_active: Number(data?.today_active ?? 0),
          today_resolved: Number(data?.today_resolved ?? 0),
        })
      } catch (e) {
        console.error("Dashboard load failed:", e)
        setStats({ today_total: 0, today_active: 0, today_resolved: 0 })
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [endpoint, isSuper])

  if (loading) return <p style={{ padding: 20 }}>Loading dashboard…</p>

  return (
    <div style={page}>
      {/* HERO */}
      <div style={hero}>
        <div style={{ display: "grid", gap: 8 }}>
          <div style={brand}>SafeConnect</div>
          <div style={tagline}>Emergency Response Management System</div>
          <div style={welcome}>
            {isSuper ? "System Overview" : "Agency Overview"} — Welcome back,{" "}
            <b>{user?.full_name || "Admin"}</b>
          </div>
        </div>

        <div style={heroHint}>
          Live insights • Faster decisions • Safer communities
        </div>
      </div>

      {/* STATS */}
      <div style={grid}>
        <StatCard
          title="Alerts Today"
          value={stats.today_total}
          hint="All alerts created today"
        />
        <StatCard
          title="Active Today"
          value={stats.today_active}
          hint="Open alerts that are still active"
        />
        <StatCard
          title="Resolved Today"
          value={stats.today_resolved}
          hint="Alerts marked resolved today"
        />
      </div>

      <div style={footer}>Real-time awareness saves lives.</div>
    </div>
  )
}

/* ---------------- Components ---------------- */

function StatCard({ title, value, hint }) {
  return (
    <div style={card}>
      <div style={cardTop}>
        <div style={cardTitle}>{title}</div>
        <div style={pill}>Today</div>
      </div>

      <div style={cardValue}>{value}</div>
      <div style={cardHint}>{hint}</div>
    </div>
  )
}

/* ---------------- Styles ---------------- */

const page = {
  padding: 24,
  maxWidth: 1100,
}

const hero = {
  padding: 26,
  borderRadius: 18,
  border: "1px solid #ececec",
  background: "linear-gradient(180deg, #ffffff, #fafafa)",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 16,
  flexWrap: "wrap",
  marginBottom: 18,
}

const brand = {
  fontSize: 34,
  fontWeight: 900,
  letterSpacing: 0.3,
  color: "#111",
}

const tagline = {
  fontSize: 14,
  color: "#666",
  fontWeight: 600,
}

const welcome = {
  fontSize: 14,
  color: "#222",
}
const heroHint = {
  fontSize: 12,
  color: "#666",
  border: "1px solid #eee",
  background: "#fff",
  padding: "10px 12px",
  borderRadius: 999,
  fontWeight: 700,
}

const grid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
  gap: 16,
}

const card = {
  background: "#fff",
  borderRadius: 18,
  padding: 18,
  border: "1px solid #eee",
  boxShadow: "0 6px 18px rgba(0,0,0,0.04)",
  display: "grid",
  gap: 10,
}

const cardTop = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 10,
}

const cardTitle = {
  fontSize: 13,
  fontWeight: 900,
  color: "#333",
  textTransform: "uppercase",
  letterSpacing: 0.8,
}

const pill = {
  fontSize: 11,
  fontWeight: 800,
  color: "#111",
  background: "#f4f4f5",
  border: "1px solid #eee",
  padding: "6px 10px",
  borderRadius: 999,
}

const cardValue = {
  fontSize: 44,
  fontWeight: 900,
  color: "#111",
  lineHeight: 1,
}

const cardHint = {
  fontSize: 12,
  color: "#666",
  lineHeight: 1.4,
}

const footer = {
  marginTop: 22,
  fontSize: 12,
  color: "#777",
  textAlign: "center",
}