import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";

export default function Join() {
  const [f, setF] = useState({
    schoolCode: "",
    matricule: "",
    role: "parent",
    name: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const field = { display: "block", width: "100%", marginBottom: 8 };

  const submit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post("/auth/join", f);
      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.role);
      localStorage.setItem("name", data.name);
      navigate("/suivi");
    } catch (err) {
      setError(err.response?.data?.message || "Erreur");
    }
  };

  return (
    <div style={{ maxWidth: 380, margin: "60px auto" }}>
      <h2>Rejoindre mon établissement</h2>
      <form onSubmit={submit}>
        <select style={field} value={f.role} onChange={set("role")}>
          <option value="parent">Je suis parent</option>
          <option value="eleve">Je suis élève</option>
        </select>
        <input
          style={field}
          placeholder="Code de l'établissement"
          value={f.schoolCode}
          onChange={set("schoolCode")}
          required
        />
        <input
          style={field}
          placeholder="Matricule de l'élève"
          value={f.matricule}
          onChange={set("matricule")}
          required
        />
        <input
          style={field}
          placeholder="Votre nom"
          value={f.name}
          onChange={set("name")}
          required
        />
        <input
          style={field}
          type="email"
          placeholder="Email"
          value={f.email}
          onChange={set("email")}
          required
        />
        <input
          style={field}
          type="password"
          placeholder="Mot de passe (8 caractères min.)"
          value={f.password}
          onChange={set("password")}
          required
        />
        <button type="submit">Créer mon compte</button>
        {error && <p style={{ color: "red" }}>{error}</p>}
      </form>
      <p>
        Déjà un compte ? <Link to="/login">Se connecter</Link>
      </p>
    </div>
  );
}
