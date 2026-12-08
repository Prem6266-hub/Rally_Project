import { useEffect, useRef, useState } from "react";
import { getReceivedInvitations, respondToInvitation } from "../invitationService";
import type { ReceivedInvitation } from "../invitationTypes";
import { socket } from "../../../services/socket";
import Icon from "../../../components/common/Icon";
import DismissibleError from "../../../components/common/DismissibleError";

export default function InvitationsPage() {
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
  return <div className="page"><div className="page-header"><div><h1>Invitations</h1><p>Review Rally invitations sent to you.</p></div></div>{error&&<DismissibleError key={error} message={error}/>} {message&&<div className="alert success">{message}</div>}<div className="card">{loading?<div className="empty"><span className="loader"/></div>:received.length?received.map(i=><div className="member" key={i.id}><div className="message-avatar">{i.rally_title.slice(0,2).toUpperCase()}</div><div className="member-info"><strong>{i.rally_title}</strong><span>{i.rally_description||"Rally invitation"} · From {i.invited_by_name}</span></div><button className="button small" onClick={()=>respond(i.id,"REJECT")}>Decline</button><button className="button small primary" onClick={()=>respond(i.id,"ACCEPT")}>Accept</button></div>):<div className="empty"><div><Icon name="invite" size={30}/><h3>No pending invitations</h3><p>Invitations sent to your account will appear here.</p></div></div>}</div></div>;
}
