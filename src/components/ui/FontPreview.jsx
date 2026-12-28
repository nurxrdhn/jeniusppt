import {useEffect,useRef,useState} from "react";
import {fontStack,loadWebFont,isBundledFont} from "../../utils/fonts";
import "../../styles/font-preview-v48.css";
export default function FontPreview({name}){
 const ref=useRef(null),[ready,setReady]=useState(isBundledFont(name));
 useEffect(()=>{
  let live=true,observer,timer;
  function detect(){if(!live)return;try{
    const ctx=document.createElement("canvas").getContext("2d");const sample="Aa Bb 123 WmIl";
    const differs=["monospace","serif","sans-serif"].some(f=>{ctx.font="26px "+f;const base=ctx.measureText(sample).width;ctx.font='26px "'+name+'",'+f;return Math.abs(ctx.measureText(sample).width-base)>.1});
    setReady(isBundledFont(name)||differs);
   }catch{}}
  function start(){loadWebFont(name);detect();let n=0;timer=setInterval(()=>{detect();if(++n>=15)clearInterval(timer)},700)}
  if("IntersectionObserver" in window){observer=new IntersectionObserver(xs=>{if(xs.some(x=>x.isIntersecting)){observer.disconnect();start()}},{rootMargin:"80px"});if(ref.current)observer.observe(ref.current)}else start();
  return()=>{live=false;observer?.disconnect();clearInterval(timer)}
 },[name]);
 return <span className="jp48-font-option" ref={ref}><span className="jp48-font-name">{name}{!ready&&<small> · cadangan</small>}</span><span aria-hidden="true" className="jp48-font-example" style={{fontFamily:fontStack(name)}}>Aa Bb 123</span></span>
}
