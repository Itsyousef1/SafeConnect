import { useEffect, useState, useContext } from "react";
import api from "../api/api";
import { AuthContext } from "../auth/AuthContext";

export default function AdminNews() {
  const { user } = useContext(AuthContext);

  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");

  const isSuper = user?.role === "super_admin";

  const loadNews = async () => {
    setError("");
    setLoading(true);

    try {
      const res = await api.get("/admin/news");

      // support shapes:
      // 1) array directly
      // 2) { success:true, news:[...] }
      const list = Array.isArray(res.data) ? res.data : res.data?.news || [];
      setNews(list);
    } catch (e) {
      setError(
        e?.response?.data?.message ||
          `Failed to load news (${e?.response?.status || "unknown"})`
      );
      setNews([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isSuper) loadNews();
    else setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSuper]);

  const handleDelete = async (id) => {
    const ok = window.confirm("Are you sure you want to delete this news?");
    if (!ok) return;

    try {
      setDeletingId(id);
      await api.delete(`/admin/news/${id}`);

      // remove from UI immediately
      setNews((prev) => prev.filter((n) => n.id !== id));
    } catch (e) {
      alert(
        e?.response?.data?.message ||
          `Failed to delete (${e?.response?.status || "unknown"})`
      );
    } finally {
      setDeletingId(null);
    }
  };

  if (!isSuper) {
    return (
      <div style={styles.page}>
        <h2 style={styles.title}>News Management</h2>
        <p style={styles.error}>Forbidden (Super Admin only)</p>
      </div>
    );
  }

  return (
    <div style={styles.page}>
      <div style={styles.headerRow}>
        <div>
          <h2 style={styles.title}>News Management</h2>
          <p style={styles.subTitle}>
            View all news items and delete any one.
          </p>
        </div>

        <button onClick={loadNews} style={styles.refreshBtn} disabled={loading}>
          ⟳ Refresh
        </button>
      </div>

      {loading && <p style={styles.info}>Loading…</p>}
      {error && <p style={styles.error}>{error}</p>}

      {!loading && !error && (
        <div style={styles.card}>
          {news.length === 0 ? (
            <p style={styles.info}>No news found.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>ID</th>
                    <th style={styles.th}>Title</th>
                    <th style={styles.th}>Message</th>
                    <th style={styles.th}>Type</th>
                    <th style={styles.th}>Active</th>
                    <th style={styles.th}>Created</th>
                    <th style={styles.th}>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {news.map((n) => (
                    <tr key={n.id} style={styles.tr}>
                      <td style={styles.td}>{n.id}</td>
                      <td style={styles.tdStrong}>{n.title ?? "-"}</td>
                      <td style={styles.td}>
                        <span title={n.message || ""} style={styles.ellipsis}>
                          {n.message ?? "-"}
                        </span>
                      </td>
                      <td style={styles.td}>{n.type ?? "-"}</td>
                      <td style={styles.td}>
                        <span
                          style={{
                            ...styles.badge,
                            background: n.is_active ? "#16a34a" : "#94a3b8",
                          }}
                        >
                          {n.is_active ? "Yes" : "No"}
                        </span>
                      </td>
                      <td style={styles.td}>
                        {String(n.created_at ?? "").slice(0, 10) || "-"}
                      </td>
                      <td style={styles.td}>
                        <button
                          onClick={() => handleDelete(n.id)}
                          disabled={deletingId === n.id}
                          style={{
                            ...styles.deleteBtn,
                            opacity: deletingId === n.id ? 0.6 : 1,
                            cursor:
                              deletingId === n.id ? "not-allowed" : "pointer",
                          }}
                        >
                          {deletingId === n.id ? "Deleting..." : "Delete"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- STYLES ---------- */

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
    alignItems: "center",
    flexWrap: "wrap",
    marginBottom: 14,
  },
  title: {
    margin: 0,
    fontSize: 26,
    fontWeight: 900,
    color: "#0f172a",
  },
  subTitle: {
    margin: "6px 0 0",
    color: "#64748b",
    fontSize: 14,
  },
  card: {
    background: "white",
    border: "1px solid #e5e7eb",
    borderRadius: 14,
    padding: 16,
    boxShadow: "0 10px 30px rgba(15,23,42,0.06)",
  },
  info: {
    marginTop: 14,
    color: "#334155",
  },
  error: {
    marginTop: 14,
    color: "crimson",
    fontWeight: 700,
  },
  refreshBtn: {
    padding: "10px 14px",
    borderRadius: 10,
    border: "1px solid #e5e7eb",
    background: "#111827",
    color: "white",
    fontWeight: 800,
    cursor: "pointer",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: 14,
  },
  th: {
    textAlign: "left",
    padding: "10px 10px",
    borderBottom: "1px solid #e5e7eb",
    color: "#0f172a",
    fontWeight: 900,
    whiteSpace: "nowrap",
  },
  tr: {
    borderBottom: "1px solid #f1f5f9",
  },
  td: {
    padding: "10px 10px",
    verticalAlign: "top",
    color: "#334155",
    maxWidth: 320,
  },
  tdStrong: {
    padding: "10px 10px",
    verticalAlign: "top",
    color: "#0f172a",
    fontWeight: 800,
    maxWidth: 240,
  },
  ellipsis: {
    display: "inline-block",
    maxWidth: 320,
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  badge: {
    color: "white",
    fontWeight: 800,
    fontSize: 12,
    padding: "4px 10px",
    borderRadius: 999,
    display: "inline-block",
  },
  deleteBtn: {
    padding: "8px 12px",
    borderRadius: 10,
    border: "1px solid #ef4444",
    background: "#ef4444",
    color: "white",
    fontWeight: 900,
  },
};