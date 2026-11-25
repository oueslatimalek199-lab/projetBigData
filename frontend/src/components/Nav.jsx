import { NavLink } from "react-router-dom";

const STAFF = [
  ["/general", "Général"],
  ["/pedagogie", "Pédagogie"],
  ["/absences", "Absences"],
  ["/risques", "Risques"],
  ["/previsions", "Prévisions"],
  ["/finances", "Finances"],
];

const LINKS = {
  admin: [["/gestion", "Gestion"], ...STAFF],
  directeur: [["/general", "Général"], ...STAFF],
  comptable: [["/finances", "Finances"]],
  enseignant: [["/notes", "Saisie des notes"]],
  parent: [["/suivi", "Suivi de mon enfant"]],
  eleve: [["/suivi", "Mon suivi"]],
};

const linkStyle = ({ isActive }) => ({
  marginRight: 16,
  fontWeight: isActive ? "bold" : "normal",
});

export default function Nav() {
  const role = localStorage.getItem("role");
  const logout = () => {
    localStorage.clear();
    window.location.href = "/login";
  };

  return (
    <nav
      style={{ padding: 12, borderBottom: "1px solid #ddd", marginBottom: 16 }}
    >
      {(LINKS[role] || []).map(([to, label]) => (
        <NavLink key={to} to={to} style={linkStyle}>
          {label}
        </NavLink>
      ))}
      <span style={{ float: "right" }}>
        {localStorage.getItem("name")} ({role}){" "}
        <button onClick={logout}>Déconnexion</button>
      </span>
    </nav>
  );
}
