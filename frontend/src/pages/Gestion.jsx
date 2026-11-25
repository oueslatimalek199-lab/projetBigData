import { useEffect, useState } from "react";
import api from "../api/axios";

const ROLES = ["directeur", "enseignant", "comptable", "parent", "eleve"];
const box = {
  border: "1px solid #ddd",
  borderRadius: 8,
  padding: 12,
  marginBottom: 24,
};
const inp = { marginRight: 8, marginBottom: 8 };
const cell = { border: "1px solid #ccc", padding: 6 };

export default function Gestion() {
  const [d, setD] = useState(null);
  const [msg, setMsg] = useState("");
  const [cls, setCls] = useState({ name: "", level: "", capacity: 30 });
  const [stu, setStu] = useState({
    firstName: "",
    lastName: "",
    classId: "",
    tuitionFee: 1200,
  });
  const [usr, setUsr] = useState({
    name: "",
    email: "",
    password: "",
    role: "enseignant",
    studentId: "",
  });

  const load = () => api.get("/admin/data").then(({ data }) => setD(data));
  useEffect(() => {
    load();
  }, []);

  const send = async (e, url, body, reset) => {
    e.preventDefault();
    try {
      await api.post(url, body);
      reset();
      setMsg("Enregistré");
      load();
    } catch (err) {
      setMsg(err.response?.data?.message || "Erreur");
    }
  };

  const remove = async (id) => {
    try {
      await api.delete(`/admin/users/${id}`);
      load();
    } catch (err) {
      setMsg(err.response?.data?.message || "Erreur");
    }
  };

  if (!d) return <p>Chargement...</p>;
  const clName = Object.fromEntries(d.classes.map((c) => [c._id, c.name]));
  const needsStudent = usr.role === "parent" || usr.role === "eleve";

  return (
    <div style={{ padding: 16 }}>
      <h2>Gestion de l'établissement</h2>
      <p>
        Code de l'établissement (à donner aux parents et élèves) :{" "}
        <b>{d.school?.code}</b>
      </p>
      {msg && (
        <p>
          <b>{msg}</b>
        </p>
      )}

      <section style={box}>
        <h3>Classes ({d.classes.length})</h3>
        <form
          onSubmit={(e) =>
            send(e, "/admin/classes", cls, () =>
              setCls({ name: "", level: "", capacity: 30 }),
            )
          }
        >
          <input
            style={inp}
            placeholder="Nom (ex : 7A)"
            value={cls.name}
            onChange={(e) => setCls({ ...cls, name: e.target.value })}
            required
          />
          <input
            style={inp}
            placeholder="Niveau"
            value={cls.level}
            onChange={(e) => setCls({ ...cls, level: e.target.value })}
          />
          <input
            style={{ ...inp, width: 80 }}
            type="number"
            placeholder="Capacité"
            value={cls.capacity}
            onChange={(e) => setCls({ ...cls, capacity: e.target.value })}
          />
          <button type="submit">Ajouter</button>
        </form>
        <p>{d.classes.map((c) => c.name).join(", ") || "Aucune classe"}</p>
      </section>

      <section style={box}>
        <h3>Élèves ({d.students.length})</h3>
        <form
          onSubmit={(e) =>
            send(e, "/admin/students", stu, () =>
              setStu({ ...stu, firstName: "", lastName: "" }),
            )
          }
        >
          <input
            style={inp}
            placeholder="Prénom"
            value={stu.firstName}
            onChange={(e) => setStu({ ...stu, firstName: e.target.value })}
            required
          />
          <input
            style={inp}
            placeholder="Nom"
            value={stu.lastName}
            onChange={(e) => setStu({ ...stu, lastName: e.target.value })}
            required
          />
          <select
            style={inp}
            value={stu.classId}
            onChange={(e) => setStu({ ...stu, classId: e.target.value })}
            required
          >
            <option value="">Classe...</option>
            {d.classes.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            style={{ ...inp, width: 100 }}
            type="number"
            placeholder="Frais (DT)"
            value={stu.tuitionFee}
            onChange={(e) => setStu({ ...stu, tuitionFee: e.target.value })}
          />
          <button type="submit">Ajouter</button>
        </form>
        <table style={{ borderCollapse: "collapse", marginTop: 12 }}>
          <thead>
            <tr>
              <th style={cell}>Élève</th>
              <th style={cell}>Classe</th>
              <th style={cell}>Matricule</th>
            </tr>
          </thead>
          <tbody>
            {d.students
              .slice(-10)
              .reverse()
              .map((s) => (
                <tr key={s._id}>
                  <td style={cell}>
                    {s.firstName} {s.lastName}
                  </td>
                  <td style={cell}>{clName[s.classId] || "?"}</td>
                  <td style={cell}>
                    <b>{s.matricule}</b>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </section>

      <section style={box}>
        <h3>Comptes utilisateurs ({d.users.length})</h3>
        <form
          onSubmit={(e) =>
            send(e, "/admin/users", usr, () =>
              setUsr({
                ...usr,
                name: "",
                email: "",
                password: "",
                studentId: "",
              }),
            )
          }
        >
          <input
            style={inp}
            placeholder="Nom"
            value={usr.name}
            onChange={(e) => setUsr({ ...usr, name: e.target.value })}
            required
          />
          <input
            style={inp}
            type="email"
            placeholder="Email"
            value={usr.email}
            onChange={(e) => setUsr({ ...usr, email: e.target.value })}
            required
          />
          <input
            style={inp}
            type="password"
            placeholder="Mot de passe (8 min.)"
            value={usr.password}
            onChange={(e) => setUsr({ ...usr, password: e.target.value })}
            required
          />
          <select
            style={inp}
            value={usr.role}
            onChange={(e) =>
              setUsr({ ...usr, role: e.target.value, studentId: "" })
            }
          >
            {ROLES.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
          {needsStudent && (
            <select
              style={inp}
              value={usr.studentId}
              onChange={(e) => setUsr({ ...usr, studentId: e.target.value })}
              required
            >
              <option value="">Élève lié...</option>
              {d.students.map((s) => (
                <option key={s._id} value={s._id}>
                  {s.firstName} {s.lastName} ({clName[s.classId] || "?"})
                </option>
              ))}
            </select>
          )}
          <button type="submit">Créer le compte</button>
        </form>

        <table style={{ borderCollapse: "collapse", marginTop: 12 }}>
          <thead>
            <tr>
              <th style={cell}>Nom</th>
              <th style={cell}>Email</th>
              <th style={cell}>Rôle</th>
              <th style={cell}></th>
            </tr>
          </thead>
          <tbody>
            {d.users.map((u) => (
              <tr key={u._id}>
                <td style={cell}>{u.name}</td>
                <td style={cell}>{u.email}</td>
                <td style={cell}>{u.role}</td>
                <td style={cell}>
                  {u.role !== "admin" && (
                    <button onClick={() => remove(u._id)}>Supprimer</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
