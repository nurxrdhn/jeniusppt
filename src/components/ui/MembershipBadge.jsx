import {useEffect,useState} from "react";
import {Crown,Sparkles} from "lucide-react";
import {auth} from "../../firebase/config";
import {getPlan} from "../../billing/plans";
import "../../styles/membership-v48.css";
export default function MembershipBadge({user,onClick}){
 const [status,setStatus]=useState(null);
 useEffect(()=>{
  setStatus(null);if(!user?.uid)return;let active=true,inflight=false;
  async function check(){if(inflight)return;inflight=true;try{const current=auth.currentUser;if(!current||current.uid!==user.uid)return;const token=await current.getIdToken();const res=await fetch("/api/subscription",{headers:{Authorization:"Bearer "+token},cache:"no-store"});if(!res.ok)throw new Error();const data=await res.json(),p=getPlan(data.account?.plan);if(active)setStatus(p?.id||null)}catch{if(active)setStatus(null)}finally{inflight=false}}
  const update=event=>{if(event.detail?.uid===user.uid){const plan=getPlan(event.detail?.account?.plan);if(plan)setStatus(plan.id);else check()}};
  check();const interval=setInterval(check,60000);const focus=()=>{if(document.visibilityState==="visible")check()};window.addEventListener("focus",focus);document.addEventListener("visibilitychange",focus);window.addEventListener("jp:membership",update);
  return()=>{active=false;clearInterval(interval);window.removeEventListener("focus",focus);document.removeEventListener("visibilitychange",focus);window.removeEventListener("jp:membership",update)}
 },[user?.uid]);
 const plan=getPlan(status),name=plan?.name||"—";
 return <button type="button" className={"jp48-membership "+(status||"unknown")} aria-label={plan?"Paket akun: "+name:"Status paket belum terverifikasi"} title={plan?name+" · Lihat langganan":"Periksa status langganan"} onClick={onClick}>{status&&status!=="free"&&(status==="plus"?<Sparkles size={11}/>:<Crown size={11}/>)}<span>{name}</span></button>
}
