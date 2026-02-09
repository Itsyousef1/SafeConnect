import { useContext } from "react"
import { AuthContext } from "../auth/AuthContext"

export default function Header() {
  const { user } = useContext(AuthContext)

  return (
    <div
      style={{
        background: "white",
        padding: "14px 16px",
        borderBottom: "1px solid #eee",
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
      }}
    >
      <div style={{ fontWeight: 700 }}>SafeConnect Web</div>
      <div style={{ color: "#555" }}>
        {user?.full_name}{" "}
        <span style={{ fontSize: 12, color: "#999" }}>
          ({user?.role || "user"})
        </span>
      </div>
    </div>
  )
}
