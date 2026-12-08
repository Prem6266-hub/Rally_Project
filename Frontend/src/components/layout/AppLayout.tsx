import { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/authContext";
import type { Task } from "../../features/tasks/taskTypes";
import type { Decision } from "../../features/decisions/decisionTypes";
import { connectSocket, disconnectSocket, socket } from "../../services/socket";
import Icon from "../common/Icon";
import Footer from "./footer";
import Dashboard from "../../features/rallies/pages/Dashboard";
import InvitationsPage from "../../features/invitations/pages/InvitationsPage";
import RallyWorkspace from "../../features/rallies/pages/RallyWorkspace";

type NotificationItem = { id: string; title: string; description: string; time: string; unread: boolean; type: "invite" | "task" | "member" | "poll" };

export default function AppLayout() {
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
  useEffect(()=>{ connectSocket(); },[]);
  useEffect(()=>{
    const onInvite=()=>setNotifications(n=>[{id:crypto.randomUUID(),title:"Rally invitation",description:"You have a new invitation",time:"Now",unread:true,type:"invite"},...n]);
    const onTask=(task:Task)=>{
      if (task.created_by !== user?.id) setNotifications(n=>[{id:crypto.randomUUID(),title:"New task",description:task.title,time:"Now",unread:true,type:"task"},...n]);
    };
    const onAssigned=(task:Task)=>{
      if (task.assigned_to && task.assigned_to === user?.id && task.created_by !== user?.id) setNotifications(n=>[{id:crypto.randomUUID(),title:"Task assigned",description:task.title,time:"Now",unread:true,type:"task"},...n]);
    };
    const onMember=(data:{rallyId:string;userId:string})=>{
      if (data.userId !== user?.id) setNotifications(n=>[{id:crypto.randomUUID(),title:"Member joined",description:"A new member joined a Rally",time:"Now",unread:true,type:"member"},...n]);
    };
    const onDecision=(decision:Decision)=>{
      if (decision.created_by !== user?.id) setNotifications(n=>[{id:crypto.randomUUID(),title:"New poll",description:decision.title,time:"Now",unread:true,type:"poll"},...n]);
    };
    socket.on("invitation-received",onInvite); socket.on("new-task",onTask); socket.on("task-assigned",onAssigned); socket.on("member-joined",onMember); socket.on("new-decision",onDecision);
    return()=>{socket.off("invitation-received",onInvite);socket.off("new-task",onTask);socket.off("task-assigned",onAssigned);socket.off("member-joined",onMember);socket.off("new-decision",onDecision)};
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
