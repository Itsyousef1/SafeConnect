import { useContext, useEffect, useMemo, useState } from "react"
import { useParams } from "react-router-dom"
import api from "../api/api"
import { AuthContext } from "../auth/AuthContext"

import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet"
import "../utils/leafletIcon"

export default function AlertDetails() {
  const { id } = useParams()
  const { user } = useContext(AuthContext)

  const isSuper = user?.role === "super_admin"
  const isAgencyAdmin = user?.role === "agency_admin"

  // ✅ choose if super admin can mark false alerts
  const superCanMarkFalse = true
  const canMarkFalse = isAgencyAdmin || (isSuper && superCanMarkFalse)

  const [alertData, setAlertData] = useState(null)
  const [loading, setLoading] = useState(true)

  // agency admin only
  const [newStatus, setNewStatus] = useState("active")
  const [saving, setSaving] = useState(false)

  // mark false
  const [falseSaving, setFalseSaving] = useState(false)

  const detailsEndpoint = useMemo(() => {
    return isSuper ? `/admin/alerts/${id}` : `/agency/alerts/${id}`
  }, [id, isSuper])

  const load = async () => {
    setLoading(true)
    try {
      const res = await api.get(detailsEndpoint)

      // ✅ Accept both:
      // 1) { success:true, alert:{...} }
      // 2) { ...alert... }
      const data = res.data?.alert ? res.data.alert : res.data

      setAlertData(data)
      setNewStatus(String(data?.status || "active").toLowerCase())
    } catch (e) {
      window.alert(e?.response?.data?.message || "Failed to load alert")
      setAlertData(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line
  }, [detailsEndpoint])

  const updateStatus = async () => {
    if (isSuper) {
      window.alert("Super admin is view-only (status updated by agency admins).")
      return
    }

    setSaving(true)
    try {
      await api.post(`/agency/alerts/${id}/status`, { status: newStatus })
      window.alert("Status updated ✅")
      await load()
    } catch (e) {
      window.alert(e?.response?.data?.message || "Failed to update status")
    } finally {
      setSaving(false)
    }
  }

  const markFalseAlert = async () => {
    if (!canMarkFalse) return

    const ok = window.confirm(
      "Mark this alert as FALSE?\n\nThis should only be used when the agency confirms the report is not valid."
    )
    if (!ok) return

    setFalseSaving(true)
    try {
      // ✅ You MUST have one of these endpoints in backend:
      // Agency: POST /agency/alerts/{id}/false
      // Admin:  POST /admin/alerts/{id}/false
      const url = isSuper ? `/admin/alerts/${id}/false` : `/agency/alerts/${id}/false`

      await api.post(url)
      window.alert("Marked as false ✅")
      await load()
    } catch (e) {
      window.alert(e?.response?.data?.message || "Failed to mark false alert")
    } finally {
      setFalseSaving(false)
    }
  }

  if (loading) return <p style={{ padding: 20 }}>Loading...</p>
  if (!alertData) return <p style={{ padding: 20 }}>Alert not found.</p>

  const hasLocation =
    alertData.latitude !== null &&
    alertData.latitude !== undefined &&
    alertData.longitude !== null &&
    alertData.longitude !== undefined &&
    String(alertData.latitude).length > 0 &&
    String(alertData.longitude).length > 0

  const userInfo = alertData?.user || null

  // Emergency contacts: new table relationship
  const emergencyContacts = Array.isArray(userInfo?.emergencyContacts)
    ? userInfo.emergencyContacts
    : Array.isArray(userInfo?.emergency_contacts)
    ? userInfo.emergency_contacts
    : []

  const sortedContacts = [...emergencyContacts].sort((a, b) => {
    const pa = Number(a?.priority ?? 99)
    const pb = Number(b?.priority ?? 99)
    return pa - pb
  })

  // ✅ False alerts count: support multiple backend names
  const falseCount =
    userInfo?.false_alerts_count ??
    userInfo?.falseAlertsCount ??
    userInfo?.false_alert_count ??
    userInfo?.falseCount ??
    0

  // ✅ Ban flag
  const isBanned =
    userInfo?.is_banned === 1 ||
    userInfo?.is_banned === true ||
    userInfo?.is_banned === "1"

  return (
    <div style={{ padding: 20 }}>
      <div style={topRow}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <h2 style={{ margin: 0 }}>Alert #{alertData.id}</h2>

          <span style={badge(statusColor(alertData.status))}>
            {String(alertData.status || "-")}
          </span>

          {alertData?.is_false ? (
            <span style={badge("#b91c1c")}>FALSE</span>
          ) : null}
        </div>

        {/* Mark False button */}
        {canMarkFalse && (
          <button
            onClick={markFalseAlert}
            disabled={falseSaving}
            style={{
              ...btnDanger,
              opacity: falseSaving ? 0.7 : 1,
            }}
          >
            {falseSaving ? "Saving..." : "Mark False"}
          </button>
        )}
      </div>

      <div style={grid}>
        {/* LEFT: Alert core */}
        <div style={card}>
          <h3 style={cardTitle}>Alert Information</h3>

          <div style={line}>
            <b>Type:</b>{" "}
            <span style={pill(typeColor(alertData.type))}>{alertData.type || "-"}</span>
          </div>

          <div style={line}>
            <b>Status:</b> {alertData.status || "-"}
          </div>

          <div style={line}>
            <b>Confidence:</b>{" "}
            {alertData.category_confidence !== null && alertData.category_confidence !== undefined
              ? `${alertData.category_confidence}%`
              : "-"}
          </div>

          <div style={line}>
            <b>Description:</b> {alertData.description || "-"}
          </div>

          <div style={line}>
            <b>Address:</b> {alertData.address || "-"}
          </div>

          <div style={line}>
            <b>Created:</b> {formatDate(alertData.created_at)}
          </div>

          {alertData?.agency?.name ? (
            <div style={line}>
              <b>Agency:</b> {alertData.agency.name} ({alertData.agency.type})
            </div>
          ) : null}
        </div>

        {/* RIGHT: User info + Emergency contacts */}
        <div style={card}>
          <h3 style={cardTitle}>User Information</h3>

          <div style={twoCol}>
            <div style={infoBox}>
              <div style={miniLabel}>Full Name</div>
              <div style={miniValue}>{userInfo?.full_name || userInfo?.name || "-"}</div>
            </div>

            <div style={infoBox}>
              <div style={miniLabel}>User Phone</div>
              <div style={miniValue}>{userInfo?.phone_number || "-"}</div>
            </div>

            <div style={infoBox}>
              <div style={miniLabel}>User Email</div>
              <div style={miniValue}>{userInfo?.email || "-"}</div>
            </div>

          
          </div>

          <hr style={divider} />

          <h3 style={cardTitle}>Emergency Contacts</h3>

          {sortedContacts.length === 0 ? (
            <div style={emptyBox}>No emergency contacts found for this user.</div>
          ) : (
            <div style={{ display: "grid", gap: 10 }}>
              {sortedContacts.map((c) => (
                <div key={c.id || `${c.priority}-${c.phone}`} style={contactRow}>
                  <div style={contactLeft}>
                    <span style={priorityPill(c.priority)}>P{c.priority ?? "-"}</span>

                    <div style={{ display: "grid", gap: 2 }}>
                      <div style={{ fontWeight: 800 }}>{c.name?.trim() ? c.name : "No name"}</div>
                      <div style={{ color: "#444" }}>
                        {c.phone || "-"}
                        {c.relationship?.trim() ? ` • ${c.relationship}` : ""}
                      </div>
                    </div>
                  </div>

                  <div style={{ color: "#666", fontSize: 12 }}>
                    {c.is_active === 0 || c.is_active === "0" ? "Inactive" : "Active"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* MAP */}
      <div style={{ marginTop: 16 }}>
        <div style={card}>
          <h3 style={cardTitle}>Location</h3>

          {!hasLocation ? (
            <div style={emptyBox}>No location data for this alert.</div>
          ) : (
            <MapContainer
              center={[Number(alertData.latitude), Number(alertData.longitude)]}
              zoom={15}
              style={{ height: 360, borderRadius: 12 }}
            >
              <TileLayer
                attribution="&copy; OpenStreetMap"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Marker position={[Number(alertData.latitude), Number(alertData.longitude)]}>
                <Popup>
                  <b>{alertData.type}</b>
                  <br />
                  {alertData.address || "No address"}
                  <br />
                  Status: {alertData.status}
                </Popup>
              </Marker>
            </MapContainer>
          )}

          {/* AGENCY ADMIN ONLY - Status Update */}
          {!isSuper && (
            <>
              <hr style={divider} />
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <select value={newStatus} onChange={(e) => setNewStatus(e.target.value)} style={select}>
                  <option value="active">Active</option>
                  <option value="resolved">Resolved</option>
                </select>

                <button onClick={updateStatus} style={button} disabled={saving}>
                  {saving ? "Saving..." : "Update Status"}
                </button>
              </div>

              <small style={{ color: "#666" }}>
                Note: This dropdown must match backend validation values.
              </small>
            </>
          )}
        </div>
      </div>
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

/* ---------------- styles ---------------- */

const grid = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: 14,
}

const topRow = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  marginBottom: 12,
  flexWrap: "wrap",
}

const card = {
  background: "white",
  padding: 14,
  borderRadius: 14,
  border: "1px solid #eee",
}

const cardTitle = {
  margin: "0 0 10px 0",
  fontSize: 16,
  fontWeight: 900,
}

const line = { marginBottom: 8, lineHeight: 1.6 }

const divider = {
  border: "none",
  borderTop: "1px solid #eee",
  margin: "14px 0",
}

const twoCol = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: 10,
}

const infoBox = {
  border: "1px solid #eee",
  borderRadius: 12,
  padding: 10,
  background: "#fafafa",
}

const miniLabel = { fontSize: 12, color: "#666", marginBottom: 4 }
const miniValue = { fontWeight: 800, color: "#111" }

const emptyBox = {
  padding: 12,
  borderRadius: 12,
  border: "1px dashed #ddd",
  color: "#666",
  background: "#fcfcfc",
}

const select = {
  padding: 10,
  borderRadius: 10,
  border: "1px solid #ddd",
  background: "#fff",
  fontWeight: 700,
}

const button = {
  padding: "10px 12px",
  borderRadius: 10,
  border: "none",
  background: "#111",
  color: "white",
  cursor: "pointer",
  fontWeight: 800,
}

const btnDanger = {
  padding: "10px 12px",
  borderRadius: 10,
  border: "1px solid #fecaca",
  background: "#fee2e2",
  color: "#991b1b",
  cursor: "pointer",
  fontWeight: 900,
}

const pill = (color) => ({
  display: "inline-block",
  padding: "5px 10px",
  borderRadius: 999,
  border: `1px solid ${color}33`,
  background: `${color}14`,
  color,
  fontWeight: 800,
  fontSize: 12,
})

const badge = (color) => ({
  display: "inline-block",
  padding: "8px 12px",
  borderRadius: 999,
  border: `1px solid ${color}33`,
  background: `${color}14`,
  color,
  fontWeight: 900,
  fontSize: 12,
  textTransform: "uppercase",
})

const contactRow = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  padding: 12,
  border: "1px solid #eee",
  borderRadius: 12,
  background: "#fff",
}

const contactLeft = {
  display: "flex",
  alignItems: "center",
  gap: 10,
}

const priorityPill = (p) => {
  const n = Number(p)
  const color = n === 1 ? "#d32f2f" : n === 2 ? "#ff9800" : "#1565c0"
  return {
    display: "inline-block",
    padding: "6px 10px",
    borderRadius: 999,
    border: `1px solid ${color}33`,
    background: `${color}14`,
    color,
    fontWeight: 900,
    fontSize: 12,
    minWidth: 46,
    textAlign: "center",
  }
}