import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";

export default function Register() {
  const [f, setF] = useState({
    schoolName: "",
    city: "",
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
      const { data } = await api.post("/auth/register-school", f);
      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.role);
      localStorage.setItem("name", data.name);
      navigate("/gestion");
    } catch (err) {
      setError(err.response?.data?.message || "Erreur");
    }
  };

  return (
    <div style={{ maxWidth: 380, margin: "60px auto" }}>
      <h2>Créer mon établissement</h2>
      <form onSubmit={submit}>
        <input
          style={field}
          placeholder="Nom de l'établissement"
          value={f.schoolName}
          onChange={set("schoolName")}
          required
        />
        <input
          style={field}
          placeholder="Ville"
          value={f.city}
          onChange={set("city")}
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
        <button type="submit">Créer</button>
        {error && <p style={{ color: "red" }}>{error}</p>}
      </form>
      <p>
        Déjà un compte ? <Link to="/login">Se connecter</Link>
      </p>
    </div>
  );
}
