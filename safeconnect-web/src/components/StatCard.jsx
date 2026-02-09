export default function StatCard({ title, value }) {
  return (
    <div style={{
      background: "#1e293b",
      color: "white",
      padding: "20px",
      borderRadius: "10px",
      width: "200px"
    }}>
      <h3>{title}</h3>
      <h1>{value}</h1>
    </div>
  );
}