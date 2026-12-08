import { useEffect, useRef, useState, type FormEvent } from "react";
import { chatWithAi, getAIConversationHistory, getRallyInsights, analyzeConversation, resolveAIAction } from "../aiService";
import type { RallyDetails } from "../../rallies/rallyTypes";
import DismissibleError from "../../../components/common/DismissibleError";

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


export default function AIView({rally}:{rally:RallyDetails}) {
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
      {error&&<DismissibleError message={error} style={{margin:"0 12px"}}/>}
      <form className="ai-input" onSubmit={send}><input className="input" value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Ask Rally AI about this workspace..." disabled={busy||historyLoading}/><button className="button primary" disabled={busy||historyLoading||!prompt.trim()}>Send</button></form>
    </section>
  </div>;
}
