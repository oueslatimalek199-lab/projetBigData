import { useEffect, useState } from "react";
import api from "../api/axios";
import Card from "../components/Card";

export default function Suivi() {
  const [d, setD] = useState(null);
  useEffect(() => {
    api.get("/portal/me").then(({ data }) => setD(data));
  }, []);
  if (!d) return <p>Chargement...</p>;
  if (!d.children.length)
    return <p style={{ padding: 16 }}>Aucun élève associé à ce compte.</p>;

  const th = { border: "1px solid #ccc", padding: 6 };

  return (
    <div style={{ padding: 16 }}>
      {d.children.map((c, i) => (
        <section key={i} style={{ marginBottom: 32 }}>
          <h2>
            {c.name} — classe {c.className}
          </h2>

          <div
            style={{
              display: "flex",
              gap: 12,
              flexWrap: "wrap",
              marginBottom: 16,
            }}
          >
            <Card
              label="Moyenne générale"
              value={c.overall ?? "-"}
              color={c.overall < 10 ? "#f44336" : "#4caf50"}
            />
            <Card label="Absences" value={c.absences.total} color="#ff9800" />
            <Card
              label="Non justifiées"
              value={c.absences.unjustified}
              color="#f44336"
            />
            {c.fees && (
              <Card
                label={`Reste à payer ${c.fees.year} (DT)`}
                value={c.fees.due}
                color={c.fees.due ? "#f44336" : "#4caf50"}
              />
            )}
          </div>

          <h3>Notes</h3>
          <table style={{ borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={th}>Matière</th>
                <th style={th}>T1</th>
                <th style={th}>T2</th>
                <th style={th}>T3</th>
                <th style={th}>Moyenne</th>
              </tr>
            </thead>
            <tbody>
              {c.grades.map((g) => (
                <tr key={g.name}>
                  <td style={th}>{g.name}</td>
                  <td style={th}>{g.t1 ?? "-"}</td>
                  <td style={th}>{g.t2 ?? "-"}</td>
                  <td style={th}>{g.t3 ?? "-"}</td>
                  <td style={th}>
                    <b>{g.avg ?? "-"}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3>Dernières absences</h3>
          <ul>
            {c.absences.recent.map((a, k) => (
              <li key={k}>
                {new Date(a.date).toLocaleDateString("fr-FR")} :{" "}
                {a.justified ? "justifiée" : "non justifiée"}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
