import { useContext, useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import api from "../api/api"
import { AuthContext } from "../auth/AuthContext"

export default function Alerts() {
  const { user } = useContext(AuthContext)

  const isSuper = user?.role === "super_admin"
  const agencyId = user?.agency_id

  const [alerts, setAlerts] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)

  // Filters
  const [statusFilter, setStatusFilter] = useState("")
  const [typeFilter, setTypeFilter] = useState("") // super only
  const [agencyFilter, setAgencyFilter] = useState("") // super only

  // Super admin agency list (for assign + filter)
  const [agencies, setAgencies] = useState([])
  const [agenciesLoading, setAgenciesLoading] = useState(false)

  // Assign modal (super admin)
  const [assignOpen, setAssignOpen] = useState(false)
  const [assignAlert, setAssignAlert] = useState(null)
  const [assignAgencyId, setAssignAgencyId] = useState("")
  const [assignLoading, setAssignLoading] = useState(false)

  const endpoint = useMemo(() => {
    if (!user) return null
    return isSuper ? "/admin/alerts" : `/agency/${agencyId}/alerts`
  }, [isSuper, agencyId, user])

  // Load agencies (super admin only)
  useEffect(() => {
    if (!isSuper) return

    const loadAgencies = async () => {
      setAgenciesLoading(true)
      try {
        const res = await api.get("/admin/agencies")
        const data = res.data
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.agencies)
          ? data.agencies
          : Array.isArray(data?.data)
          ? data.data
          : []
        setAgencies(list)
      } catch {
        setAgencies([])
      } finally {
        setAgenciesLoading(false)
      }
    }

    loadAgencies()
  }, [isSuper])

  const fetchAlerts = async () => {
    if (!endpoint) return
    setLoading(true)
    try {
      const params = {
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(isSuper && typeFilter ? { type: typeFilter } : {}),
        ...(isSuper && agencyFilter ? { agency_id: agencyFilter } : {}),
      }

      const res = await api.get(endpoint, { params })
      const data = res.data

      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.alerts)
        ? data.alerts
        : Array.isArray(data?.data)
        ? data.data
        : []

      setAlerts(list)
      setMeta(data?.meta || null)
    } catch (e) {
      setAlerts([])
      setMeta(null)
      window.alert(e?.response?.data?.message || "Failed to load alerts")
    } finally {
      setLoading(false)
    }
  }

  // Load alerts when filters change
  useEffect(() => {
    fetchAlerts()
    // eslint-disable-next-line
  }, [endpoint, statusFilter, typeFilter, agencyFilter, isSuper])

  const onReset = () => {
    setStatusFilter("")
    setTypeFilter("")
    setAgencyFilter("")
  }

  // Quick status update (agency admin only)
  const quickUpdateStatus = async (alertId, status) => {
    try {
      await api.post(`/agency/alerts/${alertId}/status`, { status })
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, status } : a))
      )
    } catch (e) {
      window.alert(e?.response?.data?.message || "Failed to update status")
    }
  }

  // Assign modal controls
  const openAssign = (a) => {
    setAssignAlert(a)
    setAssignAgencyId("")
    setAssignOpen(true)
  }

  const closeAssign = () => {
    setAssignOpen(false)
    setAssignAlert(null)
    setAssignAgencyId("")
  }

  // Assign alert -> agency (super admin)
  const doAssign = async () => {
    if (!assignAlert?.id) return
    if (!assignAgencyId) {
      window.alert("Select an agency first.")
      return
    }

    setAssignLoading(true)
    try {
      await api.post(`/admin/alerts/${assignAlert.id}/assign`, {
        agency_id: Number(assignAgencyId),
      })
      closeAssign()
      await fetchAlerts()
    } catch (e) {
      window.alert(e?.response?.data?.message || "Assign failed")
    } finally {
      setAssignLoading(false)
    }
  }

  const heroTitle = "Alerts Center"
  const heroSubtitle = isSuper
    ? "Monitor and manage alerts across all agencies."
    : "Monitor and manage alerts for your agency."

  return (
    <div style={page}>
      {/* HERO (same style as Dashboard) */}
      <div style={hero}>
        <div style={{ display: "grid", gap: 8 }}>
          <div style={heroTitleStyle}>{heroTitle}</div>
          <div style={heroSubtitleStyle}>{heroSubtitle}</div>
          <div style={heroMeta}>
            {isSuper ? "System View" : "Agency View"} • Updated in real-time
          </div>
        </div>

        <div style={heroBadge}>
          <span style={{ fontWeight: 900 }}>{alerts.length}</span>&nbsp;alerts
          {meta?.total ? (
            <span style={{ color: "#666" }}>
              &nbsp;• total <b>{meta.total}</b>
            </span>
          ) : null}
        </div>
      </div>

      {/* FILTERS CARD */}
      <div style={panel}>
        <div style={panelTop}>
          <div style={panelTitle}>Filters</div>
          <button onClick={onReset} style={btnLight}>
            Reset
          </button>
        </div>

        <div style={filtersRow}>
          <div style={field}>
            <div style={labelSmall}>Status</div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={select}
            >
              <option value="">All</option>
              <option value="Sent">Sent</option>
              <option value="Active">Active</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

          {isSuper && (
            <>
              <div style={field}>
                <div style={labelSmall}>Type</div>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  style={select}
                >
                  <option value="">All</option>
                  <option value="Fire">Fire</option>
                  <option value="Medical">Medical</option>
                  <option value="Police">Police</option>
                  <option value="SOS">SOS</option>
                </select>
              </div>

              <div style={field}>
                <div style={labelSmall}>Agency</div>
                <select
                  value={agencyFilter}
                  onChange={(e) => setAgencyFilter(e.target.value)}
                  style={select}
                  disabled={agenciesLoading}
                >
                  <option value="">All</option>
                  {agencies.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.type})
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
        </div>
      </div>

      {/* TABLE */}
      {loading ? (
        <div style={panel}>
          <p style={{ margin: 0, color: "#555", fontWeight: 700 }}>
            Loading alerts…
          </p>
        </div>
      ) : alerts.length === 0 ? (
        <div style={panel}>
          <p style={{ margin: 0, color: "#555", fontWeight: 700 }}>
            No alerts found.
          </p>
        </div>
      ) : (
        <div style={tableWrap}>
          <div style={tableHeader}>
            <div style={panelTitle}>Alerts List</div>
            <div style={tableHint}>Click View to open full details.</div>
          </div>

          <table style={table}>
            <thead>
              <tr>
                <th style={th}>ID</th>
                <th style={th}>Type</th>
                <th style={th}>Status</th>
                <th style={th}>Confidence</th>
                <th style={th}>Created</th>
                {isSuper && <th style={th}>Agency</th>}
                {!isSuper && <th style={th}>Quick Status</th>}
                <th style={th}>Actions</th>
              </tr>
            </thead>

            <tbody>
              {alerts.map((a) => (
                <tr key={a.id}>
                  <td style={tdStrong}>#{a.id}</td>

                  <td style={td}>
                    <span style={pill(typeColor(a.type))}>{a.type || "-"}</span>
                  </td>

                  <td style={td}>
                    <span style={pill(statusColor(a.status))}>
                      {a.status || "-"}
                    </span>
                  </td>

                  <td style={td}>
                    {a.category_confidence !== null &&
                    a.category_confidence !== undefined
                      ? `${a.category_confidence}%`
                      : "-"}
                  </td>

                  <td style={td}>{formatDate(a.created_at)}</td>

                  {isSuper && (
                    <td style={td}>
                      {a.agency?.name || a.agency_name || a.agency_id || "-"}
                    </td>
                  )}

                  {!isSuper && (
                    <td style={td}>
                      <select
                        value={a.status || "Sent"}
                        onChange={(e) => quickUpdateStatus(a.id, e.target.value)}
                        style={miniSelect}
                        disabled={String(a.status).toLowerCase() === "resolved"}
                      >
                        <option value="Sent">Sent</option>
                        <option value="Active">Active</option>
                        <option value="Resolved">Resolved</option>
                      </select>
                    </td>
                  )}

                  <td style={td}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <Link to={`/alerts/${a.id}`} style={linkBtn}>
                        View
                      </Link>

                      {isSuper && (
                        <button onClick={() => openAssign(a)} style={btn}>
                          Assign
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {meta && (
            <div style={metaRow}>
              <span>
                Total: <b>{meta.total}</b>
              </span>
              <span>
                Page: <b>{meta.current_page}</b> / <b>{meta.last_page}</b>
              </span>
            </div>
          )}
        </div>
      )}

      {/* ASSIGN MODAL */}
      {assignOpen && (
        <div style={modalBackdrop} onClick={closeAssign}>
          <div style={modal} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <div>
                <div style={heroTitleStyle}>Assign Alert</div>
                <div style={heroSubtitleStyle}>
                  Choose an agency to handle this alert.
                </div>
              </div>

              <button onClick={closeAssign} style={btnLight}>
                Close
              </button>
            </div>

            <div style={{ marginTop: 14, ...panel }}>
              <div style={labelSmall}>Alert</div>
              <div style={{ fontWeight: 900, color: "#111" }}>
                #{assignAlert?.id} • {assignAlert?.type || "-"}
              </div>

              <div style={{ marginTop: 12, ...labelSmall }}>Agency</div>
              <select
                value={assignAgencyId}
                onChange={(e) => setAssignAgencyId(e.target.value)}
                style={{ ...select, width: "100%" }}
              >
                <option value="">Select agency</option>
                {agencies.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} ({a.type})
                  </option>
                ))}
              </select>

              <button
                onClick={doAssign}
                style={{ ...btn, width: "100%", marginTop: 14, opacity: assignLoading ? 0.7 : 1 }}
                disabled={assignLoading}
              >
                {assignLoading ? "Assigning…" : "Assign Now"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/* ---------------- helpers ---------------- */

function formatDate(value) {
  if (!value) return "-"
  return String(value).replace("T", " ").slice(0, 19)
}

function statusColor(status) {
  const s = String(status || "").toLowerCase()
  if (s === "active") return "#ff9800"
  if (s === "resolved") return "#2e7d32"
  if (s === "sent") return "#1976d2"
  return "#616161"
}

function typeColor(type) {
  const t = String(type || "").toLowerCase()
  if (t === "fire") return "#d32f2f"
  if (t === "medical") return "#2e7d32"
  if (t === "police") return "#1565c0"
  return "#6a1b9a"
}

/* ---------------- Dashboard-like styles ---------------- */

const page = { padding: 20, maxWidth: 1200 }

const hero = {
  padding: 20,
  borderRadius: 18,
  border: "1px solid #ececec",
  background: "linear-gradient(180deg, #ffffff, #fafafa)",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 16,
  flexWrap: "wrap",
  marginBottom: 14,
}

const heroTitleStyle = {
  fontSize: 26,
  fontWeight: 900,
  color: "#111",
  letterSpacing: 0.2,
}

const heroSubtitleStyle = {
  fontSize: 13,
  color: "#666",
  fontWeight: 700,
}

const heroMeta = {
  fontSize: 12,
  color: "#777",
  fontWeight: 600,
}

const heroBadge = {
  fontSize: 12,
  color: "#111",
  border: "1px solid #eee",
  background: "#fff",
  padding: "10px 12px",
  borderRadius: 999,
  fontWeight: 800,
}

const panel = {
  background: "#fff",
  border: "1px solid #eee",
  borderRadius: 16,
  padding: 14,
  marginBottom: 14,
}

const panelTop = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 10,
  marginBottom: 10,
}

const panelTitle = {
  fontSize: 13,
  fontWeight: 900,
  color: "#333",
  textTransform: "uppercase",
  letterSpacing: 0.8,
}

const tableHint = { fontSize: 12, color: "#666", fontWeight: 700 }

const filtersRow = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
  gap: 12,
}

const field = { display: "grid", gap: 6 }

const labelSmall = {
  fontSize: 12,
  color: "#666",
  fontWeight: 800,
  textTransform: "uppercase",
  letterSpacing: 0.7,
}

const select = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid #e6e6e6",
  background: "#fff",
  outline: "none",
  fontWeight: 700,
}

const miniSelect = {
  padding: "8px 10px",
  borderRadius: 12,
  border: "1px solid #e6e6e6",
  background: "#fff",
  fontWeight: 800,
}

const btn = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "none",
  background: "#111",
  color: "#fff",
  cursor: "pointer",
  fontWeight: 900,
}

const btnLight = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid #e6e6e6",
  background: "#fff",
  color: "#111",
  cursor: "pointer",
  fontWeight: 900,
}

const linkBtn = {
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid #e6e6e6",
  background: "#fff",
  color: "#111",
  cursor: "pointer",
  fontWeight: 900,
  textDecoration: "none",
}

const tableWrap = {
  overflowX: "auto",
  background: "#fff",
  border: "1px solid #eee",
  borderRadius: 16,
}

const tableHeader = {
  padding: 14,
  borderBottom: "1px solid #eee",
  background: "#fafafa",
  display: "flex",
  justifyContent: "space-between",
  gap: 10,
  alignItems: "center",
  flexWrap: "wrap",
}

const table = { width: "100%", borderCollapse: "collapse" }

const th = {
  textAlign: "left",
  padding: 12,
  borderBottom: "1px solid #eee",
  background: "#fafafa",
  whiteSpace: "nowrap",
  fontSize: 12,
  color: "#666",
  fontWeight: 900,
  textTransform: "uppercase",
  letterSpacing: 0.6,
}

const td = {
  padding: 12,
  borderBottom: "1px solid #f1f1f1",
  whiteSpace: "nowrap",
  verticalAlign: "middle",
  fontSize: 14,
  color: "#222",
  fontWeight: 700,
}

const tdStrong = { ...td, fontWeight: 900, color: "#111" }

const metaRow = {
  display: "flex",
  justifyContent: "space-between",
  padding: 12,
  gap: 10,
  fontSize: 13,
  color: "#444",
  fontWeight: 700,
}

const pill = (color) => ({
  display: "inline-block",
  padding: "6px 10px",
  borderRadius: 999,
  border: `1px solid ${color}33`,
  background: `${color}14`,
  color,
  fontWeight: 900,
  fontSize: 12,
})

const modalBackdrop = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.35)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 16,
  zIndex: 50,
}

const modal = {
  width: "100%",
  maxWidth: 520,
  background: "#fff",
  borderRadius: 18,
  border: "1px solid #eee",
  padding: 16,
  boxShadow: "0 12px 30px rgba(0,0,0,0.12)",
}