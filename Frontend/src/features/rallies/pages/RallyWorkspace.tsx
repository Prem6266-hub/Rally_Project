import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../../../context/authContext";
import { getRallyById, updateRally, deleteRally, leaveRally, removeRallyMember } from "../rallyServices";
import type { RallyDetails } from "../rallyTypes";
import { getTasks } from "../../tasks/taskService";
import type { Task } from "../../tasks/taskTypes";
import { getDecisions } from "../../decisions/decisionService";
import type { DecisionWithVotes } from "../../decisions/decisionTypes";
import { sendInvitation, getSentInvitations } from "../../invitations/invitationService";
import type { SentInvitation } from "../../invitations/invitationTypes";
import { joinRallyRoom, leaveRallyRoom, socket } from "../../../services/socket";
import Icon from "../../../components/common/Icon";
import Modal from "../../../components/common/Modal";
import DismissibleError from "../../../components/common/DismissibleError";
import TasksView from "../../tasks/components/TasksView";
import ChatView from "../../messages/components/ChatView";
import PollsView from "../../decisions/components/PollsView";
import AIView from "../../ai/components/AIView";

export default function RallyWorkspace() {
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
    const join = () => {
      joinRallyRoom(rallyId).catch(e=>{
        if(active)setError(e instanceof Error?e.message:"Could not join Rally realtime updates");
      });
    };
    socket.on("connect",join);
    if (socket.connected) join();
    return()=>{
      active=false;
      socket.off("connect", join);
      if (socket.connected) leaveRallyRoom(rallyId).catch(()=>{});
    };
  },[rallyId]);

  useEffect(()=>{const p=location.pathname;setTab(p.includes("/tasks")?"tasks":p.includes("/chat")?"chat":p.includes("/polls")?"polls":p.includes("/ai")?"ai":"overview")},[location.pathname]);
  function changeTab(next:string){setTab(next);navigate(next==="overview"?`/rallies/${rallyId}`:`/rallies/${rallyId}/${next}`)}
  async function leave(){setLeaving(true);setLeaveError("");try{await leaveRally(rallyId);navigate("/");}catch(e){setLeaveError(e instanceof Error?e.message:"Could not leave Rally")}finally{setLeaving(false)}}
  async function removeMember(id:string){try{await removeRallyMember(rallyId,id);const r=await getRallyById(rallyId);setRally(r.data)}catch(e){setError(e instanceof Error?e.message:"Could not remove member")}}
  if(loading)return <div className="empty"><span className="loader"/></div>;
  if(!rally)return <div className="page"><DismissibleError key={error||"Rally not found"} message={error||"Rally not found"}/></div>;
  const isOwner=rally.members.find(m=>m.id===user?.id)?.role==="OWNER";
  return <div>
    <div className="workspace-header"><div className="workspace-title"><div><h1>{rally.title}</h1><p className="muted">{rally.description||"Team workspace"}</p></div><div style={{display:"flex",gap:8}}>{isOwner&&<><button className="button small" onClick={()=>setInviteOpen(true)}>Invite</button><button className="button small" onClick={()=>setSettingsOpen(true)}>Settings</button></>}<button className="button small danger" onClick={()=>{setLeaveError("");setLeaveOpen(true)}}>Leave</button></div></div>
      <div className="tabs">{["overview","tasks","chat","polls","ai"].map(t=><button key={t} className={`tab ${tab===t?"active":""}`} onClick={()=>changeTab(t)}>{t==="ai"?"AI assistant":t[0].toUpperCase()+t.slice(1)}</button>)}</div>
    </div>
    {error&&<div style={{padding:"12px 32px 0"}}><DismissibleError key={error} message={error}/></div>}
    <div className="workspace-content">
      {tab==="overview"&&<Overview rally={rally} isOwner={isOwner} removeMember={removeMember}/>}
      {tab==="tasks"&&<TasksView rally={rally}/>}
      {tab==="chat"&&<ChatView rally={rally}/>}
      {tab==="polls"&&<PollsView rally={rally}/>}
      {tab==="ai"&&<AIView key={`${rally.id}:${user?.id}`} rally={rally}/>}
    </div>
    {settingsOpen&&<RallySettings rally={rally} onClose={()=>setSettingsOpen(false)} onSaved={async()=>{const r=await getRallyById(rallyId);setRally(r.data)}}/>}
    {inviteOpen&&<InviteModal rallyId={rallyId} onClose={()=>setInviteOpen(false)} />}
    {leaveOpen&&<Modal title="Leave this Rally?" onClose={()=>{if(!leaving)setLeaveOpen(false)}}><p>Are you sure you want to leave <strong>{rally.title}</strong>? You’ll lose access to its tasks, chat, and polls.</p>{leaveError&&<DismissibleError key={leaveError} message={leaveError}/>}<div className="modal-actions"><button className="button" disabled={leaving} onClick={()=>setLeaveOpen(false)}>Cancel</button><button className="button danger" disabled={leaving} onClick={leave}>{leaving?<span className="loader"/>:"Leave Rally"}</button></div></Modal>}
  </div>;
}


export function Overview({rally,isOwner,removeMember}:{rally:RallyDetails;isOwner:boolean;removeMember:(id:string)=>void}) {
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


export function RallySettings({rally,onClose,onSaved}:{rally:RallyDetails;onClose:()=>void;onSaved:()=>Promise<void>}) {
  const [title,setTitle]=useState(rally.title); const [description,setDescription]=useState(rally.description||""); const [error,setError]=useState(""); const [busy,setBusy]=useState(false);
  async function save(e:FormEvent){e.preventDefault();setBusy(true);try{await updateRally(rally.id,{title,description:description||null});await onSaved();onClose()}catch(e){setError(e instanceof Error?e.message:"Could not save")}finally{setBusy(false)}}
  async function remove(){if(!confirm("Delete this Rally permanently?"))return;try{await deleteRally(rally.id);window.location.href="/"}catch(e){setError(e instanceof Error?e.message:"Could not delete")}}
  return <Modal title="Rally settings" onClose={onClose}><form onSubmit={save}>{error&&<DismissibleError key={error} message={error}/>}<div className="field"><label>Name</label><input className="input" value={title} onChange={e=>setTitle(e.target.value)} required/></div><div className="field"><label>Description</label><textarea className="textarea" value={description} onChange={e=>setDescription(e.target.value)}/></div><div className="modal-actions"><button type="button" className="button danger" onClick={remove}>Delete Rally</button><button className="button primary" disabled={busy}>Save changes</button></div></form></Modal>;
}


export function InviteModal({rallyId,onClose}:{rallyId:string;onClose:()=>void}) {
  const [email,setEmail]=useState(""); const [error,setError]=useState(""); const [sent,setSent]=useState<SentInvitation[]>([]);
  useEffect(()=>{getSentInvitations(rallyId).then(r=>setSent(r.data.invitations)).catch(()=>{})},[rallyId]);
  async function submit(e:FormEvent){e.preventDefault();try{await sendInvitation(rallyId,{email});setEmail("");setSent((await getSentInvitations(rallyId)).data.invitations)}catch(e){setError(e instanceof Error?e.message:"Could not send invitation")}}
  return <Modal title="Invite to Rally" onClose={onClose}>
    <form onSubmit={submit}>
      {error&&<DismissibleError key={error} message={error}/>}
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
