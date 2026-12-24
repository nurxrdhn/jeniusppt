import {useLayoutEffect,useRef,useState} from "react";
import gsap from "gsap";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import {motion,useReducedMotion} from "motion/react";
export function BrandRuntime({children}) {
  const reduced=useReducedMotion();
  const [show,setShow]=useState(()=>!window.location.pathname.startsWith("/play/") && !sessionStorage.getItem("jp-v2-opening-seen"));
  const splash=useRef(null);
  useLayoutEffect(()=>{
    if(reduced)return;
    const lenis=new Lenis({
      autoRaf:true,
      smoothWheel:true,
      syncTouch:false,
      duration:1.12,
      prevent:node=>Boolean(node.closest?.("[data-lenis-prevent],.slide-canvas,.ppt-editor,.question-list,.preview-player,.student-clean,.modal,.sidebar,.solid-select-menu,.jp-overflow-panel,.notification-panel,.customize-panel,textarea,input,[contenteditable=true]"))
    });
    return()=>lenis.destroy();
  },[reduced]);
  useLayoutEffect(()=>{
    if(!show)return;
    const el=splash.current;
    const finish=()=>{try{sessionStorage.setItem("jp-v2-opening-seen","1")}catch{};setShow(false)};
    if(reduced){finish();return}
    const tl=gsap.timeline({onComplete:finish});
    tl.fromTo(el.querySelector(".jp-splash-halo"),{scale:.3,opacity:0},{scale:1,opacity:1,duration:1.45,ease:"power2.out"},0)
      .fromTo(el.querySelector(".jp-splash-logo"),{opacity:0,scale:.48,rotationY:-32,rotationZ:-8,y:26},{opacity:1,scale:1,rotationY:0,rotationZ:0,y:0,duration:1.65,ease:"power3.out"},.12)
      .fromTo(el.querySelector(".jp-splash-name"),{opacity:0,y:13},{opacity:1,y:0,duration:.68,ease:"power2.out"},1.08)
      .fromTo(el.querySelector(".jp-splash-progress span"),{scaleX:0},{scaleX:1,duration:2.45,ease:"power1.inOut"},.12)
      .to(el,{opacity:0,duration:.55,ease:"power2.inOut"},2.45);
    const timeout=setTimeout(finish,3750);
    return()=>{tl.kill();clearTimeout(timeout)};
  },[show,reduced]);
  return <><motion.div className="jp-app-content" initial={false}>{children}</motion.div>{show&&<div ref={splash} className="jp-splash" role="status" aria-label="Membuka Jenius PPT"><div className="jp-splash-halo"/><div className="jp-splash-inner"><img className="jp-splash-logo" src="/jeniusppt-icon.png" alt="Jenius PPT"/><div className="jp-splash-name"><strong>Jenius<span>PPT</span></strong><small>Presentasi dan pembelajaran interaktif</small></div><div className="jp-splash-progress" aria-hidden="true"><span/></div></div></div>}</>;
}
