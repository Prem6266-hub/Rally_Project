import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { getRallies, createRally } from "../rallyServices";
import type { RallyListItem } from "../rallyTypes";
import { getTasks } from "../../tasks/taskService";
import { getReceivedInvitations } from "../../invitations/invitationService";
import type { ReceivedInvitation } from "../../invitations/invitationTypes";
import { socket } from "../../../services/socket";
import Icon from "../../../components/common/Icon";
import Modal from "../../../components/common/Modal";
import DismissibleError from "../../../components/common/DismissibleError";

export default function Dashboard() {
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
    {error&&<DismissibleError key={error} message={error}/>}
    {loading?<div className="empty"><span className="loader"/></div>:<>
      <div className="stats-grid"><div className="stat"><strong>{rallies.length}</strong><span>Active Rallies</span></div><div className="stat"><strong>{stats.members}</strong><span>Team memberships</span></div><div className="stat"><strong>{stats.invites}</strong><span>Pending invitations</span></div></div>
      <div className="page-header" style={{marginBottom:12}}><div><h2 style={{fontSize:18,margin:0}}>My Rallies</h2></div></div>
      {rallies.length?<div className="grid-cards">{rallies.map(r=>{const progress=rallyProgress[r.id]||{completed:0,total:0};const percentage=progress.total?Math.round(progress.completed/progress.total*100):0;return <Link to={`/rallies/${r.id}`} className="card rally-card" key={r.id}><div className="card-kicker">{r.user_role}</div><h3>{r.title}</h3><div className="card-description muted">{r.description||"A shared workspace for the team."}</div><div className="rally-card-progress"><div className="rally-card-progress-label"><span>Team progress</span><strong>{percentage}%</strong></div><div className="rally-card-progress-track" role="progressbar" aria-label={`${r.title} task completion`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percentage}><i style={{width:`${percentage}%`}}/></div><span className="rally-card-progress-count">{progress.completed} of {progress.total} tasks completed</span></div><div className="card-footer"><span>{r.member_count} members</span><span>Open →</span></div></Link>})}</div>:<div className="card empty"><div><Icon name="rally" size={30}/><h3>No Rallies yet</h3><p>Create a Rally to start collaborating.</p><button className="button primary" onClick={()=>setCreateOpen(true)}>Create your first Rally</button></div></div>}
      {received.length>0&&<div style={{marginTop:24}}><div className="page-header" style={{marginBottom:12}}><h2 style={{fontSize:18,margin:0}}>Pending invitations</h2></div><div className="card">{received.slice(0,3).map(i=><div className="member" key={i.id}><div className="message-avatar">{i.rally_title.slice(0,2).toUpperCase()}</div><div className="member-info"><strong>{i.rally_title}</strong><span>Invited by {i.invited_by_name}</span></div><Link className="button small" to="/invitations">Review</Link></div>)}</div></div>}
    </>}
    {createOpen&&<Modal title="Create a new Rally" onClose={()=>setCreateOpen(false)}><form onSubmit={submit}><div className="field"><label>Rally name</label><input className="input" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Product launch" required/></div><div className="field"><label>Description</label><textarea className="textarea" value={description} onChange={e=>setDescription(e.target.value)} placeholder="What will this team accomplish?" /></div><div className="modal-actions"><button type="button" className="button" onClick={()=>setCreateOpen(false)}>Cancel</button><button className="button primary">Create Rally</button></div></form></Modal>}
  </div>;
}
