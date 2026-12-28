import {useCallback,useEffect,useRef,useState} from "react";
import {AnimatePresence,motion,useReducedMotion} from "motion/react";
import {Check,ChevronRight,CircleDollarSign,Clock,Copy,Crown,Info,LoaderCircle,LockKeyhole,RefreshCw,ShieldCheck,Sparkles,WalletCards,X} from "lucide-react";
import {QRCodeSVG} from "qrcode.react";
import {auth} from "../../firebase/config";
import {PLANS,getPlan,rupiah} from "../../billing/plans";
import "../../styles/subscriptions-v49.css";
const ongoing=new Set(["CREATING","PENDING","PROCESSING","DETECTED","REVIEW"]);
const statuses={CREATING:"Membuat invoice",PENDING:"Menunggu pembayaran",PROCESSING:"Sedang diproses",DETECTED:"Pembayaran terdeteksi · menunggu verifikasi",REVIEW:"Perlu pemeriksaan",SETTLED:"Pembayaran terverifikasi",EXPIRED:"QRIS kedaluwarsa",FAILED:"Pembayaran gagal",CANCELLED:"Dibatalkan"};
async function request(body){
 const token=await auth.currentUser?.getIdToken();
 if(!token)throw new Error("Silakan masuk kembali untuk membuka langganan.");
 const res=await fetch("/api/subscription",{method:body?"POST":"GET",headers:{Authorization:"Bearer "+token,...(body?{"Content-Type":"application/json"}:{})},...(body?{body:JSON.stringify(body)}:{}),cache:"no-store",signal:AbortSignal.timeout(18000)});
 const data=await res.json().catch(()=>({}));
 if(!res.ok)throw new Error(data.error||"Layanan langganan belum dapat dihubungi.");
 if(data.account&&auth.currentUser)window.dispatchEvent(new CustomEvent("jp:membership",{detail:{uid:auth.currentUser.uid,account:data.account}}));
 return data;
}
const dateLabel=x=>x?new Date(x).toLocaleString("id-ID",{dateStyle:"medium",timeStyle:"short"}):"—";
export default function SubscriptionPlans({user}){
 const [data,setData]=useState({configured:false,account:null,order:null});
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[err,setErr]=useState(""),[selected,setSelected]=useState(null),[showOrder,setShowOrder]=useState(false),[copied,setCopied]=useState(false);
 const busyRef=useRef(false),reduced=useReducedMotion();
 const refresh=useCallback(async(silent=false)=>{
  try{if(!silent)setLoading(true);const r=await request();setData(r);if(!silent)setErr("");}
  catch(e){if(!silent)setErr(e.message)}finally{if(!silent)setLoading(false)}
 },[]);
 const sync=useCallback(async(id,silent=false)=>{
  if(busyRef.current)return;
  busyRef.current=true;
  if(!silent)setBusy(true);
  try{const r=await request({action:"sync",id});setData(old=>({...old,...r}));if(!silent)setErr("");}
  catch(e){if(!silent)setErr(e.message)}
  finally{busyRef.current=false;setBusy(false)}
 },[]);
 useEffect(()=>{refresh();const onVisible=()=>{if(document.visibilityState==="visible")refresh(true)};document.addEventListener("visibilitychange",onVisible);window.addEventListener("focus",onVisible);return()=>{document.removeEventListener("visibilitychange",onVisible);window.removeEventListener("focus",onVisible)}},[refresh,user?.uid]);
 useEffect(()=>{const order=data.order;if(!data.configured||!order||!["PENDING","PROCESSING","DETECTED"].includes(order.status))return;
 const t=setInterval(()=>sync(order.id,true),12000);return()=>clearInterval(t);
 },[data.configured,data.order?.id,data.order?.status,sync]);
 useEffect(()=>{if(!showOrder&&!selected)return;const esc=e=>{if(e.key==="Escape"){setSelected(null);setShowOrder(false)}};window.addEventListener("keydown",esc);return()=>window.removeEventListener("keydown",esc)},[showOrder,selected]);
 async function purchase(){
  if(!selected||busyRef.current||!data.configured)return;
  busyRef.current=true;setBusy(true);setErr("");
  try{const key="jp-invoice-request:"+user.uid+":"+selected.id;let requestId=sessionStorage.getItem(key);if(!requestId){requestId=crypto.randomUUID();sessionStorage.setItem(key,requestId)}
   const r=await request({action:"create",plan:selected.id,requestId});setData(old=>({...old,...r}));setSelected(null);setShowOrder(true);
   if(r.order?.id)sessionStorage.removeItem(key);
  }catch(e){setErr(e.message);await refresh(true)}finally{busyRef.current=false;setBusy(false)}
 }
 const membership=getPlan(data.account?.plan)||PLANS[0],order=data.order,activeInvoice=order&&ongoing.has(order.status);
 const planVerified=!loading&&!err&&data.account!=null;
 const currentName=loading?"Memeriksa…":planVerified?membership.name:"Belum terverifikasi";
 return <section className="page jp-subscriptions">
  <div className="jp-sub-hero"><div><h1>Langganan</h1><p>Kelola paket dan pembayaran Jenius PPT.</p><div className="jp-sub-hero-actions"><button onClick={()=>refresh()} className="jp-sub-outline"><RefreshCw size={16}/> Perbarui akun</button>{order&&<button onClick={()=>setShowOrder(true)} className="jp-sub-outline"><WalletCards size={16}/> Lihat invoice</button>}</div></div><div className="jp-membership"><span><ShieldCheck size={17}/> Paket akun</span><strong>{currentName}</strong><small>{!planVerified?"Status akun diperiksa melalui server":data.account?.expiresAt?"Aktif sampai "+dateLabel(data.account.expiresAt):"Tanpa masa berlaku"}</small><div className="jp-membership-line"/></div></div>
  <div className="jp-sub-section"><div><h2>Pilih paket</h2><p>Periode 30 hari · pembayaran satu kali · tidak diperpanjang otomatis.</p></div><span className={"jp-payment-state "+(data.configured?"ready":"")}>{loading?"Memeriksa layanan…":data.configured?"MAPAY · QRIS siap":"MAPAY belum aktif"}</span></div>
  {!data.configured&&!loading&&<div className="jp-sub-info"><Info size={19}/><div><b>Pembayaran MAPAY belum tersedia.</b><p>QRIS hanya tersedia setelah koneksi merchant dan database berhasil dikonfigurasi. Fitur yang sudah ada tetap dapat digunakan.</p></div></div>}
  {err&&<div className="jp-sub-info jp-sub-error" role="alert"><Info size={19}/><div><b>Informasi layanan</b><p>{err}</p></div></div>}
  {activeInvoice&&<div className="jp-order-banner"><Clock size={19}/><div><b>{statuses[order.status]||order.status}</b><small>{order.externalId} · {rupiah(order.amount)}</small></div><button onClick={()=>setShowOrder(true)}>Lihat <ChevronRight size={16}/></button></div>}
  <div className="jp-plan-grid">{PLANS.map((p,i)=><motion.article initial={reduced?false:{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{duration:.36,delay:reduced?0:i*.075}} key={p.id} data-plan={p.id} className={"jp-plan-card "+(planVerified&&p.id===membership.id?"current":"")}>
    <div className="jp-plan-top"><span className="jp-plan-icon">{p.id==="free"?<Sparkles size={23}/>:p.id==="plus"?<WalletCards size={23}/>:p.id==="pro"?<Crown size={23}/>:<ShieldCheck size={23}/>}</span>{planVerified&&p.id===membership.id&&<span className="jp-plan-badge">Paket aktif</span>}</div>
    <div className="jp-plan-identity"><h3>{p.name}</h3><div className="jp-plan-subtitle">{p.subtitle}</div></div><div className="jp-plan-price">{rupiah(p.amount)}<small>{p.amount?"/30 hari":""}</small></div><p>{p.description}</p><ul>{p.items.map(t=><li key={t}><Check size={16}/>{t}</li>)}</ul>
    <button className={(p.id==="pro"?"jp-plan-primary":"jp-plan-button")} disabled={!p.amount||!data.configured||loading||busy||!planVerified||Boolean(activeInvoice)||membership.id!=="free"&&membership.id!==p.id} onClick={()=>{setErr("");setSelected(p)}}>{!p.amount?(planVerified&&membership.id==="free"?"Paket dasar aktif":"Paket dasar"):activeInvoice?"Invoice masih diproses":!data.configured?"Belum tersedia":p.id===membership.id?"Perpanjang":("Pilih "+p.name)}<ChevronRight size={17}/></button>
  </motion.article>)}</div>
  <div className="jp-sub-secure"><LockKeyhole size={21}/><div><strong>Verifikasi pembayaran aman</strong><p>MAPAY memproses QRIS. Paket hanya aktif setelah server menerima status settlement yang valid dengan nominal dan ID invoice yang sesuai. Notifikasi pembayaran saja tidak mengaktifkan langganan.</p></div></div>
  <AnimatePresence>{(selected||showOrder)&&<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="jp-checkout-overlay" onClick={()=>{if(!busy){setSelected(null);setShowOrder(false)}}}><motion.section role="dialog" aria-modal="true" aria-label="Pembayaran langganan" data-lenis-prevent initial={reduced?false:{opacity:0,y:20,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:12}} transition={{duration:.26}} className="jp-checkout" onClick={e=>e.stopPropagation()}>
   <header><div><span>MAPAY • QRIS</span><h2>{selected?"Konfirmasi paket":"Detail invoice"}</h2></div><button aria-label="Tutup" onClick={()=>{if(!busy){setSelected(null);setShowOrder(false)}}}><X size={22}/></button></header>
   {selected?<><p>Paket {selected.name} · 30 hari</p><div className="jp-checkout-total"><b>Total pembayaran</b><strong>{rupiah(selected.amount)}</strong></div><p>Bayar hanya melalui QRIS yang diterbitkan MAPAY. Tidak ada perpanjangan otomatis.</p><button className="jp-checkout-cta" onClick={purchase} disabled={busy||!data.configured}>{busy?<LoaderCircle className="jp-spinner" size={18}/>:<CircleDollarSign size={19}/>} Buat QRIS</button></>:order?<><div className="jp-order-status"><Clock size={17}/>{statuses[order.status]||order.status}</div><div className="jp-checkout-total"><b>{getPlan(order.plan)?.name||order.plan}</b><strong>{rupiah(order.amount)}</strong></div>{order.qr&&["PENDING","PROCESSING"].includes(order.status)&&new Date(order.expiresAt)>new Date()&&<div className="jp-qris"><QRCodeSVG value={order.qr} size={238} level="M" marginSize={3}/><b>Pindai QRIS menggunakan aplikasi pembayaran</b></div>}<div className="jp-order-details"><small>Invoice</small><button onClick={()=>{navigator.clipboard?.writeText(order.externalId).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),2000)})}}>{order.externalId} <Copy size={14}/>{copied&&" Disalin"}</button><small>Kedaluwarsa</small><b>{dateLabel(order.expiresAt)}</b></div>{order.status==="REVIEW"&&<p>Invoice perlu direkonsiliasi pengelola. Jangan membayar ulang.</p>}<button className="jp-checkout-cta" disabled={busy||!data.configured||!ongoing.has(order.status)} onClick={()=>sync(order.id)}><RefreshCw size={18} className={busy?"jp-spinner":""}/> Cek status</button>{order.status==="SETTLED"&&<p className="jp-settled"><Check size={18}/> Paket aktif setelah verifikasi server.</p>}</>:<p>Belum ada invoice.</p>}
   {err&&<p className="jp-sub-error" role="alert">{err}</p>}
  </motion.section></motion.div>}</AnimatePresence>
 </section>;
}
