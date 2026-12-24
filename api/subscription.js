import {requireFirebaseUser} from "./_auth.js";
import {config,readAccount,createOrder,syncOrder,BillingError} from "../server/billing.mjs";
export default async function handler(req,res){
 res.setHeader("Cache-Control","no-store");
 if(!["GET","POST"].includes(req.method)){res.setHeader("Allow","GET, POST");return res.status(405).json({error:"Method tidak diizinkan"});}
 try{
  const user=await requireFirebaseUser(req,res);
  if(!user)return;
  const uid=user.localId;
  if(typeof uid!=="string"||!uid)return res.status(401).json({error:"Login tidak valid."});
  const settings=config();
  if(req.method==="GET")return res.status(200).json(await readAccount(uid,settings));
  const body=typeof req.body==="string"?JSON.parse(req.body):req.body||{};
  if(body.action==="create")return res.status(200).json(await createOrder(uid,body.plan,body.requestId,settings));
  if(body.action==="sync")return res.status(200).json(await syncOrder(uid,body.id,settings));
  return res.status(400).json({error:"Aksi tidak valid."});
 }catch(e){
  if(e instanceof BillingError)return res.status(e.status).json({error:e.message});
  console.error("Jenius subscriptions request failed",e?.name);
  return res.status(503).json({error:"Layanan langganan belum tersedia atau database belum dikonfigurasi. Tidak ada paket yang diaktifkan."});
 }
}
