import { NavLink, useNavigate } from "react-router-dom"
import { useContext } from "react"
import { AuthContext } from "../auth/AuthContext"

const linkStyle = ({ isActive }) => ({
  display: "block",
  padding: "10px 12px",
  borderRadius: 10,
  textDecoration: "none",
  color: isActive ? "white" : "#222",
  background: isActive ? "#111" : "transparent",
  marginBottom: 6,
})

export default function Sidebar() {
  const { user, logout } = useContext(AuthContext)
  const navigate = useNavigate()

  const isSuper = user?.role === "super_admin"

  return (
    <div
      style={{
        width: 240,
        padding: 14,
        background: "white",
        borderRight: "1px solid #eee",
      }}
    >
      <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 12 }}>
        Menu
      </div>

      <NavLink to="/dashboard" style={linkStyle}>
        Dashboard
      </NavLink>

      <NavLink to="/alerts" style={linkStyle}>
        Alerts
      </NavLink>

      <NavLink to="/statistics" style={linkStyle}>
        Statistics
      </NavLink>

      {isSuper && (
        <>
          <div style={{ marginTop: 12, fontSize: 12, color: "#999" }}>
            SUPER ADMIN
          </div>
          <NavLink to="/agencies" style={linkStyle}>
            Agencies
          </NavLink>
          <NavLink to="/users" style={linkStyle}>
            Agency Admins
          </NavLink>
        </>
      )}

      <button
        onClick={() => {
          logout()
          navigate("/login")
        }}
        style={{
          marginTop: 14,
          width: "100%",
          padding: "10px 12px",
          borderRadius: 10,
          border: "1px solid #eee",
          background: "#fff",
          cursor: "pointer",
          fontWeight: 600,
        }}
      >
        Logout
      </button>
    </div>
  )
}
