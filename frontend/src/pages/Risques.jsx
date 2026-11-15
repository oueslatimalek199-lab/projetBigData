import { useEffect, useState } from "react";
import api from "../api/axios";
import Card from "../components/Card";

export default function Risques() {
  const [d, setD] = useState(null);
  useEffect(() => {
    api.get("/dashboards/risques").then(({ data }) => setD(data));
  }, []);
  if (!d) return <p>Chargement...</p>;

  return (
    <div style={{ padding: 16 }}>
      <h2>Détection des risques (alerte précoce)</h2>
      <p>
        Score : moyenne faible, absences répétées et impayés. 4 points ou plus =
        risque élevé.
      </p>
      <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
        <Card label="Risque élevé" value={d.counts.élevé} color="#f44336" />
        <Card label="Risque moyen" value={d.counts.moyen} color="#ff9800" />
        <Card label="Risque faible" value={d.counts.faible} color="#4caf50" />
      </div>

      <h3>Élèves à suivre en priorité</h3>
      <table border="1" cellPadding="6" style={{ borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th>Élève</th>
            <th>Absences</th>
            <th>Moyenne</th>
            <th>Impayé (DT)</th>
            <th>Score</th>
            <th>Raisons</th>
          </tr>
        </thead>
        <tbody>
          {d.topRisk.map((r, i) => (
            <tr key={i}>
              <td>{r.name}</td>
              <td>{r.absences}</td>
              <td>{r.average}</td>
              <td>{r.due}</td>
              <td>{r.score}</td>
              <td>{r.reasons}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
