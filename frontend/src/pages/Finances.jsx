import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";
import api from "../api/axios";
import Card from "../components/Card";

const MONTHS = [
  "Jan",
  "Fév",
  "Mar",
  "Avr",
  "Mai",
  "Juin",
  "Juil",
  "Août",
  "Sep",
  "Oct",
  "Nov",
  "Déc",
];

export default function Finances() {
  const [d, setD] = useState(null);
  useEffect(() => {
    api.get("/dashboards/finances").then(({ data }) => setD(data));
  }, []);
  if (!d) return <p>Chargement...</p>;
  const monthly = MONTHS.map((m, i) => ({
    month: m,
    total: d.monthly.find((x) => x.month === i + 1)?.total || 0,
  }));

  return (
    <div style={{ padding: 16 }}>
      <h2>Finances {d.year}</h2>
      <div
        style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}
      >
        <Card label="Frais attendus (DT)" value={d.expected} />
        <Card
          label="Encaissé (DT)"
          value={Math.round(d.collected)}
          color="#4caf50"
        />
        <Card
          label="Reste à payer (DT)"
          value={Math.round(d.remaining)}
          color="#f44336"
        />
        <Card
          label="Taux de recouvrement"
          value={`${d.rate} %`}
          color="#ff9800"
        />
        <Card label="Parents en retard" value={d.lateCount} color="#f44336" />
      </div>

      <h3>Recettes mensuelles</h3>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={monthly}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="month" />
          <YAxis />
          <Tooltip />
          <Bar dataKey="total" name="Recettes (DT)" fill="#4caf50" />
        </BarChart>
      </ResponsiveContainer>

      <h3>Plus gros retards de paiement</h3>
      <table border="1" cellPadding="6" style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>Élève</th>
            <th>Reste dû (DT)</th>
          </tr>
        </thead>
        <tbody>
          {d.topLate.map((l, i) => (
            <tr key={i}>
              <td>{l.name}</td>
              <td>{l.due}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
