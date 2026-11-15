import { useEffect, useState } from "react";
import {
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

// Fusionne l'historique et la prévision dans une seule série
const merge = ({ history, forecast }) => [
  ...history.map((h) => ({ year: h.year, real: h.total })),
  { year: forecast.year, forecast: forecast.total },
];

function Chart({ title, data, color }) {
  return (
    <>
      <h3>{title}</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="year" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Line dataKey="real" name="Réel" stroke={color} />
          <Line
            dataKey="forecast"
            name="Prévision"
            stroke="#ff9800"
            strokeDasharray="5 5"
            dot
          />
        </LineChart>
      </ResponsiveContainer>
    </>
  );
}

export default function Previsions() {
  const [enrollment, setEnrollment] = useState(null);
  const [revenue, setRevenue] = useState(null);

  useEffect(() => {
    api
      .get("/dashboards/strategic/enrollment")
      .then(({ data }) => setEnrollment(data));
    api
      .get("/dashboards/strategic/revenue")
      .then(({ data }) => setRevenue(data));
  }, []);

  if (!enrollment || !revenue) return <p>Chargement...</p>;

  return (
    <div>
      <h2>Prévisions et aide à la décision</h2>
      <p>
        Élèves prévus en {enrollment.forecast.year} :{" "}
        <b>{enrollment.forecast.total}</b>
        {" | "}
        Recettes prévues : <b>{revenue.forecast.total} DT</b>
      </p>
      <Chart title="Inscriptions" data={merge(enrollment)} color="#1976d2" />
      <Chart title="Recettes" data={merge(revenue)} color="#4caf50" />
    </div>
  );
}
