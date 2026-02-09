import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import api from "../api/api"

export default function MobileUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  const loadUsers = async () => {
    try {
      const res = await api.get("/admin/mobile-users")
      setUsers(res.data)
    } catch {
      alert("Failed to load users")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [])

  const toggleBan = async (id) => {
    await api.put(`/admin/mobile-users/${id}/ban`)
    loadUsers()
  }

  const deleteUser = async (id) => {
    if (!window.confirm("Delete this user permanently?")) return
    await api.delete(`/admin/mobile-users/${id}`)
    loadUsers()
  }

  if (loading) return <p>Loading...</p>

  return (
    <div>
      <h2>Mobile App Users</h2>

      <table style={table}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Joined</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {users.map(user => (
            <tr key={user.id}>
              <td
                style={nameCell}
                onClick={() => navigate(`/mobile-users/${user.id}`)}
              >
                {user.full_name}
              </td>
              <td>{user.email}</td>
              <td>{user.phone_number}</td>
              <td>{user.created_at}</td>
              <td>
                <span style={user.is_banned ? banned : active}>
                  {user.is_banned ? "Banned" : "Active"}
                </span>
              </td>
              <td>
                <button
  style={btn}
  onClick={(e) => {
    e.stopPropagation()
    toggleBan(user.id)
  }}
>
  {user.is_banned ? "Unban" : "Ban"}
</button>

<button
  style={{ ...btn, background: "#b91c1c" }}
  onClick={(e) => {
    e.stopPropagation()
    deleteUser(user.id)
  }}
>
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

const table = {
  width: "100%",
  borderCollapse: "collapse",
  background: "white",
}

const nameCell = {
  fontWeight: 600,
  color: "#2563eb",
  cursor: "pointer",
}

const btn = {
  padding: "6px 10px",
  marginRight: 6,
  borderRadius: 6,
  border: "none",
  background: "#111",
  color: "white",
  cursor: "pointer",
}

const banned = {
  color: "#b91c1c",
  fontWeight: 600,
}

const active = {
  color: "#16a34a",
  fontWeight: 600,
}