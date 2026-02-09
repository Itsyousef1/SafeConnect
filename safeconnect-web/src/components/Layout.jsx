import { Outlet, NavLink } from "react-router-dom"
import { useContext } from "react"
import { AuthContext } from "../auth/AuthContext"

export default function Layout() {
  const { user, logout } = useContext(AuthContext)

  return (
    <div style={layout}>
      {/* SIDEBAR */}
      <aside style={sidebar}>
        <div style={brand}>
          <div style={brandTitle}>SafeConnect</div>
          <div style={brandSub}>Admin Panel</div>
        </div>

        <div style={navGroup}>
          <NavItem to="/dashboard">Dashboard</NavItem>
          <NavItem to="/alerts">Alerts</NavItem>
          <NavItem to="/statistics">Statistics</NavItem>
        </div>

        {user?.role === "super_admin" && (
          <>
            <div style={section}>SUPER ADMIN</div>

            <div style={navGroup}>
              <NavItem to="/agencies">Agencies</NavItem>
              <NavItem to="/users">Agency Admins</NavItem>
              <NavItem to="/mobile-users">Mobile Users</NavItem>

              {/* ✅ fixed & consistent */}
              <NavItem to="/admin/news">News Management</NavItem>
              <NavItem to="/admin/community-news">Community News</NavItem>
            </div>
          </>
        )}

        <div style={{ flex: 1 }} />

        <button onClick={logout} style={logoutBtn}>
          Logout
        </button>
      </aside>

      {/* CONTENT */}
      <main style={content}>
        <Outlet />
      </main>
    </div>
  )
}

/* ---------- HELPERS ---------- */

function NavItem({ to, children }) {
  return (
    <NavLink
      to={to}
      style={({ isActive }) => ({
        ...navItem,
        ...(isActive ? navItemActive : {}),
      })}
    >
      {children}
    </NavLink>
  )
}

/* ---------- STYLES ---------- */

const layout = {
  display: "flex",
  minHeight: "100vh",
  background: "#f8fafc",
}

const sidebar = {
  width: 240,
  padding: 16,
  background: "#ffffff",
  borderRight: "1px solid #e5e7eb",
  display: "flex",
  flexDirection: "column",
  gap: 10,
}

const brand = {
  padding: "10px 12px",
  borderRadius: 14,
  border: "1px solid #eee",
  background: "#0f172a",
  color: "#fff",
}

const brandTitle = {
  fontSize: 18,
  fontWeight: 900,
  letterSpacing: 0.5,
}

const brandSub = {
  marginTop: 4,
  fontSize: 12,
  opacity: 0.8,
}

const navGroup = {
  display: "flex",
  flexDirection: "column",
  gap: 6,
}

const navItem = {
  padding: "10px 12px",
  borderRadius: 12,
  textDecoration: "none",
  color: "#0f172a",
  background: "transparent",
  fontWeight: 650,
  transition: "0.2s",
  border: "1px solid transparent",
}

const navItemActive = {
  background: "#0f172a",
  color: "#fff",
  border: "1px solid #0f172a",
}

const section = {
  marginTop: 12,
  fontSize: 11,
  color: "#64748b",
  fontWeight: 800,
  letterSpacing: 1,
}

const content = {
  flex: 1,
  padding: 24,
}

const logoutBtn = {
  marginTop: 10,
  width: "100%",
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid #fee2e2",
  background: "#fff",
  color: "#b91c1c",
  cursor: "pointer",
  fontWeight: 900,
}