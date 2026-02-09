import { useContext, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import api from "../api/api"
import { AuthContext } from "../auth/AuthContext"

export default function Login() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loadingBtn, setLoadingBtn] = useState(false)

  const { user, login, loading } = useContext(AuthContext)
  const navigate = useNavigate()

  // ✅ If user is already logged in, skip login page
  useEffect(() => {
    if (!loading && user) {
      navigate("/dashboard", { replace: true })
    }
  }, [loading, user, navigate])

  const submit = async (e) => {
    e.preventDefault()

    if (!email || !password) {
      alert("Please enter email and password")
      return
    }

    setLoadingBtn(true)

    try {
      const res = await api.post("/web/login", { email, password })
      console.log("LOGIN RESPONSE:", res.data)

      // ✅ Save token + user in context/localStorage
      login(res.data.user, res.data.token)

      // ✅ go to dashboard
      navigate("/dashboard", { replace: true })
    } catch (err) {
      alert(err?.response?.data?.message || "Login failed")
    } finally {
      setLoadingBtn(false)
    }
  }

  // ✅ wait until AuthContext finishes loading localStorage
  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
        <p>Loading...</p>
      </div>
    )
  }

  return (
    <div style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
      <form
        onSubmit={submit}
        style={{
          width: 380,
          padding: 20,
          background: "white",
          borderRadius: 12,
          border: "1px solid #ddd",
        }}
      >
        <h2>SafeConnect Web Login</h2>

        <input
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ width: "100%", padding: 10, marginTop: 10 }}
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ width: "100%", padding: 10, marginTop: 10 }}
        />

        <button
          disabled={loadingBtn}
          style={{
            width: "100%",
            padding: 12,
            marginTop: 14,
            background: "#111",
            color: "white",
            fontWeight: "bold",
            border: "none",
            cursor: loadingBtn ? "not-allowed" : "pointer",
            opacity: loadingBtn ? 0.7 : 1,
          }}
        >
          {loadingBtn ? "Logging in..." : "Login"}
        </button>
      </form>
    </div>
  )
}