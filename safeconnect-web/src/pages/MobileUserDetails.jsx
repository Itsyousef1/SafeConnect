import { useEffect, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import api from "../api/api"

export default function MobileUserDetails() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadUser = async () => {
    try {
      const res = await api.get(`/admin/mobile-users/${id}`)
      setUser(res.data)
    } catch {
      alert("Failed to load user details")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUser()
  }, [id])

  if (loading) return <p>Loading...</p>
  if (!user) return <p>User not found.</p>

  // normalize emergency contacts (backend returns array)
  const emergencyContacts = Array.isArray(user.emergency_contacts)
    ? [...user.emergency_contacts].sort((a, b) => (a.priority ?? 99) - (b.priority ?? 99))
    : []

  return (
    <div>
      <button onClick={() => navigate(-1)} style={backBtn}>
        ← Back
      </button>

      <h2>Mobile User Details</h2>

      <div style={card}>
        <Row label="Name" value={user.full_name} />
        <Row label="Email" value={user.email} />
        <Row label="Phone" value={user.phone_number} />
        <Row label="Alerts Count" value={user.alerts_count} />
        <Row label="Joined" value={user.created_at?.slice(0, 10)} />

        <hr style={{ margin: "16px 0" }} />

        {/* ✅ Emergency Contacts */}
        <div>
          <b>Emergency Contacts</b>

          <div style={{ marginTop: 10 }}>
            {emergencyContacts.length === 0 ? (
              <div style={emptyBox}>No emergency contacts found for this user.</div>
            ) : (
              <div style={contactsWrap}>
                {emergencyContacts.map((c) => (
                  <div key={c.id ?? `${c.priority}-${c.phone}`} style={contactItem}>
                    <div style={leftSide}>
                      <span style={{ ...pill, ...priorityColor(c.priority) }}>
                        P{c.priority ?? "-"}
                      </span>

                      <div>
                        <div style={contactName}>{c.name || "-"}</div>
                        <div style={contactSub}>
                          {c.phone || "-"}
                          {c.relationship ? ` • ${c.relationship}` : ""}
                        </div>
                      </div>
                    </div>

                    <div style={statusText}>
                      {(c.is_active === true || c.is_active === 1) ? "Active" : "Inactive"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <hr style={{ margin: "16px 0" }} />

        {/* Selfie */}
        <div>
          <b>Selfie</b>
          <div style={{ marginTop: 10 }}>
            {user.selfie_url ? (
              <img
                src={user.selfie_url}
                alt="Selfie"
                style={selfie}
                onError={(e) => (e.target.style.display = "none")}
              />
            ) : (
              <span style={{ color: "#777" }}>No selfie uploaded</span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------- SMALL COMPONENT ---------- */

function Row({ label, value }) {
  return (
    <div style={row}>
      <span style={labelStyle}>{label}</span>
      <span>{value ?? "-"}</span>
    </div>
  )
}

/* ---------- HELPERS ---------- */

function priorityColor(p) {
  if (p === 1) return { background: "rgba(239,68,68,0.12)", borderColor: "rgba(239,68,68,0.35)", color: "#ef4444" }
  if (p === 2) return { background: "rgba(245,158,11,0.12)", borderColor: "rgba(245,158,11,0.35)", color: "#f59e0b" }
  return { background: "rgba(59,130,246,0.12)", borderColor: "rgba(59,130,246,0.35)", color: "#3b82f6" }
}

/* ---------- STYLES ---------- */

const backBtn = {
  marginBottom: 12,
  background: "none",
  border: "none",
  color: "#2563eb",
  cursor: "pointer",
  fontSize: 14,
}

const card = {
  background: "white",
  padding: 20,
  borderRadius: 12,
  border: "1px solid #eee",
  maxWidth: 650,
}

const row = {
  display: "flex",
  justifyContent: "space-between",
  padding: "8px 0",
  borderBottom: "1px solid #f1f1f1",
}

const labelStyle = {
  fontWeight: 600,
  color: "#444",
}

const selfie = {
  width: 200,
  borderRadius: 10,
  border: "1px solid #ddd",
}

const emptyBox = {
  padding: 12,
  borderRadius: 10,
  border: "1px dashed #ddd",
  color: "#666",
  background: "#fafafa",
}

const contactsWrap = {
  display: "flex",
  flexDirection: "column",
  gap: 10,
}

const contactItem = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  padding: 12,
  borderRadius: 12,
  border: "1px solid #eee",
  background: "#fff",
}

const leftSide = {
  display: "flex",
  alignItems: "center",
  gap: 12,
}

const pill = {
  fontSize: 12,
  fontWeight: 700,
  padding: "6px 10px",
  borderRadius: 999,
  border: "1px solid",
}

const contactName = {
  fontWeight: 700,
  color: "#111",
  lineHeight: 1.2,
}

const contactSub = {
  color: "#666",
  fontSize: 13,
  marginTop: 2,
}

const statusText = {
  color: "#555",
  fontSize: 13,
}