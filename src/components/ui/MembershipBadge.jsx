import {useEffect,useState} from "react";
import {Crown,Sparkles} from "lucide-react";
import {auth} from "../../firebase/config";
import {getPlan} from "../../billing/plans";
import "../../styles/membership-v48.css";

export default function MembershipBadge({user}){
 const uid=user?.uid;
 const [result,setResult]=useState(null);
 useEffect(()=>{
  setResult(null);if(!uid)return;
  let active=true,inflight=false,revision=0;
  async function check(){
   if(inflight)return;
   inflight=true;const requestRevision=revision;
   const latest=()=>active&&revision===requestRevision;
   try{
    const current=auth.currentUser;
    if(!current||current.uid!==uid){if(latest())setResult(null);return}
    const token=await current.getIdToken();
    const res=await fetch("/api/subscription",{headers:{Authorization:"Bearer "+token},cache:"no-store"});
    if(!res.ok)throw new Error("Status belum tersedia");
    const data=await res.json(),plan=getPlan(data.account?.plan);
    if(latest())setResult(plan?{uid,id:plan.id}:null);
   }catch{if(latest())setResult(null)}
   finally{inflight=false}
  }
  const update=event=>{
   if(event.detail?.uid!==uid)return;
   const plan=getPlan(event.detail?.account?.plan);
   if(plan){revision++;setResult({uid,id:plan.id})}
   else check();
  };
  check();
  const interval=setInterval(check,60000);
  const focus=()=>{if(document.visibilityState==="visible")check()};
  window.addEventListener("focus",focus);
  document.addEventListener("visibilitychange",focus);
  window.addEventListener("jp:membership",update);
  return()=>{active=false;clearInterval(interval);window.removeEventListener("focus",focus);document.removeEventListener("visibilitychange",focus);window.removeEventListener("jp:membership",update)};
 },[uid]);
 const verified=result?.uid===uid&&Boolean(result?.id);
 const plan=getPlan(verified?result.id:"free")||getPlan("free");
 const description=verified?"Paket akun: "+plan.name:"Free — akses dasar sementara; status langganan belum terverifikasi";
 return <span role="status" className={"jp48-membership "+plan.id+(verified?"":" jp-membership-pending")} aria-label={description} title={description} data-verified={verified?"true":"false"}>{plan.id!=="free"&&(plan.id==="plus"?<Sparkles size={11}/>:<Crown size={11}/>)}<span>{plan.name}</span></span>;
}
