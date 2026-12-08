import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAuth } from "../../../context/authContext";
import { getMessages, sendMessage, editMessage, deleteMessage, createTaskFromMessage } from "../messageService";
import type { Message } from "../messageTypes";
import type { RallyDetails } from "../../rallies/rallyTypes";
import { socket } from "../../../services/socket";
import Icon from "../../../components/common/Icon";
import Modal from "../../../components/common/Modal";
import DismissibleError from "../../../components/common/DismissibleError";

export default function ChatView({rally}:{rally:RallyDetails}) {
  const {user}=useAuth(); const [messages,setMessages]=useState<Message[]>([]); const [text,setText]=useState(""); const [loading,setLoading]=useState(true); const [error,setError]=useState(""); const [convert,setConvert]=useState<Message|null>(null); const [editingMessage,setEditingMessage]=useState<Message|null>(null); const [deletingMessage,setDeletingMessage]=useState<Message|null>(null); const [editContent,setEditContent]=useState(""); const [actionError,setActionError]=useState(""); const [actionBusy,setActionBusy]=useState(false); const messagesRef=useRef<HTMLDivElement>(null);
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
    const onMessageUpdated=(message:Message)=>{
      if(message.rally_id!==rally.id)return;
      setMessages(current=>current.map(existing=>
        existing.id===message.id?{...existing,...message}:existing
      ));
    };
    const onMessageDeleted=(data:{messageId:string;rallyId:string})=>{
      if(data.rallyId!==rally.id)return;
      setMessages(current=>current.filter(message=>message.id!==data.messageId));
    };
    socket.on("new-message",onMessage);
    socket.on("message-updated",onMessageUpdated);
    socket.on("message-deleted",onMessageDeleted);
    return()=>{
      socket.off("new-message",onMessage);
      socket.off("message-updated",onMessageUpdated);
      socket.off("message-deleted",onMessageDeleted);
    };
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
  function startEditing(message:Message){setEditContent(message.content);setActionError("");setEditingMessage(message)}
  async function saveEdit(e:FormEvent){
    e.preventDefault();
    if(!editingMessage||!editContent.trim())return;
    setActionBusy(true);setActionError("");
    const content=editContent.trim();
    try{
      await editMessage(editingMessage.id,{content});
      setMessages(m=>m.map(x=>x.id===editingMessage.id?{...x,content}:x));
      setEditingMessage(null);
    }catch(e){setActionError(e instanceof Error?e.message:"Could not edit message")}
    finally{setActionBusy(false)}
  }
  async function removeMessage(){
    if(!deletingMessage)return;
    setActionBusy(true);setActionError("");
    try{
      await deleteMessage(deletingMessage.id);
      setMessages(m=>m.filter(x=>x.id!==deletingMessage.id));
      setDeletingMessage(null);
    }catch(e){setActionError(e instanceof Error?e.message:"Could not delete message")}
    finally{setActionBusy(false)}
  }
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
                    {m.sender_id===user?.id&&<button className="button small" onClick={()=>startEditing(m)}>Edit</button>}
                    <button className="button small" onClick={()=>setConvert(m)}>Convert to task</button>
                    {(m.sender_id===user?.id||rally.members.find(x=>x.id===user?.id)?.role==="OWNER")&&<button className="button small danger" onClick={()=>{setActionError("");setDeletingMessage(m)}}>Delete</button>}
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
    {error&&<DismissibleError key={error} message={error} style={{marginTop:12}}/>}
    {editingMessage&&<Modal title="Edit message" onClose={()=>{if(!actionBusy)setEditingMessage(null)}}><form onSubmit={saveEdit}>{actionError&&<DismissibleError key={actionError} message={actionError}/>}<div className="field"><label htmlFor="edit-message-content">Message</label><textarea id="edit-message-content" className="textarea" value={editContent} onChange={e=>setEditContent(e.target.value)} maxLength={5000} required autoFocus/></div><div className="modal-actions"><button type="button" className="button" disabled={actionBusy} onClick={()=>setEditingMessage(null)}>Cancel</button><button className="button primary" disabled={actionBusy||!editContent.trim()}>{actionBusy?<span className="loader"/>:"Save changes"}</button></div></form></Modal>}
    {deletingMessage&&<Modal title="Delete message?" onClose={()=>{if(!actionBusy)setDeletingMessage(null)}}><p>This message will be permanently deleted. Are you sure?</p>{actionError&&<DismissibleError key={actionError} message={actionError}/>}<div className="modal-actions"><button className="button" disabled={actionBusy} onClick={()=>setDeletingMessage(null)}>Cancel</button><button className="button danger" disabled={actionBusy} onClick={removeMessage}>{actionBusy?<span className="loader"/>:"Delete message"}</button></div></Modal>}
    {convert&&<ConvertTaskModal rally={rally} message={convert} onClose={()=>setConvert(null)} />}
  </>;
}


export function ConvertTaskModal({rally,message,onClose}:{rally:RallyDetails;message:Message;onClose:()=>void}) {
  const [title,setTitle]=useState(message.content.slice(0,200)); const [description,setDescription]=useState(""); const [assignedTo,setAssignedTo]=useState(""); const [dueDate,setDueDate]=useState(""); const [error,setError]=useState("");
  async function submit(e:FormEvent){e.preventDefault();try{await createTaskFromMessage(message.id,{title,description:description||null,assignedTo:assignedTo||null,dueDate:dueDate||null});onClose()}catch(e){setError(e instanceof Error?e.message:"Could not convert message")}}
  return <Modal title="Convert message to task" onClose={onClose}><form onSubmit={submit}>{error&&<DismissibleError key={error} message={error}/>}<div className="field"><label>Task title</label><input className="input" value={title} onChange={e=>setTitle(e.target.value)} required/></div><div className="field"><label>Description</label><textarea className="textarea" value={description} onChange={e=>setDescription(e.target.value)}/></div><div className="field"><label>Assignee</label><select className="select" value={assignedTo} onChange={e=>setAssignedTo(e.target.value)}><option value="">Unassigned</option>{rally.members.map(m=><option value={m.id} key={m.id}>{m.name}</option>)}</select></div><div className="field"><label>Due date</label><input className="input" type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)}/></div><div className="modal-actions"><button type="button" className="button" onClick={onClose}>Cancel</button><button className="button primary">Create task</button></div></form></Modal>;
}
