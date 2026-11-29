import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import api from "../api/axios";
import Card from "../components/Card";
const colored = (color) => (p) => (
  <rect x={p.x} y={p.y} width={p.width} height={p.height} fill={color} />
);

export default function General() {
  const [d, setD] = useState(null);
  useEffect(() => {
    api.get("/dashboards/general").then(({ data }) => setD(data));
  }, []);
  if (!d) return <p>Chargement...</p>;
  const alerts = d.classes.filter((c) => c.status !== "normale");

  return (
    <div style={{ padding: 16 }}>
      <h2>Vue générale</h2>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <Card label="Élèves" value={d.totalStudents} />
        <Card label="Classes" value={d.totalClasses} color="#4caf50" />
        <Card
          label="Alertes classes"
          value={alerts.length}
          color={alerts.length ? "#f44336" : "#4caf50"}
        />
      </div>

      <h3>Effectif par classe vs capacité</h3>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={d.classes}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Bar
            dataKey="count"
            name="Élèves"
            fill="#1976d2"
            shape={colored("#1976d2")}
          />
          <Bar
            dataKey="capacity"
            name="Capacité"
            fill="#bdbdbd"
            shape={colored("#bdbdbd")}
          />
        </BarChart>
      </ResponsiveContainer>

      {alerts.length > 0 && (
        <ul>
          {alerts.map((c) => (
            <li
              key={c.name}
              style={{
                color: c.status === "surchargée" ? "#d32f2f" : "#ef6c00",
              }}
            >
              Classe {c.name} : {c.status} ({c.count}/{c.capacity}, {c.fill} %)
            </li>
          ))}
        </ul>
      )}

      <h3>Inscriptions par année</h3>
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={d.byYear}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="year" />
          <YAxis />
          <Tooltip />
          <Line dataKey="total" name="Nouveaux élèves" stroke="#1976d2" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
