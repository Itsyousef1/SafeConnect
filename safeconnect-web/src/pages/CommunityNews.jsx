import { useEffect, useState } from "react"
import api from "../api/api"

export default function CommunityNews() {
  const [news, setNews] = useState([]) // ✅ MUST be []
  const [loading, setLoading] = useState(true)

  const loadNews = async () => {
    try {
      const res = await api.get("/admin/news")
      setNews(Array.isArray(res.data) ? res.data : [])
    } catch (err) {
      console.error(err)
      alert("Failed to load news")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadNews()
  }, [])

  const deleteNews = async (id) => {
    if (!window.confirm("Delete this news item?")) return
    await api.delete(`/admin/news/${id}`)
    loadNews()
  }

  if (loading) return <p style={infoText}>Loading news...</p>

  return (
    <div style={page}>
      {/* ✅ CENTER TITLE */}
      <div style={headerBox}>
        <h2 style={title}>Community News</h2>
        <p style={subtitle}>View and manage community news updates.</p>
      </div>

      {news.length === 0 ? (
        <p style={emptyText}>No news published yet.</p>
      ) : (
        <div style={tableWrap}>
          <table style={table}>
            <thead>
              <tr>
                <th style={th}>Title</th>
                <th style={th}>Type</th>
                <th style={th}>Message</th>
                <th style={th}>Created</th>
                <th style={th}>Actions</th>
              </tr>
            </thead>

            <tbody>
              {news.map((item) => (
                <tr key={item.id} style={row}>
                  <td style={{ ...td, fontWeight: 700 }}>{item.title}</td>
                  <td style={td}>{item.type}</td>
                  <td style={{ ...td, maxWidth: 400 }}>{item.message}</td>
                  <td style={td}>{formatDate(item.created_at)}</td>
                  <td style={td}>
                    <button
                      style={deleteBtn}
                      onClick={() => deleteNews(item.id)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

/* ---------- HELPERS ---------- */

function formatDate(date) {
  if (!date) return "-"
  return new Date(date).toLocaleDateString()
}

/* ---------- STYLES ---------- */

const page = {
  padding: 24,
  background: "#f8fafc",
  minHeight: "100vh",
  width: "100%",
  fontFamily: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, Arial',
}

const headerBox = {
  width: "100%",
  textAlign: "center",
  marginBottom: 18,
}

const title = {
  margin: 0,
  fontSize: 34,
  fontWeight: 900,
  color: "#0f172a",
  letterSpacing: "-0.5px",
}

const subtitle = {
  marginTop: 6,
  marginBottom: 0,
  color: "#64748b",
  fontSize: 14,
  fontWeight: 500,
}

const emptyText = {
  textAlign: "center",
  color: "#64748b",
  marginTop: 30,
  fontSize: 15,
}

const infoText = {
  padding: 20,
  color: "#334155",
  fontWeight: 600,
}

const tableWrap = {
  background: "#fff",
  border: "1px solid #e5e7eb",
  borderRadius: 16,
  overflowX: "auto",
  boxShadow: "0 10px 30px rgba(15,23,42,0.06)",
}

const table = {
  width: "100%",
  borderCollapse: "collapse",
}

const th = {
  padding: "14px 12px",
  textAlign: "left",
  fontSize: 12,
  fontWeight: 900,
  color: "#0f172a",
  textTransform: "uppercase",

  /* ✅ KEEP WHITE HEADER BUT WITH LINE */
  background: "#fff",
  borderBottom: "2px solid #e5e7eb",
}

const td = {
  padding: "14px 12px",
  borderBottom: "1px solid #f1f5f9",
  fontSize: 14,
  color: "#0f172a",
  verticalAlign: "top",
}

const row = {
  transition: "0.2s",
}

const deleteBtn = {
  padding: "8px 12px",
  borderRadius: 10,
  border: "none",
  background: "#dc2626",
  color: "white",
  cursor: "pointer",
  fontWeight: 800,
  fontSize: 13,
}