import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/authContext";
import Icon from "../../../components/common/Icon";
import DismissibleError from "../../../components/common/DismissibleError";

export default function AuthPage({ mode }: { mode: "login" | "signup" }) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/welcome" replace />;
  async function submit(e: FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      if (mode === "signup") await register({ name, email, password }); else await login({ email, password });
      navigate("/welcome");
    } catch (err) { setError(err instanceof Error ? err.message : "Unable to continue"); }
    finally { setBusy(false); }
  }
  return <div className="auth-page">
      <section className="auth-visual">
        <div className="brand"><span className="brand-mark"><Icon name="rally"/></span><span>Rally</span></div>
        <div className="auth-copy"><h1>Move ideas forward, together.</h1><p>One shared workspace for decisions, tasks, conversations, and momentum.</p></div>
        <div className="muted" style={{color:"#aeb3ca"}}>© 2026 Rally</div>
      </section>
      <section className="auth-panel"><form className="auth-form" onSubmit={submit}>
        <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
        <p>{mode === "login" ? "Sign in to continue to Rally." : "Start organizing your team today."}</p>
        {error && <DismissibleError key={error} message={error}/>}
        {mode === "signup" && <div className="field"><label>Full name</label><input className="input" value={name} onChange={e=>setName(e.target.value)} placeholder="Alex Morgan" required/></div>}
        <div className="field"><label>Email address</label><input className="input" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@company.com" required/></div>
        <div className="field"><label>Password</label><input className="input" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters" required minLength={mode==="signup"?6:1}/></div>
        <button className="button primary" disabled={busy}>{busy ? <span className="loader"/> : mode==="login"?"Sign in":"Create account"}</button>
        <p style={{marginTop:18,textAlign:"center"}}>{mode==="login"?"New to Rally?":"Already have an account?"} <Link to={mode==="login"?"/signup":"/login"} style={{color:"var(--primary)",fontWeight:800}}>{mode==="login"?"Create account":"Sign in"}</Link></p>
      </form></section>
  </div>;
}
