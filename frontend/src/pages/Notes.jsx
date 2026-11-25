import { useEffect, useState } from "react";
import api from "../api/axios";

export default function Notes() {
  const [data, setData] = useState(null);
  const [className, setClassName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [term, setTerm] = useState(1);
  const [value, setValue] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    api.get("/portal/teacher/students").then(({ data }) => setData(data));
  }, []);
  if (!data) return <p>Chargement...</p>;

  const students = data.students.filter(
    (s) => !className || s.className === className,
  );

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/portal/teacher/grades", {
        studentId,
        subjectId,
        term,
        value,
      });
      setMsg("Note enregistrée");
      setValue("");
    } catch (err) {
      setMsg(err.response?.data?.message || "Erreur");
    }
  };

  const field = { display: "block", width: "100%", marginBottom: 10 };

  return (
    <div style={{ maxWidth: 420, padding: 16 }}>
      <h2>Saisie des notes</h2>
      <form onSubmit={submit}>
        <label>Classe</label>
        <select
          style={field}
          value={className}
          onChange={(e) => {
            setClassName(e.target.value);
            setStudentId("");
          }}
        >
          <option value="">Toutes les classes</option>
          {data.classes.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>

        <label>Élève</label>
        <select
          style={field}
          value={studentId}
          onChange={(e) => setStudentId(e.target.value)}
          required
        >
          <option value="">Choisir...</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.className})
            </option>
          ))}
        </select>

        <label>Matière</label>
        <select
          style={field}
          value={subjectId}
          onChange={(e) => setSubjectId(e.target.value)}
          required
        >
          <option value="">Choisir...</option>
          {data.subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <label>Trimestre</label>
        <select
          style={field}
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        >
          <option value={1}>1</option>
          <option value={2}>2</option>
          <option value={3}>3</option>
        </select>

        <label>Note /20</label>
        <input
          style={field}
          type="number"
          min="0"
          max="20"
          step="0.25"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          required
        />

        <button type="submit">Enregistrer</button>
        {msg && <p>{msg}</p>}
      </form>
    </div>
  );
}
