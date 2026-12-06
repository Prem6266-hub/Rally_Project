
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import "./styles.css";
import { useAuth } from "./context/authContext";
import { getRallies, createRally, getRallyById, updateRally, deleteRally, leaveRally, removeRallyMember } from "./features/rallies/rallyServices";
import type { RallyDetails, RallyListItem } from "./features/rallies/rallyTypes";
import { getTasks, createTask, updateTask, deleteTask } from "./features/tasks/taskService";
import type { Task, TaskStatus } from "./features/tasks/taskTypes";
import { getMessages, sendMessage, editMessage, deleteMessage, createTaskFromMessage } from "./features/messages/messageService";
import type { Message } from "./features/messages/messageTypes";
import { getDecisions, createDecision, castVote, closeDecision } from "./features/decisions/decisionService";
import type { Decision, DecisionWithVotes, VoteType } from "./features/decisions/decisionTypes";
import { getReceivedInvitations, respondToInvitation, sendInvitation, getSentInvitations } from "./features/invitations/invitationService";
import type { ReceivedInvitation, SentInvitation } from "./features/invitations/invitationTypes";
import { chatWithAi, getAIConversationHistory, getRallyInsights, analyzeConversation, resolveAIAction } from "./features/ai/aiService";
import { connectSocket, disconnectSocket, joinRallyRoom, leaveRallyRoom, socket } from "./services/socket";
import Footer from "./components/layout/footer";

type NotificationItem = { id: string; title: string; description: string; time: string; unread: boolean; type: "invite" | "task" | "message" | "member" | "poll" };

const Icon = ({ name, size = 18 }: { name: string; size?: number }) => {
  const paths: Record<string, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    rally: <><circle cx="12" cy="12" r="9"/><path d="m8 14 2-5 2 3 2-6 2 8"/></>,
    invite: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
    sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.66 6.34l1.41-1.41"/></>,
    moon: <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>,
    menu: <path d="M4 6h16M4 12h16M4 18h16"/>,
    plus: <path d="M12 5v14M5 12h14"/>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    chat: <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/>,
    task: <><rect x="3" y="3" width="18" height="18" rx="3"/><path d="m8 12 3 3 5-6"/></>,
    poll: <><path d="M4 20V10M10 20V4M16 20v-7M22 20V7"/></>,
    ai: <><path d="M12 3v18M3 12h18"/><circle cx="12" cy="12" r="4"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] ?? paths.grid}</svg>;
};

function Protected({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="empty"><span className="loader"/></div>;
  return user ? <>{children}</> : <Navigate to="/login" replace />;
}

function AuthPage({ mode }: { mode: "login" | "signup" }) {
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
        {error && <div className="alert error">{error}</div>}
        {mode === "signup" && <div className="field"><label>Full name</label><input className="input" value={name} onChange={e=>setName(e.target.value)} placeholder="Alex Morgan" required/></div>}
        <div className="field"><label>Email address</label><input className="input" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@company.com" required/></div>
        <div className="field"><label>Password</label><input className="input" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters" required minLength={mode==="signup"?6:1}/></div>
        <button className="button primary" disabled={busy}>{busy ? <span className="loader"/> : mode==="login"?"Sign in":"Create account"}</button>
        <p style={{marginTop:18,textAlign:"center"}}>{mode==="login"?"New to Rally?":"Already have an account?"} <Link to={mode==="login"?"/signup":"/login"} style={{color:"var(--primary)",fontWeight:800}}>{mode==="login"?"Create account":"Sign in"}</Link></p>
      </form></section>
  </div>;
}

function WelcomePage() {
  const {user}=useAuth();
  const features=[
    {icon:"rally",title:"Bring your team together",text:"Create shared Rally workspaces where people, goals, and progress stay connected."},
    {icon:"task",title:"Turn plans into progress",text:"Create tasks, assign owners, set due dates, and keep the next steps clear."},
    {icon:"poll",title:"Make decisions as a team",text:"Run quick polls, gather votes, and see where everyone stands."},
    {icon:"chat",title:"Keep conversations moving",text:"Discuss work in context, share updates, and keep decisions close to the work."},
  ];
  return <div className="welcome-page">
    <header className="welcome-nav">
      <Link className="welcome-brand" to="/"><span className="brand-mark"><Icon name="rally"/></span><span>Rally</span></Link>
      <Link className="button primary" to="/">Go to Dashboard<Icon name="grid"/></Link>
    </header>
    <main className="welcome-main">
      <section className="welcome-hero">
        <div className="welcome-copy">
          <span className="welcome-eyebrow">WELCOME TO RALLY</span>
          <h1>Welcome{user?.name?`, ${user.name}`:""}.<br/><span>Let’s move things forward.</span></h1>
          <p>Rally gives your team one clear place to plan work, make decisions, and stay in sync — so good ideas turn into real progress.</p>
          <Link className="button primary welcome-cta" to="/">Explore your Dashboard<Icon name="grid"/></Link>
          <div className="welcome-proof"><span className="welcome-proof-icon"><Icon name="users" size={16}/></span>One workspace for your whole team</div>
        </div>
        <div className="welcome-preview" aria-label="Preview of a Rally team workspace">
          <div className="welcome-preview-top"><div><span className="welcome-preview-label">YOUR WORKSPACE</span><strong>Product launch</strong></div><span className="welcome-live"><i/>On track</span></div>
          <div className="welcome-progress"><div><span>Team progress</span><strong>68%</strong></div><span className="welcome-progress-track"><i/></span></div>
          <div className="welcome-preview-section"><span className="welcome-preview-label">UP NEXT</span>
            <div className="welcome-preview-task"><span className="welcome-task-check"><Icon name="task" size={14}/></span><span><strong>Finalize launch plan</strong><small>Assigned to Maya · Today</small></span><span className="welcome-task-status">In progress</span></div>
            <div className="welcome-preview-task"><span className="welcome-task-check done"><Icon name="task" size={14}/></span><span><strong>Review campaign brief</strong><small>Completed · Yesterday</small></span><span className="welcome-task-done">Done</span></div>
          </div>
          <div className="welcome-preview-footer"><span className="welcome-avatar">MC</span><span className="welcome-avatar second">JR</span><span className="welcome-avatar third">AL</span><span>Teamwork, all in one place</span></div>
        </div>
      </section>
      <section className="welcome-features">
        <div className="welcome-section-heading"><span className="welcome-eyebrow">LESS SCATTER. MORE MOMENTUM.</span><h2>Everything your team needs to rally around the work.</h2><p>Keep the important things connected, from the first conversation to the final result.</p></div>
        <div className="welcome-feature-grid">{features.map(feature=><article className="welcome-feature" key={feature.title}><span className="welcome-feature-icon"><Icon name={feature.icon} size={21}/></span><h3>{feature.title}</h3><p>{feature.text}</p></article>)}</div>
      </section>
      <section className="welcome-bottom-cta"><div><span className="welcome-eyebrow">READY WHEN YOU ARE</span><h2>Your team’s next win starts here.</h2><p>Head to your dashboard to create a Rally or pick up where your team left off.</p></div><Link className="button primary welcome-cta" to="/">Go to Dashboard<Icon name="grid"/></Link></section>
    </main>
    <Footer/>
  </div>;
}

function Modal({ title, onClose, children }: { title:string; onClose:()=>void; children:ReactNode }) {
  const titleId=useId();
  const onCloseRef=useRef(onClose);
  useEffect(()=>{onCloseRef.current=onClose},[onClose]);
  useEffect(()=>{
    const body=document.body;
    const root=document.documentElement;
    const previousBodyOverflow=body.style.overflow;
    const previousRootOverflow=root.style.overflow;
    const previousBodyPadding=body.style.paddingRight;
    const scrollbarWidth=window.innerWidth-root.clientWidth;

    body.style.overflow="hidden";
    root.style.overflow="hidden";
    if(scrollbarWidth>0)body.style.paddingRight=`${scrollbarWidth}px`;

    const onKeyDown=(event:KeyboardEvent)=>{
      if(event.key==="Escape")onCloseRef.current();
    };
    document.addEventListener("keydown",onKeyDown);

    return()=>{
      body.style.overflow=previousBodyOverflow;
      root.style.overflow=previousRootOverflow;
      body.style.paddingRight=previousBodyPadding;
      document.removeEventListener("keydown",onKeyDown);
    };
  },[]);

  return <div className="modal-backdrop" onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby={titleId}><div className="modal-header"><h2 id={titleId}>{title}</h2><button className="icon-button" aria-label="Close dialog" onClick={onClose}>×</button></div><div className="modal-body">{children}</div></div>
  </div>;
}

function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [theme, setTheme] = useState<"light"|"dark">(()=>(localStorage.getItem("rally-theme") as "light"|"dark") || "light");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  useEffect(()=>{
    document.documentElement.dataset.theme=theme;
    localStorage.setItem("rally-theme",theme);
  },[theme]);
  useEffect(()=>{
    if(!sidebarOpen)return;
    const root=document.documentElement;
    const body=document.body;
    const previousRootOverflow=root.style.overflow;
    const previousBodyOverflow=body.style.overflow;
    root.style.overflow="hidden";
    body.style.overflow="hidden";
    return()=>{
      root.style.overflow=previousRootOverflow;
      body.style.overflow=previousBodyOverflow;
    };
  },[sidebarOpen]);
  useEffect(()=>{ connectSocket(); return ()=>disconnectSocket(); },[]);
  useEffect(()=>{
    const onInvite=()=>setNotifications(n=>[{id:crypto.randomUUID(),title:"Rally invitation",description:"You have a new invitation",time:"Now",unread:true,type:"invite"},...n]);
    const onTask=(task:Task)=>{
      if (task.created_by !== user?.id) setNotifications(n=>[{id:crypto.randomUUID(),title:"New task",description:task.title,time:"Now",unread:true,type:"task"},...n]);
    };
    const onAssigned=(task:Task)=>{
      if (task.assigned_to && task.assigned_to === user?.id && task.created_by !== user?.id) setNotifications(n=>[{id:crypto.randomUUID(),title:"Task assigned",description:task.title,time:"Now",unread:true,type:"task"},...n]);
    };
    const onMessage=(message:Message)=>{
      if (message.sender_id !== user?.id) setNotifications(n=>[{id:crypto.randomUUID(),title:"New message",description:message.content,time:"Now",unread:true,type:"message"},...n]);
    };
    const onMember=(data:{rallyId:string;userId:string})=>{
      if (data.userId !== user?.id) setNotifications(n=>[{id:crypto.randomUUID(),title:"Member joined",description:"A new member joined a Rally",time:"Now",unread:true,type:"member"},...n]);
    };
    const onDecision=(decision:Decision)=>{
      if (decision.created_by !== user?.id) setNotifications(n=>[{id:crypto.randomUUID(),title:"New poll",description:decision.title,time:"Now",unread:true,type:"poll"},...n]);
    };
    socket.on("invitation-received",onInvite); socket.on("new-task",onTask); socket.on("task-assigned",onAssigned); socket.on("new-message",onMessage); socket.on("member-joined",onMember); socket.on("new-decision",onDecision);
    return()=>{socket.off("invitation-received",onInvite);socket.off("new-task",onTask);socket.off("task-assigned",onAssigned);socket.off("new-message",onMessage);socket.off("member-joined",onMember);socket.off("new-decision",onDecision)};
  },[user?.id]);
  async function signOut(){ await logout(); disconnectSocket(); navigate("/login"); }

  return <div className="app-shell">
    <header className="topbar">
      <button className="icon-button mobile-menu" aria-label="Toggle sidebar" aria-expanded={sidebarOpen} onClick={()=>setSidebarOpen(v=>!v)}><Icon name="menu"/></button>
      <Link className="brand" to="/"><span className="brand-mark"><Icon name="rally"/></span><span>Rally</span></Link>
      <div className="topbar-actions">
        <button className="icon-button" title="Toggle theme" onClick={()=>setTheme(theme==="light"?"dark":"light")}><Icon name={theme==="light"?"moon":"sun"} /></button>
        <button className="icon-button" title="Notifications" onClick={()=>{setNotificationsOpen(v=>!v);setProfileOpen(false);setNotifications(n=>n.map(x=>({...x,unread:false})))}}><Icon name="bell"/>{notifications.some(n=>n.unread)&&<span className="badge-dot"/>}</button>
        <button className="avatar" title="Profile" onClick={()=>{setProfileOpen(v=>!v);setNotificationsOpen(false)}}>{user?.name?.slice(0,2).toUpperCase()}</button>
      </div>
      {notificationsOpen&&<div className="notifications"><div className="panel-header"><h3>Notifications</h3></div>{notifications.length?notifications.map(n=><div className="notification unread" key={n.id}><span className="notification-icon"><Icon name={n.type==="invite"?"invite":n.type==="task"?"task":n.type==="poll"?"poll":"chat"}/></span><div><strong>{n.title}</strong><p>{n.description}</p><p>{n.time}</p></div></div>):<div className="empty"><div><Icon name="bell" size={28}/><h3>You’re all caught up</h3><p>New Rally activity will appear here.</p></div></div>}</div>}
      {profileOpen&&<div className="profile-menu"><div style={{padding:"8px 10px",borderBottom:"1px solid var(--border)",marginBottom:"4px"}}><strong style={{fontSize:13}}>{user?.name}</strong><br/><span className="muted" style={{fontSize:11}}>{user?.email}</span></div><button onClick={signOut}>Sign out</button></div>}
    </header>
    <div className="layout">
      {sidebarOpen&&<button className="sidebar-backdrop" aria-label="Close sidebar" onClick={()=>setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen?"open":""}`}>
        <Link className={`sidebar-link ${location.pathname==="/"?"active":""}`} to="/" onClick={()=>setSidebarOpen(false)}><Icon name="grid"/>Dashboard</Link>
        <Link className={`sidebar-link ${location.pathname.startsWith("/rallies")?"active":""}`} to="/" onClick={()=>setSidebarOpen(false)}><Icon name="rally"/>My Rallies</Link>
        <Link className={`sidebar-link ${location.pathname==="/invitations"?"active":""}`} to="/invitations" onClick={()=>setSidebarOpen(false)}><Icon name="invite"/>Invitations</Link>
      </aside>
      <main className="main"><div className="route-content"><Routes>
        <Route path="/" element={<Dashboard/>}/>
        <Route path="/invitations" element={<InvitationsPage/>}/>
        <Route path="/rallies/:rallyId/*" element={<RallyWorkspace/>}/>
        <Route path="*" element={<Navigate to="/" replace/>}/>
      </Routes></div><Footer/></main>
    </div>
  </div>;
}

function Dashboard() {
  const [rallies,setRallies]=useState<RallyListItem[]>([]);
  const [rallyProgress,setRallyProgress]=useState<Record<string,{completed:number;total:number}>>({});
  const [received,setReceived]=useState<ReceivedInvitation[]>([]);
  const loadVersion=useRef(0);
  const [loading,setLoading]=useState(true);
  const [createOpen,setCreateOpen]=useState(false);
  const [title,setTitle]=useState("");
  const [description,setDescription]=useState("");
  const [error,setError]=useState("");
  async function load(){const version=++loadVersion.current;setLoading(true);setError("");try{const [r,inv]=await Promise.all([getRallies(),getReceivedInvitations()]);const taskResults=await Promise.all(r.data.map(async rally=>{const response=await getTasks(rally.id);const tasks=response.data.tasks;return [rally.id,{total:tasks.length,completed:tasks.filter(task=>task.status==="COMPLETED").length}] as const}));if(version===loadVersion.current){setRallies(r.data);setReceived(inv.data.invitations);setRallyProgress(Object.fromEntries(taskResults));}}catch(e){if(version===loadVersion.current)setError(e instanceof Error?e.message:"Could not load dashboard");}finally{if(version===loadVersion.current)setLoading(false)}} 
  useEffect(()=>{
    const onInvitation=()=>{void load()};
    socket.on("invitation-received",onInvitation);
    void load();
    return()=>{socket.off("invitation-received",onInvitation)};
  },[]);
  async function submit(e:FormEvent){e.preventDefault();try{await createRally({title,description:description||null});setCreateOpen(false);setTitle("");setDescription("");await load();}catch(e){setError(e instanceof Error?e.message:"Could not create Rally");}}
  const stats=useMemo(()=>({members:rallies.reduce((n,r)=>n+r.member_count,0),active:rallies.filter(r=>r.status==="ACTIVE").length,invites:received.length}),[rallies,received]);
  return <div className="page">
    <div className="page-header"><div><h1>Good to see you</h1><p>Here’s what your teams are working on.</p></div><button className="button primary" onClick={()=>setCreateOpen(true)}><Icon name="plus"/>Create Rally</button></div>
    {error&&<div className="alert error">{error}</div>}
    {loading?<div className="empty"><span className="loader"/></div>:<>
      <div className="stats-grid"><div className="stat"><strong>{rallies.length}</strong><span>Active Rallies</span></div><div className="stat"><strong>{stats.members}</strong><span>Team memberships</span></div><div className="stat"><strong>{stats.invites}</strong><span>Pending invitations</span></div></div>
      <div className="page-header" style={{marginBottom:12}}><div><h2 style={{fontSize:18,margin:0}}>My Rallies</h2></div></div>
      {rallies.length?<div className="grid-cards">{rallies.map(r=>{const progress=rallyProgress[r.id]||{completed:0,total:0};const percentage=progress.total?Math.round(progress.completed/progress.total*100):0;return <Link to={`/rallies/${r.id}`} className="card rally-card" key={r.id}><div className="card-kicker">{r.user_role}</div><h3>{r.title}</h3><div className="card-description muted">{r.description||"A shared workspace for the team."}</div><div className="rally-card-progress"><div className="rally-card-progress-label"><span>Team progress</span><strong>{percentage}%</strong></div><div className="rally-card-progress-track" role="progressbar" aria-label={`${r.title} task completion`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percentage}><i style={{width:`${percentage}%`}}/></div><span className="rally-card-progress-count">{progress.completed} of {progress.total} tasks completed</span></div><div className="card-footer"><span>{r.member_count} members</span><span>Open →</span></div></Link>})}</div>:<div className="card empty"><div><Icon name="rally" size={30}/><h3>No Rallies yet</h3><p>Create a Rally to start collaborating.</p><button className="button primary" onClick={()=>setCreateOpen(true)}>Create your first Rally</button></div></div>}
      {received.length>0&&<div style={{marginTop:24}}><div className="page-header" style={{marginBottom:12}}><h2 style={{fontSize:18,margin:0}}>Pending invitations</h2></div><div className="card">{received.slice(0,3).map(i=><div className="member" key={i.id}><div className="message-avatar">{i.rally_title.slice(0,2).toUpperCase()}</div><div className="member-info"><strong>{i.rally_title}</strong><span>Invited by {i.invited_by_name}</span></div><Link className="button small" to="/invitations">Review</Link></div>)}</div></div>}
    </>}
    {createOpen&&<Modal title="Create a new Rally" onClose={()=>setCreateOpen(false)}><form onSubmit={submit}><div className="field"><label>Rally name</label><input className="input" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Product launch" required/></div><div className="field"><label>Description</label><textarea className="textarea" value={description} onChange={e=>setDescription(e.target.value)} placeholder="What will this team accomplish?" /></div><div className="modal-actions"><button type="button" className="button" onClick={()=>setCreateOpen(false)}>Cancel</button><button className="button primary">Create Rally</button></div></form></Modal>}
  </div>;
}

function InvitationsPage() {
  const [received,setReceived]=useState<ReceivedInvitation[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [message,setMessage]=useState("");
  const loadVersion=useRef(0);
  async function load(){const version=++loadVersion.current;setLoading(true);try{const r=await getReceivedInvitations();if(version===loadVersion.current)setReceived(r.data.invitations);}catch(e){if(version===loadVersion.current)setError(e instanceof Error?e.message:"Could not load invitations");}finally{if(version===loadVersion.current)setLoading(false)}}
  useEffect(()=>{
    const onInvitation=()=>{void load()};
    socket.on("invitation-received",onInvitation);
    void load();
    return()=>{socket.off("invitation-received",onInvitation)};
  },[]);
  async function respond(id:string,action:"ACCEPT"|"REJECT"){try{await respondToInvitation(id,{action});setMessage(action==="ACCEPT"?"Invitation accepted":"Invitation rejected");await load();}catch(e){setError(e instanceof Error?e.message:"Could not respond");}}
  return <div className="page"><div className="page-header"><div><h1>Invitations</h1><p>Review Rally invitations sent to you.</p></div></div>{error&&<div className="alert error">{error}</div>} {message&&<div className="alert success">{message}</div>}<div className="card">{loading?<div className="empty"><span className="loader"/></div>:received.length?received.map(i=><div className="member" key={i.id}><div className="message-avatar">{i.rally_title.slice(0,2).toUpperCase()}</div><div className="member-info"><strong>{i.rally_title}</strong><span>{i.rally_description||"Rally invitation"} · From {i.invited_by_name}</span></div><button className="button small" onClick={()=>respond(i.id,"REJECT")}>Decline</button><button className="button small primary" onClick={()=>respond(i.id,"ACCEPT")}>Accept</button></div>):<div className="empty"><div><Icon name="invite" size={30}/><h3>No pending invitations</h3><p>Invitations sent to your account will appear here.</p></div></div>}</div></div>;
}

function RallyWorkspace() {
  const { rallyId="" }=useParams();
  const location=useLocation();
  const navigate=useNavigate();
  const { user }=useAuth();
  const [rally,setRally]=useState<RallyDetails|null>(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [settingsOpen,setSettingsOpen]=useState(false);
  const [inviteOpen,setInviteOpen]=useState(false);
  const [leaveOpen,setLeaveOpen]=useState(false);
  const [leaving,setLeaving]=useState(false);
  const [leaveError,setLeaveError]=useState("");
  const [tab,setTab]=useState(location.pathname.includes("/tasks")?"tasks":location.pathname.includes("/chat")?"chat":location.pathname.includes("/polls")?"polls":location.pathname.includes("/ai")?"ai":"overview");

  useEffect(()=>{
    let active=true;
    getRallyById(rallyId).then(r=>{if(active)setRally(r.data)}).catch(e=>setError(e instanceof Error?e.message:"Could not load Rally")).finally(()=>{if(active)setLoading(false)});
    if(!rallyId) return;
    connectSocket();
    const join = () => {
      joinRallyRoom(rallyId).catch(()=>{});
    };
    if (socket.connected) join();
    else socket.once("connect", join);
    return()=>{
      socket.off("connect", join);
      if (socket.connected) leaveRallyRoom(rallyId).catch(()=>{});
    };
  },[rallyId]);

  useEffect(()=>{const p=location.pathname;setTab(p.includes("/tasks")?"tasks":p.includes("/chat")?"chat":p.includes("/polls")?"polls":p.includes("/ai")?"ai":"overview")},[location.pathname]);
  function changeTab(next:string){setTab(next);navigate(next==="overview"?`/rallies/${rallyId}`:`/rallies/${rallyId}/${next}`)}
  async function leave(){setLeaving(true);setLeaveError("");try{await leaveRally(rallyId);navigate("/");}catch(e){setLeaveError(e instanceof Error?e.message:"Could not leave Rally")}finally{setLeaving(false)}}
  async function removeMember(id:string){try{await removeRallyMember(rallyId,id);const r=await getRallyById(rallyId);setRally(r.data)}catch(e){setError(e instanceof Error?e.message:"Could not remove member")}}
  if(loading)return <div className="empty"><span className="loader"/></div>;
  if(!rally)return <div className="page"><div className="alert error">{error||"Rally not found"}</div></div>;
  const isOwner=rally.members.find(m=>m.id===user?.id)?.role==="OWNER";
  return <div>
    <div className="workspace-header"><div className="workspace-title"><div><h1>{rally.title}</h1><p className="muted">{rally.description||"Team workspace"}</p></div><div style={{display:"flex",gap:8}}>{isOwner&&<><button className="button small" onClick={()=>setInviteOpen(true)}>Invite</button><button className="button small" onClick={()=>setSettingsOpen(true)}>Settings</button></>}<button className="button small danger" onClick={()=>{setLeaveError("");setLeaveOpen(true)}}>Leave</button></div></div>
      <div className="tabs">{["overview","tasks","chat","polls","ai"].map(t=><button key={t} className={`tab ${tab===t?"active":""}`} onClick={()=>changeTab(t)}>{t==="ai"?"AI assistant":t[0].toUpperCase()+t.slice(1)}</button>)}</div>
    </div>
    {error&&<div style={{padding:"12px 32px 0"}}><div className="alert error">{error}</div></div>}
    <div className="workspace-content">
      {tab==="overview"&&<Overview rally={rally} isOwner={isOwner} removeMember={removeMember}/>}
      {tab==="tasks"&&<TasksView rally={rally}/>}
      {tab==="chat"&&<ChatView rally={rally}/>}
      {tab==="polls"&&<PollsView rally={rally}/>}
      {tab==="ai"&&<AIView key={`${rally.id}:${user?.id}`} rally={rally}/>}
    </div>
    {settingsOpen&&<RallySettings rally={rally} onClose={()=>setSettingsOpen(false)} onSaved={async()=>{const r=await getRallyById(rallyId);setRally(r.data)}}/>}
    {inviteOpen&&<InviteModal rallyId={rallyId} onClose={()=>setInviteOpen(false)} />}
    {leaveOpen&&<Modal title="Leave this Rally?" onClose={()=>{if(!leaving)setLeaveOpen(false)}}><p>Are you sure you want to leave <strong>{rally.title}</strong>? You’ll lose access to its tasks, chat, and polls.</p>{leaveError&&<div className="alert error">{leaveError}</div>}<div className="modal-actions"><button className="button" disabled={leaving} onClick={()=>setLeaveOpen(false)}>Cancel</button><button className="button danger" disabled={leaving} onClick={leave}>{leaving?<span className="loader"/>:"Leave Rally"}</button></div></Modal>}
  </div>;
}

function Overview({rally,isOwner,removeMember}:{rally:RallyDetails;isOwner:boolean;removeMember:(id:string)=>void}) {
  const [tasks,setTasks]=useState<Task[]>([]);
  const [decisions,setDecisions]=useState<DecisionWithVotes[]>([]);
  useEffect(()=>{Promise.all([getTasks(rally.id),getDecisions(rally.id)]).then(([t,d])=>{setTasks(t.data.tasks);setDecisions(d.data)}).catch(()=>{})},[rally.id]);
  const done=tasks.filter(t=>t.status==="COMPLETED").length;
  return <>
    <div className="stats-grid">
      <div className="stat"><strong>{tasks.length}</strong><span>Total tasks</span></div>
      <div className="stat"><strong>{done}</strong><span>Completed</span></div>
      <div className="stat"><strong>{decisions.filter(d=>d.status==="OPEN").length}</strong><span>Open polls</span></div>
    </div>
    <div className="workspace-grid">
      <section className="panel overview-panel">
        <div className="panel-header"><h3>Team activity</h3></div>
        <div className="overview-activity-list">
          {tasks.length
            ? <div className="task-list">{tasks.map(t=><div className="task-card" key={t.id}>
                <div className="task-top">
                  <div><h4>{t.title}</h4><p className="muted" style={{fontSize:13,margin:0}}>{t.description||"No description"}</p></div>
                  <span className={`status ${t.status.toLowerCase()}`}>{t.status.replace("_"," ")}</span>
                </div>
              </div>)}</div>
            : <div className="empty"><div><Icon name="task" size={28}/><h3>No tasks yet</h3><p>Use the Tasks tab to add the first task.</p></div></div>}
        </div>
      </section>
      <section className="panel overview-panel overview-members-panel">
        <div className="panel-header"><h3>Members · {rally.members.length}</h3></div>
        <div className="members overview-members">{rally.members.map(m=>
          <div className="member" key={m.id}>
            <div className="message-avatar">{m.name.slice(0,2).toUpperCase()}</div>
            <div className="member-info"><strong>{m.name}</strong><span>{m.role}</span></div>
            {isOwner&&m.role==="MEMBER"&&<button className="button small danger" onClick={()=>removeMember(m.id)}>Remove</button>}
          </div>
        )}</div>
      </section>
    </div>
  </>;
}

function RallySettings({rally,onClose,onSaved}:{rally:RallyDetails;onClose:()=>void;onSaved:()=>Promise<void>}) {
  const [title,setTitle]=useState(rally.title); const [description,setDescription]=useState(rally.description||""); const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  async function save(e:FormEvent){e.preventDefault();setBusy(true);try{await updateRally(rally.id,{title,description:description||null});await onSaved();onClose()}catch(e){setError(e instanceof Error?e.message:"Could not save")}finally{setBusy(false)}}
  async function remove(){if(!confirm("Delete this Rally permanently?"))return;try{await deleteRally(rally.id);window.location.href="/"}catch(e){setError(e instanceof Error?e.message:"Could not delete")}}
  return <Modal title="Rally settings" onClose={onClose}><form onSubmit={save}>{error&&<div className="alert error">{error}</div>}<div className="field"><label>Name</label><input className="input" value={title} onChange={e=>setTitle(e.target.value)} required/></div><div className="field"><label>Description</label><textarea className="textarea" value={description} onChange={e=>setDescription(e.target.value)}/></div><div className="modal-actions"><button type="button" className="button danger" onClick={remove}>Delete Rally</button><button className="button primary" disabled={busy}>Save changes</button></div></form></Modal>;
}

function InviteModal({rallyId,onClose}:{rallyId:string;onClose:()=>void}) {
  const [email,setEmail]=useState(""); const [error,setError]=useState(""); const [sent,setSent]=useState<SentInvitation[]>([]);
  useEffect(()=>{getSentInvitations(rallyId).then(r=>setSent(r.data.invitations)).catch(()=>{})},[rallyId]);
  async function submit(e:FormEvent){e.preventDefault();try{await sendInvitation(rallyId,{email});setEmail("");setSent((await getSentInvitations(rallyId)).data.invitations)}catch(e){setError(e instanceof Error?e.message:"Could not send invitation")}}
  return <Modal title="Invite to Rally" onClose={onClose}>
    <form onSubmit={submit}>
      {error&&<div className="alert error">{error}</div>}
      <div className="field"><label>Registered email address</label><input className="input" type="email" value={email} onChange={e=>setEmail(e.target.value)} required/></div>
      <div className="modal-actions"><button className="button primary">Send invitation</button></div>
    </form>
    {sent.length>0&&<section className="invite-sent-section">
      <h3>Sent invitations</h3>
      <div className="invite-sent-list">{sent.map(s=><div className="member" key={s.id} style={{padding:"10px 0"}}>
        <div className="member-info"><strong>{s.invitee_name}</strong><span>{s.invitee_email}</span></div>
        <span className="status todo">{s.status}</span>
      </div>)}</div>
    </section>}
  </Modal>;
}

function TasksView({rally}:{rally:RallyDetails}) {
  const {user}=useAuth();
  const [tasks,setTasks]=useState<Task[]>([]); const [loading,setLoading]=useState(true); const [status,setStatus]=useState<TaskStatus|"">(""); const [assignee,setAssignee]=useState(""); const [sort,setSort]=useState<"due_date"|"created_at"|"title">("created_at"); const [modal,setModal]=useState(false); const [editing,setEditing]=useState<Task|null>(null); const [error,setError]=useState("");
  async function load(){setLoading(true);try{const r=await getTasks(rally.id,{...(status?{status}:{}),...(assignee?{assignedTo:assignee}:{}),sortBy:sort});setTasks(r.data.tasks)}catch(e){setError(e instanceof Error?e.message:"Could not load tasks")}finally{setLoading(false)}}
  useEffect(()=>{load()},[rally.id,status,assignee,sort]);
  async function changeStatus(task:Task,next:TaskStatus){try{await updateTask(task.id,{status:next});await load()}catch(e){setError(e instanceof Error?e.message:"Could not update task")}}
  async function remove(task:Task){if(!confirm("Delete this task?"))return;try{await deleteTask(task.id);await load()}catch(e){setError(e instanceof Error?e.message:"Could not delete task")}}
  return <><div className="task-toolbar"><select className="select" value={status} onChange={e=>setStatus(e.target.value as TaskStatus|"")}><option value="">All statuses</option><option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option></select><select className="select" value={assignee} onChange={e=>setAssignee(e.target.value)}><option value="">All assignees</option><option value="me">Assigned to me</option>{rally.members.map(m=><option value={m.id} key={m.id}>{m.name}</option>)}</select><select className="select" value={sort} onChange={e=>setSort(e.target.value as "due_date"|"created_at"|"title")}><option value="created_at">Newest</option><option value="due_date">Due date</option><option value="title">Title</option></select><button className="button primary" style={{marginLeft:"auto"}} onClick={()=>{setEditing(null);setModal(true)}}><Icon name="plus"/>New task</button></div>{error&&<div className="alert error">{error}</div>} {loading?<div className="empty"><span className="loader"/></div>:tasks.length?<div className="task-list task-list-scroll">{tasks.map(t=>{
    const canChangeStatus=t.created_by===user?.id||t.assigned_to===user?.id;
    const isOwner=rally.members.find(m=>m.id===user?.id)?.role==="OWNER";
    const canEditDetails=t.created_by===user?.id||isOwner;
    return <div className="task-card" key={t.id}><div className="task-top"><div><h4>{t.title}</h4><p className="muted" style={{fontSize:13,margin:0}}>{t.description||"No description"}</p></div>{canChangeStatus?<select className="select" style={{width:"150px",height:34}} value={t.status} onChange={e=>changeStatus(t,e.target.value as TaskStatus)}><option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option></select>:<span className={`status ${t.status.toLowerCase()}`}>{t.status.replace("_"," ")}</span>}</div><div className="task-meta"><span>Assigned: {t.assignee_name||"Unassigned"}</span><span>Created by {t.creator_name}</span>{t.due_date&&<span>Due {new Date(t.due_date).toLocaleDateString()}</span>} {canEditDetails&&<button className="button small" style={{marginLeft:"auto"}} onClick={()=>{setEditing(t);setModal(true)}}>Edit</button>} {(canEditDetails)&&<button className="button small danger" onClick={()=>remove(t)}>Delete</button>}</div></div>
  })}</div>:<div className="card empty"><div><Icon name="task" size={30}/><h3>No tasks match</h3><p>Create a task or adjust the filters.</p></div></div>}
  {modal&&<TaskModal rally={rally} task={editing} onClose={()=>setModal(false)} onSaved={async()=>{await load();setModal(false)}}/>}</>;
}

function TaskModal({rally,task,onClose,onSaved}:{rally:RallyDetails;task:Task|null;onClose:()=>void;onSaved:()=>Promise<void>}) {
  const [title,setTitle]=useState(task?.title||""); const [description,setDescription]=useState(task?.description||""); const [assignedTo,setAssignedTo]=useState(task?.assigned_to||""); const [dueDate,setDueDate]=useState(task?.due_date?task.due_date.slice(0,10):""); const [status,setStatus]=useState<TaskStatus>(task?.status||"TODO"); const [error,setError]=useState("");
  async function submit(e:FormEvent){e.preventDefault();try{if(task)await updateTask(task.id,{title,description:description||null,assignedTo:assignedTo||null,dueDate:dueDate||null,status});else await createTask(rally.id,{title,description:description||null,assignedTo:assignedTo||null,dueDate:dueDate||null});await onSaved()}catch(e){setError(e instanceof Error?e.message:"Could not save task")}}
  return <Modal title={task?"Edit task":"Create task"} onClose={onClose}><form onSubmit={submit}>{error&&<div className="alert error">{error}</div>}<div className="field"><label>Task title</label><input className="input" value={title} onChange={e=>setTitle(e.target.value)} required/></div><div className="field"><label>Description</label><textarea className="textarea" value={description} onChange={e=>setDescription(e.target.value)}/></div><div className="field"><label>Assignee</label><select className="select" value={assignedTo} onChange={e=>setAssignedTo(e.target.value)}><option value="">Unassigned</option>{rally.members.map(m=><option value={m.id} key={m.id}>{m.name}</option>)}</select></div><div className="field"><label>Due date</label><input className="input" type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)}/></div>{task&&<div className="field"><label>Status</label><select className="select" value={status} onChange={e=>setStatus(e.target.value as TaskStatus)}><option value="TODO">To do</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option></select></div>}<div className="modal-actions"><button type="button" className="button" onClick={onClose}>Cancel</button><button className="button primary">{task?"Save changes":"Create task"}</button></div></form></Modal>;
}

function ChatView({rally}:{rally:RallyDetails}) {
  const {user}=useAuth(); const [messages,setMessages]=useState<Message[]>([]); const [text,setText]=useState(""); const [loading,setLoading]=useState(true); const [error,setError]=useState(""); const [convert,setConvert]=useState<Message|null>(null); const messagesRef=useRef<HTMLDivElement>(null);
  async function load(){setLoading(true);try{const m=await getMessages(rally.id,{limit:50});setMessages([...m.data.messages].sort((a,b)=>new Date(a.created_at).getTime()-new Date(b.created_at).getTime()))}catch(e){setError(e instanceof Error?e.message:"Could not load chat")}finally{setLoading(false)}}
  useEffect(()=>{load()},[rally.id]);
  useEffect(()=>{
    if(!loading&&messages.length) messagesRef.current?.scrollTo({top:messagesRef.current.scrollHeight,behavior:"smooth"});
  },[messages,loading]);
  useEffect(()=>{
    const onMessage=(message:Message)=>{
      if(message.rally_id!==rally.id)return;
      setMessages(m=>{
        const next=m.some(x=>x.id===message.id)?m.map(x=>x.id===message.id?{...x,...message}:x):[...m,{...message,sender_name:message.sender_name||(message.sender_id===user?.id?user?.name:"Member")}];
        return [...next].sort((a,b)=>new Date(a.created_at).getTime()-new Date(b.created_at).getTime());
      });
    };
    socket.on("new-message",onMessage);
    return()=>{socket.off("new-message",onMessage)};
  },[rally.id,user?.id,user?.name]);
  async function send(e:FormEvent){
    e.preventDefault();
    if(!text.trim())return;
    setError("");
    const content=text.trim();
    try{
      const response=await sendMessage(rally.id,{content});
      const sent=response.data.message;
      setMessages(m=>{
        const next=m.some(x=>x.id===sent.id)?m:[...m,{...sent,sender_name:sent.sender_name||user?.name||"You"}];
        return [...next].sort((a,b)=>new Date(a.created_at).getTime()-new Date(b.created_at).getTime());
      });
      setText("");
      await load();
    }catch(e){setError(e instanceof Error?e.message:"Could not send message")}
  }
  async function edit(message:Message){const content=prompt("Edit message",message.content);if(content?.trim())try{await editMessage(message.id,{content});setMessages(m=>m.map(x=>x.id===message.id?{...x,content}:x))}catch(e){setError(e instanceof Error?e.message:"Could not edit message")}}
  async function remove(message:Message){if(!confirm("Delete this message?"))return;try{await deleteMessage(message.id);setMessages(m=>m.filter(x=>x.id!==message.id))}catch(e){setError(e instanceof Error?e.message:"Could not delete message")}}
  return <>
    <div className="chat-layout">
      <section className="chat-main">
        <div className="chat-header"><strong>Rally chat</strong><span className="muted" style={{fontSize:12}}>{rally.members.length} members</span></div>
        <div className="messages" ref={messagesRef}>
          {loading?<div className="empty"><span className="loader"/></div>:messages.length?<div className="message-list">{messages.map(m=>
              <div className={`message ${m.sender_id===user?.id?"self":""}`} key={m.id}>
                <div className="message-avatar">{(m.sender_name||"U").slice(0,2).toUpperCase()}</div>
                <div className="message-body">
                  <div className="message-meta">{m.sender_name||"Member"} · {new Date(m.created_at).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}{m.updated_at!==m.created_at&&" · edited"}</div>
                  <div className="message-content">{m.content}</div>
                  <div className="message-actions">
                    {m.sender_id===user?.id&&<button className="button small" onClick={()=>edit(m)}>Edit</button>}
                    <button className="button small" onClick={()=>setConvert(m)}>Convert to task</button>
                    {(m.sender_id===user?.id||rally.members.find(x=>x.id===user?.id)?.role==="OWNER")&&<button className="button small danger" onClick={()=>remove(m)}>Delete</button>}
                  </div>
                </div>
              </div>
            )}</div>:<div className="empty"><div><Icon name="chat" size={30}/><h3>Start the conversation</h3><p>Send the first message to your team.</p></div></div>}
        </div>
        <form className="message-input" onSubmit={send}>
          <textarea className="textarea" value={text} onChange={e=>setText(e.target.value)} placeholder="Write a message..." maxLength={5000}/>
          <button className="button primary" disabled={!text.trim()}>Send</button>
        </form>
      </section>
    </div>
    {error&&<div className="alert error" style={{marginTop:12}}>{error}</div>}
    {convert&&<ConvertTaskModal rally={rally} message={convert} onClose={()=>setConvert(null)} />}
  </>;
}

function ConvertTaskModal({rally,message,onClose}:{rally:RallyDetails;message:Message;onClose:()=>void}) {
  const [title,setTitle]=useState(message.content.slice(0,200)); const [description,setDescription]=useState(""); const [assignedTo,setAssignedTo]=useState(""); const [dueDate,setDueDate]=useState(""); const [error,setError]=useState("");
  async function submit(e:FormEvent){e.preventDefault();try{await createTaskFromMessage(message.id,{title,description:description||null,assignedTo:assignedTo||null,dueDate:dueDate||null});onClose()}catch(e){setError(e instanceof Error?e.message:"Could not convert message")}}
  return <Modal title="Convert message to task" onClose={onClose}><form onSubmit={submit}>{error&&<div className="alert error">{error}</div>}<div className="field"><label>Task title</label><input className="input" value={title} onChange={e=>setTitle(e.target.value)} required/></div><div className="field"><label>Description</label><textarea className="textarea" value={description} onChange={e=>setDescription(e.target.value)}/></div><div className="field"><label>Assignee</label><select className="select" value={assignedTo} onChange={e=>setAssignedTo(e.target.value)}><option value="">Unassigned</option>{rally.members.map(m=><option value={m.id} key={m.id}>{m.name}</option>)}</select></div><div className="field"><label>Due date</label><input className="input" type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)}/></div><div className="modal-actions"><button type="button" className="button" onClick={onClose}>Cancel</button><button className="button primary">Create task</button></div></form></Modal>;
}

function PollsView({rally}:{rally:RallyDetails}) {
  const {user}=useAuth(); const [polls,setPolls]=useState<DecisionWithVotes[]>([]); const [loading,setLoading]=useState(true); const [create,setCreate]=useState(false); const [error,setError]=useState(""); const [expandedClosedPoll,setExpandedClosedPoll]=useState<string|null>(null);
  async function load(){setLoading(true);try{const r=await getDecisions(rally.id);setPolls(r.data)}catch(e){setError(e instanceof Error?e.message:"Could not load polls")}finally{setLoading(false)}}
  useEffect(()=>{load();const onDecision=(d:Decision)=>{if(d.rally_id===rally.id)load()};socket.on("new-decision",onDecision);return()=>{socket.off("new-decision",onDecision)}},[rally.id]);
  async function castChoice(id:string,voteChoice:VoteType){try{await castVote(id,{vote:voteChoice});await load()}catch(e){setError(e instanceof Error?e.message:"Could not record vote")}}
  async function close(id:string){try{await closeDecision(id);await load()}catch(e){setError(e instanceof Error?e.message:"Could not close poll")}}
  return <>
    <section className="card poll-create-section">
      <div><h2 style={{fontSize:20,margin:"0 0 6px"}}>Create a poll</h2><p className="muted" style={{margin:0}}>Capture your team’s opinion with a yes, no, or abstain vote.</p></div>
      <button className="button primary" onClick={()=>setCreate(true)}><Icon name="plus"/>Create poll</button>
    </section>
    <div className="page-header" style={{marginTop:28,marginBottom:14}}><div><h2 style={{fontSize:20,margin:0}}>Recent polls</h2><p>Polls created in this Rally.</p></div></div>
    {error&&<div className="alert error">{error}</div>}
    {loading?<div className="empty"><span className="loader"/></div>:polls.length?<div className="poll-list-scroll"><div className="grid-cards poll-grid" style={{gridTemplateColumns:"repeat(2,minmax(0,1fr))"}}>{polls.map(p=>{
      const rows: [string, number, VoteType][] = [["YES",p.yes_votes,"YES"],["NO",p.no_votes,"NO"],["ABSTAIN",p.abstain_votes,"ABSTAIN"]];
      const isCreator=p.created_by===user?.id;
      const canExpandClosed=p.status==="CLOSED"&&isCreator;
      const compactClosed=p.status==="CLOSED"&&(!isCreator||expandedClosedPoll!==p.id);
      const toggleClosedPoll=()=>{if(canExpandClosed)setExpandedClosedPoll(expandedClosedPoll===p.id?null:p.id)};
      return <div className={`card ${compactClosed?"closed-poll-compact":""} ${canExpandClosed?"closed-poll-expandable":""}`} style={{padding:16}} key={p.id} onClick={toggleClosedPoll} onKeyDown={canExpandClosed?e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();toggleClosedPoll()}}:undefined} role={canExpandClosed?"button":undefined} tabIndex={canExpandClosed?0:undefined} aria-expanded={canExpandClosed?!compactClosed:undefined}>
        <div style={{display:"flex",justifyContent:"space-between"}}><span className={`status ${p.status==="OPEN"?"in_progress":"completed"}`}>{p.status}</span><span className="muted" style={{fontSize:12}}>{p.total_votes} votes</span></div>
        <h3 style={{margin:"12px 0 5px"}}>{p.title}</h3>{p.description&&<p className="muted" style={{fontSize:13}}>{p.description}</p>}
        {!compactClosed&&rows.map(([label,count,voteChoice])=> <div key={label}>
          <div className="vote-row"><span>{label}</span><strong>{count}</strong></div>
          <div className="vote-track"><i style={{width:`${p.total_votes?count/p.total_votes*100:0}%`}}/></div>
          {p.status==="OPEN"&&<button className={`button small ${p.my_vote===voteChoice?"primary":""}`} style={{marginTop:8}} onClick={()=>castChoice(p.id,voteChoice)}>{p.my_vote===voteChoice?"Your vote":"Vote "+label.toLowerCase()}</button>}
        </div>)}
        {p.status==="OPEN"&&p.created_by===user?.id&&<button className="button small" style={{marginTop:12}} onClick={()=>close(p.id)}>Close poll</button>}
      </div>
    })}</div></div>:<div className="card empty"><div><Icon name="poll" size={30}/><h3>No polls yet</h3><p>Create a poll to gather your team’s input.</p></div></div>}
    {create&&<CreatePollModal rallyId={rally.id} onClose={()=>setCreate(false)} onCreated={load}/>}
  </>;
}

function CreatePollModal({rallyId,onClose,onCreated}:{rallyId:string;onClose:()=>void;onCreated:()=>Promise<void>}) {
  const [title,setTitle]=useState(""); const [description,setDescription]=useState(""); const [error,setError]=useState("");
  async function submit(e:FormEvent){e.preventDefault();try{await createDecision(rallyId,{title,description:description||null});await onCreated();onClose()}catch(e){setError(e instanceof Error?e.message:"Could not create poll")}}
  return <Modal title="Create poll" onClose={onClose}><form onSubmit={submit}>{error&&<div className="alert error">{error}</div>}<div className="field"><label>Question</label><input className="input" value={title} onChange={e=>setTitle(e.target.value)} maxLength={200} required/></div><div className="field"><label>Context</label><textarea className="textarea" value={description} onChange={e=>setDescription(e.target.value)} placeholder="Optional context for your team"/></div><div className="alert" style={{background:"var(--panel-2)"}}>Members can vote YES, NO, or ABSTAIN.</div><div className="modal-actions"><button type="button" className="button" onClick={onClose}>Cancel</button><button className="button primary">Create poll</button></div></form></Modal>;
}

type AIConversationMessage = { role:"user"|"assistant"; text:string };
const AI_GREETING: AIConversationMessage = {role:"assistant",text:"Ask me about Rally progress, tasks, decisions, or team conversations."};

function AIFormattedText({text}:{text:string}) {
  const blocks:{type:"heading"|"paragraph"|"list";text:string|string[]}[]=[];
  let list:string[]=[];
  const flushList=()=>{if(list.length){blocks.push({type:"list",text:list});list=[]}};
  for(const rawLine of text.split(/\r?\n/)){
    const line=rawLine.trim();
    if(!line){flushList();continue}
    if(/^[-*_]{3,}$/.test(line)){flushList();continue}
    const heading=line.match(/^#{1,6}\s+(.+)$/)||line.match(/^\d+[.)]\s+(.{1,100}:)$/)||line.match(/^([A-Z][^.!?]{2,80}):$/);
    const bullet=line.match(/^(?:[-*•]|\d+[.)])\s+(.+)$/);
    if(heading){flushList();blocks.push({type:"heading",text:heading[1].replace(/:$/,"")})}
    else if(bullet)list.push(bullet[1]);
    else {flushList();blocks.push({type:"paragraph",text:line})}
  }
  flushList();
  return <div className="ai-formatted">{blocks.map((block,index)=>
    block.type==="heading"
      ? <h4 key={index}><AIInlineText text={block.text as string}/></h4>
      : block.type==="list"
        ? <ul key={index}>{(block.text as string[]).map((item,itemIndex)=><li key={itemIndex}><AIInlineText text={item}/></li>)}</ul>
        : <p key={index}><AIInlineText text={block.text as string}/></p>
  )}</div>;
}

function AIInlineText({text}:{text:string}) {
  const parts=text.split(/(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*]+\*|_[^_]+_)/g);
  return <>{parts.map((part,index)=>{
    if((part.startsWith("**")&&part.endsWith("**"))||(part.startsWith("__")&&part.endsWith("__"))){
      return <strong key={index}>{part.slice(2,-2)}</strong>;
    }
    if(part.startsWith("`")&&part.endsWith("`"))return <code key={index}>{part.slice(1,-1)}</code>;
    if((part.startsWith("*")&&part.endsWith("*"))||(part.startsWith("_")&&part.endsWith("_"))){
      return <em key={index}>{part.slice(1,-1)}</em>;
    }
    return part;
  })}</>;
}

function AIView({rally}:{rally:RallyDetails}) {
  const [prompt,setPrompt]=useState("");
  const [busy,setBusy]=useState(false);
  const [pendingAction,setPendingAction]=useState<{id:string;payload?:Record<string,unknown>}|null>(null);
  const [messages,setMessages]=useState<AIConversationMessage[]>([AI_GREETING]);
  const [historyLoading,setHistoryLoading]=useState(true);
  const [error,setError]=useState("");
  const messagesRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    let active=true;
    setHistoryLoading(true);
    getAIConversationHistory(rally.id)
      .then(result=>{
        if(!active)return;
        const history=result.data.messages.map(message=>({role:message.role,text:message.content}));
        setMessages(history.length?history:[AI_GREETING]);
      })
      .catch(e=>{if(active)setError(e instanceof Error?e.message:"Could not load AI conversation history")})
      .finally(()=>{if(active)setHistoryLoading(false)});
    return()=>{active=false};
  },[rally.id]);
  useEffect(()=>{messagesRef.current?.scrollTo({top:messagesRef.current.scrollHeight,behavior:"smooth"})},[messages,busy,pendingAction]);
  function responseText(value:unknown):string {
    if(typeof value==="string")return value;
    if(value&&typeof value==="object"){
      const object=value as Record<string,unknown>;
      for(const field of ["text","insights","analysis","message"]){
        if(typeof object[field]==="string")return object[field] as string;
      }
      const readable=Object.entries(object)
        .filter(([,entry])=>typeof entry==="string"||typeof entry==="number")
        .map(([label,entry])=>`${label.replace(/_/g," ")}: ${String(entry)}`);
      if(readable.length)return readable.join("\n");
    }
    return "Rally AI returned an empty response.";
  }
  async function send(e:FormEvent){
    e.preventDefault();
    if(!prompt.trim())return;
    const text=prompt.trim();
    setPrompt("");
    setMessages(m=>[...m,{role:"user",text}]);
    setBusy(true);
    setError("");
    try{
      const r=await chatWithAi({prompt:text,rallyId:rally.id});
      const response=r.data.response as Record<string,unknown>|null;
      const answer=typeof response?.text==="string"?response.text:responseText(response);
      setMessages(m=>[...m,{role:"assistant",text:answer}]);
      const results=(response?.executionResults as unknown[])||[];
      for(const result of results){
        const pending=(result as Record<string,unknown>)?.pendingAction as Record<string,unknown>|undefined;
        if(pending?.id){
          setPendingAction({id:String(pending.id),payload:pending.payload as Record<string,unknown>|undefined});
          setMessages(m=>[...m,{role:"assistant",text:`Suggested task: ${responseText(pending.payload||pending)}`}]);
        }
      }
    }catch(e){setError(e instanceof Error?e.message:"Could not contact Rally AI")}
    finally{setBusy(false)}
  }
  async function insights(){setBusy(true);setError("");try{const r=await getRallyInsights(rally.id);setMessages(m=>[...m,{role:"assistant",text:responseText(r.data)}])}catch(e){setError(e instanceof Error?e.message:"Could not load insights")}finally{setBusy(false)}}
  async function analysis(){setBusy(true);setError("");try{const r=await analyzeConversation(rally.id,{});setMessages(m=>[...m,{role:"assistant",text:responseText(r.data)}])}catch(e){setError(e instanceof Error?e.message:"Could not analyze conversation")}finally{setBusy(false)}}
  async function resolve(decision:"CONFIRM"|"REJECT"){if(!pendingAction)return;setBusy(true);setError("");try{const r=await resolveAIAction(rally.id,pendingAction.id,{decision});setMessages(m=>[...m,{role:"assistant",text:responseText(r.data)}]);setPendingAction(null)}catch(e){setError(e instanceof Error?e.message:"Could not resolve AI action")}finally{setBusy(false)}}
  return <div className="ai-layout">
    <aside className="ai-tools"><div className="ai-tools-title">Rally AI</div><button className="ai-tool" onClick={insights}>Rally insights</button><button className="ai-tool" onClick={analysis}>Analyze conversation</button></aside>
    <section className="ai-chat">
      <header className="ai-chat-header"><div><strong>Rally assistant</strong><span>Context-aware help for this workspace</span></div></header>
      <div className="ai-messages" ref={messagesRef}>
        {historyLoading?<div className="empty"><span className="loader"/></div>:messages.map((m,i)=><article className={`ai-message ${m.role}`} key={i}><div className="ai-message-label">{m.role==="user"?"You":"Rally AI"}</div><AIFormattedText text={m.text}/></article>)}
        {pendingAction&&<div className="ai-action-card"><strong>Suggested task</strong>{pendingAction.payload&&<p>{String(pendingAction.payload.title||"Create task")}</p>}<div style={{display:"flex",gap:8}}><button className="button small" onClick={()=>resolve("REJECT")}>Reject</button><button className="button small primary" onClick={()=>resolve("CONFIRM")}>Confirm</button></div></div>}
        {busy&&<div className="ai-message assistant"><span className="loader"/></div>}
      </div>
      {error&&<div className="alert error" style={{margin:"0 12px"}}>{error}</div>}
      <form className="ai-input" onSubmit={send}><input className="input" value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Ask Rally AI about this workspace..." disabled={busy||historyLoading}/><button className="button primary" disabled={busy||historyLoading||!prompt.trim()}>Send</button></form>
    </section>
  </div>;
}

export default function App() {
  return <BrowserRouter><Routes>
    <Route path="/login" element={<AuthPage mode="login"/>}/>
    <Route path="/signup" element={<AuthPage mode="signup"/>}/>
    <Route path="/welcome" element={<Protected><WelcomePage/></Protected>}/>
    <Route path="/*" element={<Protected><AppLayout/></Protected>}/>
  </Routes></BrowserRouter>;
}
