export const PLANS = Object.freeze([
 {id:"free",name:"Free",amount:0,subtitle:"Akun dasar",description:"Gunakan ruang kerja JeniusPPT tanpa biaya.",items:["Editor presentasi","Kuis interaktif","Ruang kerja & materi"]},
 {id:"plus",name:"Plus",amount:19000,subtitle:"Personal",description:"Keanggotaan Plus selama 30 hari.",items:["Keanggotaan Plus","Masa aktif 30 hari","Status akun tersinkron"]},
 {id:"pro",name:"Pro",amount:39000,subtitle:"Professional",description:"Keanggotaan Pro selama 30 hari.",items:["Keanggotaan Pro","Masa aktif 30 hari","Status akun tersinkron"]},
 {id:"business",name:"Business",amount:79000,subtitle:"Institusi",description:"Keanggotaan Business selama 30 hari.",items:["Keanggotaan Business","Masa aktif 30 hari","Status akun tersinkron"]}
]);
export const getPlan=id=>PLANS.find(p=>p.id===id);
export const rupiah=n=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(n));
