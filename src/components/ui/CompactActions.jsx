import {useEffect,useRef,useState} from "react";
import {MoreVertical} from "lucide-react";
import {motion,useReducedMotion} from "motion/react";
export default function CompactActions({children,className="",label="Tindakan lainnya",onOpenChange}){
 const [open,setOpen]=useState(false);
 const ref=useRef(null),trigger=useRef(null);
 const reduced=useReducedMotion();
 const toggle=next=>{setOpen(next);onOpenChange?.(next)};
 useEffect(()=>{
  if(!open)return;
  const outside=e=>{if(!ref.current?.contains(e.target))toggle(false)};
  const key=e=>{if(e.key==="Escape"){toggle(false);trigger.current?.focus()}};
  document.addEventListener("pointerdown",outside);
  document.addEventListener("keydown",key);
  return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",key)};
 },[open]);
 return <div ref={ref} className={"jp-compact-actions "+className+(open?" jp-is-open":"")}>
  <button ref={trigger} type="button" className="jp-more-button jp-compact-trigger" title={label} aria-label={label} aria-expanded={open} onClick={()=>toggle(!open)}><MoreVertical size={21}/></button>
  <motion.div data-lenis-prevent className="jp-overflow-panel" initial={false} animate={open&&!reduced?{opacity:1,y:0}:undefined} transition={{duration:.2,ease:"easeOut"}} onClick={e=>{if(e.target.closest("button,a")&&!e.target.closest("button:disabled"))toggle(false)}}>{children}</motion.div>
 </div>
}
