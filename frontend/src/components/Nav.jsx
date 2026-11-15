import { NavLink } from "react-router-dom";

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
      {role !== "comptable" && (
        <>
          <NavLink to="/general" style={linkStyle}>
            Général
          </NavLink>
          <NavLink to="/pedagogie" style={linkStyle}>
            Pédagogie
          </NavLink>
          <NavLink to="/absences" style={linkStyle}>
            Absences
          </NavLink>
          <NavLink to="/risques" style={linkStyle}>
            Risques
          </NavLink>
          <NavLink to="/previsions" style={linkStyle}>
            Prévisions
          </NavLink>
        </>
      )}
      <NavLink to="/finances" style={linkStyle}>
        Finances
      </NavLink>
      <span style={{ float: "right" }}>
        {localStorage.getItem("name")}{" "}
        <button onClick={logout}>Déconnexion</button>
      </span>
    </nav>
  );
}
