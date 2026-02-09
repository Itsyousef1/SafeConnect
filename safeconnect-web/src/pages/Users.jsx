import { useEffect, useState } from "react"
import api from "../api/api"

export default function Users() {
  const [admins, setAdmins] = useState([])
  const [agencies, setAgencies] = useState([])
  const [editingId, setEditingId] = useState(null)

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    agency_id: "",
  })

  const loadData = async () => {
    const [adminsRes, agenciesRes] = await Promise.all([
      api.get("/admin/users"),      // ✅ filtered in backend
      api.get("/admin/agencies"),
    ])

    setAdmins(adminsRes.data)
    setAgencies(agenciesRes.data)
  }

  useEffect(() => {
    loadData()
  }, [])

  const submit = async () => {
    try {
      if (editingId) {
        await api.put(`/admin/users/${editingId}`, form)
      } else {
        await api.post("/admin/users", form)
      }

      setForm({ full_name: "", email: "", password: "", agency_id: "" })
      setEditingId(null)
      loadData()
    } catch {
      alert("Failed to save admin")
    }
  }

  const edit = (admin) => {
    setEditingId(admin.id)
    setForm({
      full_name: admin.full_name,
      email: admin.email,
      password: "",
      agency_id: admin.agency_id,
    })
  }

  const remove = async (id) => {
    if (!window.confirm("Delete this admin?")) return
    await api.delete(`/admin/users/${id}`)
    loadData()
  }

  return (
    <div>
      <h2 style={{ marginBottom: 16 }}>Agency Admins</h2>

      {/* FORM */}
      <div style={card}>
        <input
          placeholder="Full name"
          value={form.full_name}
          onChange={e => setForm({ ...form, full_name: e.target.value })}
          style={input}
        />

        <input
          placeholder="Email"
          value={form.email}
          onChange={e => setForm({ ...form, email: e.target.value })}
          style={input}
        />

        <input
          placeholder="Password"
          type="password"
          value={form.password}
          onChange={e => setForm({ ...form, password: e.target.value })}
          style={input}
        />

        <select
          value={form.agency_id}
          onChange={e => setForm({ ...form, agency_id: e.target.value })}
          style={input}
        >
          <option value="">Select Agency</option>
          {agencies.map(a => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </select>

        <button onClick={submit} style={primaryBtn}>
          {editingId ? "Update Admin" : "Create Admin"}
        </button>
      </div>

      {/* TABLE */}
      <table style={table}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Agency</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {admins.length === 0 && (
            <tr>
              <td colSpan="4" style={{ textAlign: "center", padding: 20 }}>
                No agency admins found
              </td>
            </tr>
          )}

          {admins.map(admin => (
            <tr key={admin.id}>
              <td>{admin.full_name}</td>
              <td>{admin.email}</td>
              <td>{admin.agency?.name || "—"}</td>
              <td>
                <button onClick={() => edit(admin)} style={editBtn}>
                  Edit
                </button>
                <button onClick={() => remove(admin.id)} style={deleteBtn}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* ---------- STYLES ---------- */

const card = {
  background: "#fff",
  padding: 16,
  marginBottom: 24,
  borderRadius: 12,
  border: "1px solid #eee",
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
  gap: 12,
}

const input = {
  padding: 10,
  borderRadius: 8,
  border: "1px solid #ddd",
}

const primaryBtn = {
  padding: 10,
  borderRadius: 8,
  border: "none",
  background: "#111",
  color: "white",
  cursor: "pointer",
  fontWeight: 600,
}

const table = {
  width: "100%",
  borderCollapse: "collapse",
  background: "white",
}

const editBtn = {
  padding: "6px 10px",
  marginRight: 6,
  borderRadius: 6,
  border: "none",
  background: "#2563eb",
  color: "white",
  cursor: "pointer",
}

const deleteBtn = {
  padding: "6px 10px",
  borderRadius: 6,
  border: "none",
  background: "#b91c1c",
  color: "white",
  cursor: "pointer",
}