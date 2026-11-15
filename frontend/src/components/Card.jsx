export default function Card({ label, value, color = "#1976d2" }) {
  return (
    <div
      style={{
        border: "1px solid #ddd",
        borderLeft: `4px solid ${color}`,
        borderRadius: 8,
        padding: 12,
        minWidth: 150,
      }}
    >
      <div style={{ fontSize: 12, color: "#666" }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: "bold" }}>{value}</div>
    </div>
  );
}
