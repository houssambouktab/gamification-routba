import { Navigate } from 'react-router-dom';

// Register is merged into LoginPage as a tab in the Stitch design
export default function RegisterPage() {
  return <Navigate to="/login" replace />;
}
