import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import api from "../api/axios";
import Card from "../components/Card";

export default function Pedagogie() {
  const [d, setD] = useState(null);
  useEffect(() => {
    api.get("/dashboards/pedagogie").then(({ data }) => setD(data));
  }, []);
  if (!d) return <p>Chargement...</p>;

  return (
    <div style={{ padding: 16 }}>
      <h2>Performance pédagogique</h2>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <Card
          label="Taux de réussite"
          value={`${d.successRate} %`}
          color="#4caf50"
        />
        <Card label="Taux d'échec" value={`${d.failRate} %`} color="#f44336" />
        <Card
          label="Élèves en difficulté"
          value={d.strugglingCount}
          color="#ff9800"
        />
      </div>

      <h3>Moyenne par classe</h3>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={d.classAvg}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="name" />
          <YAxis domain={[0, 20]} />
          <Tooltip />
          <Bar dataKey="avg" name="Moyenne /20" fill="#1976d2" />
        </BarChart>
      </ResponsiveContainer>

      <h3>Classement des matières</h3>
      <ResponsiveContainer width="100%" height={250}>
        <BarChart data={d.subjects} layout="vertical">
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" domain={[0, 20]} />
          <YAxis type="category" dataKey="name" width={110} />
          <Tooltip />
          <Bar dataKey="avg" name="Moyenne /20" fill="#7b1fa2" />
        </BarChart>
      </ResponsiveContainer>

      <h3>Évolution entre les trimestres</h3>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={d.terms}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="term" />
          <YAxis domain={[0, 20]} />
          <Tooltip />
          <Line dataKey="avg" name="Moyenne /20" stroke="#1976d2" />
        </LineChart>
      </ResponsiveContainer>

      <h3>Élèves nécessitant un accompagnement</h3>
      <table border="1" cellPadding="6" style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>Élève</th>
            <th>Moyenne</th>
          </tr>
        </thead>
        <tbody>
          {d.struggling.map((s, i) => (
            <tr key={i}>
              <td>{s.name}</td>
              <td>{s.avg}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
