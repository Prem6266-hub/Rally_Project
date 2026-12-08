import type { ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/authContext";
import AuthPage from "./features/auth/pages/AuthPage";
import WelcomePage from "./features/auth/pages/WelcomePage";
import AppLayout from "./components/layout/AppLayout";
import "./styles.css";
import "./components/layout/layout.css";
import "./features/auth/styles.css";
import "./features/rallies/styles.css";
import "./features/tasks/styles.css";
import "./features/messages/styles.css";
import "./features/decisions/styles.css";
import "./features/ai/styles.css";

function Protected({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="empty"><span className="loader"/></div>;
  return user ? <>{children}</> : <Navigate to="/login" replace />;
}

export default function App() {
  return <BrowserRouter><Routes>
    <Route path="/login" element={<AuthPage mode="login"/>}/>
    <Route path="/signup" element={<AuthPage mode="signup"/>}/>
    <Route path="/welcome" element={<Protected><WelcomePage/></Protected>}/>
    <Route path="/*" element={<Protected><AppLayout/></Protected>}/>
  </Routes></BrowserRouter>;
}
