import { Navigate } from 'react-router-dom';
import Nav from './Nav';

export default function ProtectedRoute({ roles, children }) {
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('role');

  if (!token) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(role)) return <Navigate to="/login" replace />;

  return (
    <>
      <Nav />
      {children}
    </>
  );
}