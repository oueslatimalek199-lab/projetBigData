import { Navigate } from "react-router-dom";
import Nav from "./Nav";

const HOME = {
  admin: "/gestion",
  directeur: "/general",
  comptable: "/finances",
  enseignant: "/notes",
  parent: "/suivi",
  eleve: "/suivi",
};

export default function ProtectedRoute({ roles, children }) {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  if (!token) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(role))
    return <Navigate to={HOME[role] || "/login"} replace />;

  return (
    <>
      <Nav />
      {children}
    </>
  );
}
