export function timeMs(value){
 if(value==null||value==="")return null;
 if(typeof value==="number")return Number.isFinite(value)?value:null;
 if(typeof value?.toMillis==="function")return value.toMillis();
 if(typeof value?.toDate==="function")return value.toDate().getTime();
 if(typeof value==="object"&&Number.isFinite(value.seconds))return value.seconds*1000+Math.floor((value.nanoseconds||0)/1e6);
 const ms=new Date(value).getTime();return Number.isFinite(ms)?ms:null;
}
export function dateText(value){const t=timeMs(value);return t===null?"Tidak tercatat":new Date(t).toLocaleString("id-ID",{weekday:"short",day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});}
export function durationMs(p){const from=timeMs(p.startedAt),to=timeMs(p.finishedAt);return from===null||to===null||to<from?null:to-from;}
export function durationText(p){const ms=durationMs(p);if(ms===null)return "Tidak tercatat";const n=Math.floor(ms/1000),h=Math.floor(n/3600),m=Math.floor(n%3600/60),s=n%60;return [h?h+" jam":"",m?m+" menit":"",s||(!h&&!m)?s+" detik":""].filter(Boolean).join(" ");}

export function deadlineMs(m){return timeMs(m?.accessDeadlineMs??m?.availableUntil);}
export function startMs(m){return timeMs(m?.accessStartMs??m?.availableFrom);}
