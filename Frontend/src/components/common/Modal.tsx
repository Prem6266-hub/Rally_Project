import { useEffect, useId, useRef, type ReactNode } from "react";

export default function Modal({ title, onClose, children }: { title:string; onClose:()=>void; children:ReactNode }) {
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
