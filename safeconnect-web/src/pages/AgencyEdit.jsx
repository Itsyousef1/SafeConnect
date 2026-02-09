import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/api";

export default function EditAgency() {
  const { agencyId } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    type: "",
    email: "",
    phone: "",
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAgency = async () => {
      try {
        const res = await api.get(`/admin/agencies/${agencyId}`);
        setForm(res.data.agency);
      } catch (err) {
        alert("Failed to load agency data");
      } finally {
        setLoading(false);
      }
    };

    loadAgency();
  }, [agencyId]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const save = async () => {
    try {
      await api.put(`/admin/agencies/${agencyId}`, form);
      alert("Agency updated successfully");
      navigate(`/admin/agencies/${agencyId}`);
    } catch {
      alert("Update failed");
    }
  };

  if (loading) return <p style={loadingText}>Loading...</p>;

  return (
    <div style={page}>
      <div style={header}>
        <h2 style={title}>Edit Agency</h2>
        <p style={subtitle}>
          Update the agency information in the SafeConnect system.
        </p>
      </div>

      <div style={card}>
        <div style={grid}>
          <Field
            label="Agency Name"
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="e.g., Police Agency"
          />
          <Field
            label="Agency Type"
            name="type"
            value={form.type}
            onChange={handleChange}
            placeholder="e.g., Police / Fire / Medical"
          />
          <Field
            label="Email"
            name="email"
            value={form.email}
            onChange={handleChange}
            placeholder="agency@example.com"
            type="email"
          />
          <Field
            label="Phone Number"
            name="phone"
            value={form.phone}
            onChange={handleChange}
            placeholder="e.g., +961..."
          />
        </div>

        <div style={actions}>
          <button style={btnSecondary} onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button style={btnPrimary} onClick={save}>
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, name, value, onChange, placeholder, type = "text" }) {
  return (
    <div style={fieldWrap}>
      <label style={labelStyle}>{label}</label>
      <input
        style={inputStyle}
        name={name}
        value={value || ""}
        onChange={onChange}
        placeholder={placeholder}
        type={type}
      />
    </div>
  );
}

const loadingText = {
  padding: 18,
  color: "#6b7280",
  fontWeight: 700,
};

const page = {
  minHeight: "100vh",
  background: "#f6f7fb",
  padding: "28px 18px",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
};

const header = {
  width: "100%",
  maxWidth: 720,
  marginBottom: 14,
};

const title = {
  margin: 0,
  fontSize: 26,
  fontWeight: 800,
  color: "#111827",
};

const subtitle = {
  margin: "6px 0 0",
  fontSize: 14,
  color: "#6b7280",
};

const card = {
  width: "100%",
  maxWidth: 720,
  background: "#ffffff",
  borderRadius: 16,
  padding: 18,
  boxShadow: "0 10px 30px rgba(17, 24, 39, 0.08)",
  border: "1px solid rgba(17, 24, 39, 0.06)",
};

const grid = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: 14,
};

const fieldWrap = {
  display: "flex",
  flexDirection: "column",
  gap: 6,
};

const labelStyle = {
  fontSize: 13,
  fontWeight: 700,
  color: "#374151",
};

const inputStyle = {
  height: 44,
  padding: "0 12px",
  borderRadius: 12,
  border: "1px solid #e5e7eb",
  outline: "none",
  fontSize: 14,
  background: "#fafafa",
};
const actions = {
  marginTop: 16,
  display: "flex",
  justifyContent: "flex-end",
  gap: 10,
  paddingTop: 14,
  borderTop: "1px solid #f0f0f0",
};

const btnPrimary = {
  height: 42,
  padding: "0 16px",
  borderRadius: 12,
  border: "none",
  cursor: "pointer",
  background: "#111827",
  color: "#ffffff",
  fontWeight: 800,
};

const btnSecondary = {
  height: 42,
  padding: "0 16px",
  borderRadius: 12,
  border: "1px solid #e5e7eb",
  cursor: "pointer",
  background: "#ffffff",
  color: "#111827",
  fontWeight: 800,
};