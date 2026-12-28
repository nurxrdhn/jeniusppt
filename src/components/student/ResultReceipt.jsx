import {scoreBand} from "../../utils/scoreBand";
import {useRef,useState} from "react";
import {QRCodeCanvas} from "qrcode.react";
import {Download,ShieldCheck,CheckCircle2} from "lucide-react";
import {dateText,durationText} from "../../utils/studentTiming";
import "../../styles/student-v46.css";
export const receiptCode=id=>"JP-HASIL:"+id;
function wrap(ctx,text,max){const lines=[];for(const paragraph of String(text??"—").split(/\n/)){let line="";for(const word of paragraph.split(/\s+/)){if(ctx.measureText(word).width>max){for(const letter of word){if(ctx.measureText(line+letter).width>max&&line){lines.push(line);line="";}line+=letter;}continue;}const test=line?line+" "+word:word;if(line&&ctx.measureText(test).width>max){lines.push(line);line=word}else line=test;}lines.push(line||"—");}return lines;}
export function makeReceiptCanvas(data,qr){
 const width=1080,pad=64,content=width-pad*2;
 const grade=scoreBand(data.score,{passingScore:data.passingScore,middleScore:data.middleScore});
 const rows=[["Nama peserta",data.name],["Kelas",data.className],["Jenis kelamin",data.gender],["Materi",data.title],["Mapel / Matkul",data.subject],["Pengajar",data.instructor],["Waktu mulai (perangkat)",dateText(data.startedAt)],["Waktu selesai (perangkat)",dateText(data.finishedAt)],["Durasi",durationText(data)],["Rincian",data.correct+" benar · "+(data.total-data.correct)+" salah · "+data.total+" soal"],["Kode materi",data.shareCode]];
 const canvas=document.createElement("canvas");canvas.width=width;const ctx=canvas.getContext("2d");ctx.font="600 32px Arial";
 const prepared=rows.map(([label,val])=>[label,wrap(ctx,String(val||"—").slice(0,1200),content-24)]);
 canvas.height=550+prepared.reduce((sum,[,lines])=>sum+58+lines.length*40,0)+415;
 const c=canvas.getContext("2d");const write=(t,x,y,font,color)=>{c.font=font+" Arial";c.fillStyle=color;c.fillText(t,x,y)};
 c.fillStyle="#fff";c.fillRect(0,0,width,canvas.height);
 const g=c.createLinearGradient(0,0,width,280);g.addColorStop(0,"#980024");g.addColorStop(1,"#E52D4C");c.fillStyle=g;c.fillRect(0,0,width,260);
 write("JENIUS PPT",pad,75,"bold 35px","#fff");write("BUKTI HASIL KUIS",pad,142,"bold 49px","#fff");write("Rekap pengerjaan peserta",pad,195,"30px","#ffedf0");
 c.fillStyle=grade.bg;c.fillRect(pad,286,content,207);write("NILAI",pad+27,334,"bold 26px",grade.fg);write(String(data.score)+" / 100",pad+27,406,"bold 65px",grade.fg);write(grade.text,pad+385,367,"bold 33px",grade.fg);write("KKM "+grade.kkm+" · Batas kuning "+grade.middle,pad+385,410,"26px",grade.fg);write(grade.passed?"Memenuhi nilai minimum":"Belum memenuhi nilai minimum",pad+27,461,"26px",grade.fg);
 let y=550;
 for(const [label,lines] of prepared){write(label,pad,y,"bold 24px","#78747f");y+=41;for(const line of lines){write(line,pad,y,"600 32px","#23212a");y+=40;}c.strokeStyle="#ece7eb";c.beginPath();c.moveTo(pad,y-18);c.lineTo(width-pad,y-18);c.stroke();y+=17;}
 const qrSize=245;const top=y+12;c.fillStyle="#faf3f5";c.fillRect(pad,top,content,310);c.imageSmoothingEnabled=false;c.drawImage(qr,pad+24,top+31,qrSize,qrSize);c.imageSmoothingEnabled=true;
 write("QR VERIFIKASI",pad+299,top+65,"bold 31px","#b01436");
 let yy=top+106;for(const line of wrap(c,"Cocokkan ID dan detail nilai di menu Peserta Jenius PPT.",content-320)){write(line,pad+299,yy,"26px","#322b37");yy+=37;}
 write("ID hasil",pad+299,top+226,"bold 23px","#7b6570");write(data.id,pad+299,top+267,"bold 24px","#25212a");
 write("Bukti hasil • bukan sertifikat kelulusan",pad,top+365,"25px","#77717c");
 return canvas;
}
export default function ResultReceipt({id,student,material,score,correct,total,startedAt,finishedAt}){
 const ref=useRef(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const instructor=material.instructorName||material.certificateSigner||"Tidak tercatat";
 async function save(){
  setBusy(true);setMessage("");
  try{
   const qr=ref.current?.querySelector("canvas");if(!qr)throw new Error("QR belum siap.");
   const canvas=makeReceiptCanvas({id,name:student.name,className:student.className,gender:student.gender,title:material.title,subject:material.subject,instructor,score,correct,total,startedAt,finishedAt,passingScore:material.passingScore,middleScore:material.middleScore,shareCode:material.shareCode},qr);
   const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("JPG gagal dibuat")),"image/jpeg",.94));
   const filename="JeniusPPT-Hasil-"+id+".jpg";
   const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);setMessage("File JPG siap diunduh.");
  }catch(e){setMessage(e.message||"Gagal menyimpan JPG.");}finally{setBusy(false)}
 }
 return <div className="jp46-receipt"><div className="jp46-receipt-info"><span className="jp46-receipt-icon"><ShieldCheck size={23}/></span><div><b>Bukti hasil kuis</b><small>Nama, kelas, pengajar, waktu, nilai &amp; QR verifikasi</small></div><div ref={ref} className="jp46-receipt-qr"><QRCodeCanvas value={receiptCode(id)} size={282} level="M" marginSize={4}/></div></div><button className="jp46-download" onClick={save} disabled={busy}><Download size={19}/>{busy?"Menyiapkan JPG…":"Download Bukti Hasil (JPG)"}</button>{message&&<p role="status">{message}</p>}<small className="jp46-receipt-id">ID bukti: {id}</small></div>
}
