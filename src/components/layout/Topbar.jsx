import MembershipBadge from "../ui/MembershipBadge";
import React from "react";
import {motion,useReducedMotion} from "motion/react";
import JeniusMark from "../ui/JeniusMark";
import {
  Bell,
  CheckCheck,
  Code2,
  Menu,
  MoreVertical,
  Settings2,
  Plus,
  Search,
  X,
  Trash2,
} from "lucide-react";
export default function Topbar({
  title,
  user,
  onCreate,
  onImportCode,
  onMenu,
  onNavigate,
  notifications = [],
  markAllRead,
  onDeleteNotification,
  onDeleteAll,
}) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [compactOpen,setCompactOpen] = React.useState(false);
  const toolsRef=React.useRef(null);
  const compactTrigger=React.useRef(null);
  const reduced=useReducedMotion();
  React.useEffect(()=>{if(!compactOpen)return;const outside=e=>{if(!toolsRef.current?.contains(e.target)&&!compactTrigger.current?.contains(e.target))setCompactOpen(false)};const key=e=>{if(e.key==="Escape"){setCompactOpen(false);compactTrigger.current?.focus()}};document.addEventListener("pointerdown",outside);document.addEventListener("keydown",key);return()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",key)}},[compactOpen]);
  const findMenu=[["dashboard","Dashboard"],["workspace","Workspace"],["materials","Materi"],["files","Impor & Ekspor"],["participants","Peserta"],["analytics","Analitik"],["trash","Tempat Sampah"],["question_bank","Bank Soal"],["guide","Panduan & Tutorial"],["feedback","Saran & Kritik"],["subscription","Berlangganan"],["settings","Pengaturan"]].filter(([,name])=>query.trim()&&name.toLowerCase().includes(query.toLowerCase()));
  const unread = notifications.filter((item) => !item.read).length;
  return (
    <header className="topbar">
      <div className="topbar-title">
        <span className="jp-topbar-brand jp48-brand-line"><JeniusMark className="jp-topbar-logo"/><span className="jp48-brand-name">Jenius PPT</span><MembershipBadge user={user}/></span>
        <h1>{title}</h1>
      </div>
      <button ref={compactTrigger} className="jp-more-button jp-topbar-trigger" type="button" aria-label="Opsi toolbar" aria-expanded={compactOpen} onClick={()=>setCompactOpen(v=>!v)}><MoreVertical size={22}/>{unread>0&&<i className="jp-alert-dot"/>}</button>
      <motion.div ref={toolsRef} className={"jp-topbar-tools "+(compactOpen?"jp-tools-open":"")} initial={false} animate={compactOpen&&!reduced?{opacity:1,y:0}:undefined} transition={{duration:.2}}>
      <div className="topbar-search">
        <Search size={17} />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari materi, peserta, atau menu..." />
        {query ? <button onClick={() => setQuery("")} aria-label="Hapus pencarian"><X size={15}/></button> : <kbd>Ctrl K</kbd>}
        {findMenu.length>0&&<div className="jp-search-results">{findMenu.map(([id,name])=><button key={id} onClick={()=>{onNavigate?.(id);setQuery("");setCompactOpen(false)}}><Search size={15}/>{name}</button>)}</div>}
      </div>
      <div className="notification-wrap">
        <button
          className="icon-button"
          onClick={() => setOpen(!open)}
          title="Notifikasi"
        >
          <Bell size={18} />
          {unread > 0 && <i>{unread > 9 ? "9+" : unread}</i>}
        </button>
        {open && (
          <div className="notification-panel">
            <header>
              <div>
                <b>Notifikasi</b>
                <small>{unread} belum dibaca</small>
              </div>
              <button onClick={() => setOpen(false)}>
                <X size={17} />
              </button>
            </header>
            <div className="jp49-notif-tools"><button className="mark-read" onClick={markAllRead}>
              <CheckCheck size={15} /> Tandai semua dibaca
            </button>{onDeleteAll&&<button type="button" disabled={!notifications.length} onClick={onDeleteAll}><Trash2 size={15}/> Hapus semua</button>}</div>
            <div>
              {notifications.length ? (
                notifications.slice(0, 20).map((item) => (
                  <article key={item.id} className={item.read ? "" : "unread"}>
                    <span>{item.icon || "🔔"}</span>
                    <div>
                      <b>{item.title}</b>
                      <p>{item.message}</p>
                      <small>
                        {new Date(item.createdAt).toLocaleString("id-ID")}
                      </small>
                    </div>{onDeleteNotification&&<button type="button" className="jp49-notif-delete" aria-label={"Hapus "+item.title} onClick={()=>onDeleteNotification(item.id)}><Trash2 size={16}/></button>}
                  </article>
                ))
              ) : (
                <p className="notification-empty">Belum ada notifikasi.</p>
              )}
            </div>
          </div>
        )}
      </div>
      <div className="display-controls">
        <button type="button" className="icon-button jp49-web-menu" title="Menu lengkap" aria-label="Menu lengkap" onClick={()=>{setCompactOpen(false);onMenu?.()}}><Menu size={18}/></button>
        <button
          className="icon-button"
          onClick={() => {onNavigate?.("settings");setCompactOpen(false)}}
          title="Pengaturan akun"
        >
          <Settings2 size={18} />
        </button>
      </div>
      <button className="secondary-button topbar-code" onClick={()=>{setCompactOpen(false);onImportCode?.()}}>
        <Code2 size={18} />
        Buat dari Kode
      </button>
      <button className="primary-button topbar-create" onClick={()=>{setCompactOpen(false);onCreate?.()}}>
        <Plus size={18} />
        Buat Materi
      </button>
      <div className="top-profile">
        {user?.photoURL ? (
          <img src={user.photoURL} alt={user.name} />
        ) : (
          <div>{user?.name?.[0] || "G"}</div>
        )}
      </div>
      </motion.div>
    </header>
  );
}
