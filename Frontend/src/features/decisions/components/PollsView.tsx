import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../../../context/authContext";
import { getDecisions, createDecision, castVote, closeDecision } from "../decisionService";
import type { Decision, DecisionWithVotes, VoteType } from "../decisionTypes";
import type { RallyDetails } from "../../rallies/rallyTypes";
import { socket } from "../../../services/socket";
import Icon from "../../../components/common/Icon";
import Modal from "../../../components/common/Modal";
import DismissibleError from "../../../components/common/DismissibleError";

export default function PollsView({rally}:{rally:RallyDetails}) {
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
    {error&&<DismissibleError key={error} message={error}/>}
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


export function CreatePollModal({rallyId,onClose,onCreated}:{rallyId:string;onClose:()=>void;onCreated:()=>Promise<void>}) {
  const [title,setTitle]=useState(""); const [description,setDescription]=useState(""); const [error,setError]=useState("");
  async function submit(e:FormEvent){e.preventDefault();try{await createDecision(rallyId,{title,description:description||null});await onCreated();onClose()}catch(e){setError(e instanceof Error?e.message:"Could not create poll")}}
  return <Modal title="Create poll" onClose={onClose}><form onSubmit={submit}>{error&&<DismissibleError key={error} message={error}/>}<div className="field"><label>Question</label><input className="input" value={title} onChange={e=>setTitle(e.target.value)} maxLength={200} required/></div><div className="field"><label>Context</label><textarea className="textarea" value={description} onChange={e=>setDescription(e.target.value)} placeholder="Optional context for your team"/></div><div className="alert" style={{background:"var(--panel-2)"}}>Members can vote YES, NO, or ABSTAIN.</div><div className="modal-actions"><button type="button" className="button" onClick={onClose}>Cancel</button><button className="button primary">Create poll</button></div></form></Modal>;
}
