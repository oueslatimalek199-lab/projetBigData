import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import General from "./pages/General";
import Finances from "./pages/Finances";
import Pedagogie from "./pages/Pedagogie";
import Risques from "./pages/Risques";
import Absences from "./pages/Absences";
import Previsions from "./pages/Previsions";
import ProtectedRoute from "./components/ProtectedRoute";

const STAFF = ["admin", "directeur"];
const page = (el, roles = STAFF) => (
  <ProtectedRoute roles={roles}>{el}</ProtectedRoute>
);

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/general" element={page(<General />)} />
        <Route
          path="/finances"
          element={page(<Finances />, [...STAFF, "comptable"])}
        />
        <Route path="/pedagogie" element={page(<Pedagogie />)} />
        <Route path="/absences" element={page(<Absences />)} />
        <Route path="/risques" element={page(<Risques />)} />
        <Route path="/previsions" element={page(<Previsions />)} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
