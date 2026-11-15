import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ScatterChart,
  Scatter,
  ResponsiveContainer,
} from "recharts";
import api from "../api/axios";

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

export default function Absences() {
  const [monthly, setMonthly] = useState([]);
  const [points, setPoints] = useState([]);

  useEffect(() => {
    api.get("/dashboards/absences/monthly").then(({ data }) => {
      const rows = MONTHS.map((m) => ({
        month: m,
        justified: 0,
        unjustified: 0,
      }));
      data.forEach(({ _id, count }) => {
        rows[_id.month - 1][_id.justified ? "justified" : "unjustified"] =
          count;
      });
      setMonthly(rows);
    });
    api
      .get("/dashboards/absences/vs-grades")
      .then(({ data }) => setPoints(data.filter((d) => d.average !== null)));
  }, []);

  return (
    <div>
      <h2>Suivi des absences</h2>

      <h3>Absences par mois</h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={monthly}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="month" />
          <YAxis />
          <Tooltip />
          <Legend />
          <Bar
            dataKey="justified"
            name="Justifiées"
            stackId="a"
            fill="#4caf50"
          />
          <Bar
            dataKey="unjustified"
            name="Non justifiées"
            stackId="a"
            fill="#f44336"
          />
        </BarChart>
      </ResponsiveContainer>

      <h3>Absences vs moyenne</h3>
      <ResponsiveContainer width="100%" height={300}>
        <ScatterChart>
          <CartesianGrid />
          <XAxis type="number" dataKey="absences" name="Absences" />
          <YAxis
            type="number"
            dataKey="average"
            name="Moyenne"
            domain={[0, 20]}
          />
          <Tooltip cursor={{ strokeDasharray: "3 3" }} />
          <Scatter data={points} fill="#1976d2" />
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
