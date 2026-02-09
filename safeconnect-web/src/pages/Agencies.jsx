import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/api";

export default function Agencies() {
  const [agencies, setAgencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const loadAgencies = async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/agencies");
      setAgencies(res.data || []);
    } catch (err) {
      alert("Failed to load agencies");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAgencies();
  }, []);

  const deleteAgency = async (id, name) => {
    const confirm = window.confirm(
      `Are you sure you want to delete agency "${name}"?\nThis action cannot be undone.`
    );
    if (!confirm) return;

    try {
      await api.delete(`/admin/agencies/${id}`);
      loadAgencies(); // refresh list
    } catch (err) {
      alert("Failed to delete agency");
    }
  };

  if (loading) return <p>Loading agencies...</p>;

  return (
    <div>
      <h2>Agencies</h2>

      <button
        style={addBtn}
        onClick={() => navigate("/agencies/create")}
      >
        + Add Agency
      </button>

      {agencies.length === 0 ? (
        <p>No agencies found.</p>
      ) : (
        <table style={table}>
          <thead>
            <tr>
              <th style={th}>Name</th>
              <th style={th}>Type</th>
              <th style={th}>Email</th>
              <th style={th}>Phone</th>
              <th style={th}>Created</th>
              <th style={th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {agencies.map((a) => (
              <tr key={a.id}>
                <td style={td}>
                  <Link
                    to={`/agencies/${a.id}`}
                    style={link}
                  >
                    {a.name}
                  </Link>
                </td>
                <td style={td}>{a.type}</td>
                <td style={td}>{a.email}</td>
                <td style={td}>{a.phone}</td>
                <td style={td}>{String(a.created_at).slice(0, 10)}</td>
                <td style={td}>
                  <button
                    style={editBtn}
                    onClick={() =>
                      navigate(`/agencies/${a.id}/edit`)
                    }
                  >
                    Edit
                  </button>
                  <button
                    style={deleteBtn}
                    onClick={() => deleteAgency(a.id, a.name)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

/* ---------- Styles ---------- */

const table = {
  width: "100%",
  borderCollapse: "collapse",
  background: "#fff",
};

const th = {
  textAlign: "left",
  padding: "10px",
  borderBottom: "1px solid #ddd",
};

const td = {
  padding: "10px",
  borderBottom: "1px solid #eee",
};

const link = {
  fontWeight: "bold",
  textDecoration: "none",
  color: "#2563eb",
};

const addBtn = {
  marginBottom: "12px",
  padding: "8px 14px",
  borderRadius: "6px",
  border: "none",
  background: "#111",
  color: "#fff",
  cursor: "pointer",
};

const editBtn = {
  marginRight: "8px",
  padding: "6px 10px",
  borderRadius: "4px",
  border: "1px solid #ccc",
  cursor: "pointer",
};

const deleteBtn = {
  padding: "6px 10px",
  borderRadius: "4px",
  border: "none",
  background: "#dc2626",
  color: "#fff",
  cursor: "pointer",
};