import {neon} from "@neondatabase/serverless";
import {randomUUID} from "node:crypto";
import {getPlan} from "../src/billing/plans.js";

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PROVIDER_ID=/^[A-Za-z0-9_-]{1,120}$/;
const ACTIVE=new Set(["CREATING","PENDING","PROCESSING","DETECTED","REVIEW"]);
const TERMINAL=new Set(["EXPIRED","FAILED","CANCELLED"]);
export class BillingError extends Error{constructor(message,status=400){super(message);this.status=status}}
export function config(env=process.env){
 const mode=env.MAPAY_CHECKOUT_ENABLED==="true";
 const database=env.JENIUS_SUBSCRIPTIONS_DATABASE_URL;
 const create=env.MAPAY_MERCHANT_CREATE_URL;
 const status=env.MAPAY_MERCHANT_STATUS_URL;
 const recovery=env.MAPAY_MERCHANT_RECOVERY_URL;
 const key=env.MAPAY_MERCHANT_API_KEY;
 const header=env.MAPAY_MERCHANT_AUTH_HEADER||"x-api-key";
 const final=(env.MAPAY_FINAL_STATUS||"SETTLED").toUpperCase();
 let valid=false;
 try{const a=new URL(create),b=new URL(status.replace("{payment_id}","test"));
  valid=a.protocol==="https:"&&b.protocol==="https:"&&a.origin===b.origin&&!a.username&&!a.password&&!b.username&&!b.password&&status.includes("{payment_id}")&&["x-api-key","authorization"].includes(header.toLowerCase())&&["SETTLED","SUCCESS"].includes(final)&&key?.length>=16&&Boolean(database);
 }catch{}
 let recoveryUrl=null;
 if(valid&&recovery){try{const a=new URL(create),b=new URL(recovery.replace("{external_id}","test"));if(b.origin===a.origin&&!b.username&&!b.password&&recovery.includes("{external_id}"))recoveryUrl=recovery}catch{}}
 return {database,create,status,recovery:recoveryUrl,key,header,final,enabled:mode&&valid};
}
const fail=()=>{throw new BillingError("Checkout MAPAY belum dikonfigurasi. Tidak ada pembayaran yang diproses.",503)};
function serverStatus(raw,final){
 const s=String(raw||"").trim().toUpperCase().replace(/[ -]/g,"_");
 if(s===final)return "SETTLED";
 if(s==="PAYMENT_DETECTED"||s==="DETECTED"||s==="PAID"||s==="AWAITING_VERIFICATION"||s==="UNMATCHED"||s==="SUCCESS"||s==="SETTLED")return "DETECTED";
 if(s==="PROCESSING")return "PROCESSING";
 if(TERMINAL.has(s))return s;
 if(s==="PENDING")return "PENDING";
 return "REVIEW";
}
export function validateQris(qr,amount){
 if(typeof qr!=="string"||qr.length>1500||!qr.startsWith("000201")||!/^6304[0-9a-f]{4}$/i.test(qr.slice(-8)))return false;
 let crc=0xffff;for(const byte of Buffer.from(qr.slice(0,-4),"utf8")){crc^=byte<<8;for(let i=0;i<8;i++)crc=((crc&0x8000)?((crc<<1)^0x1021):(crc<<1))&0xffff;}
 if(crc.toString(16).padStart(4,"0").toUpperCase()!==qr.slice(-4).toUpperCase())return false;
 const fields=new Map();for(let i=0;i<qr.length;){const tag=qr.slice(i,i+2),size=qr.slice(i+2,i+4);if(!/^\d{2}$/.test(tag)||!/^\d{2}$/.test(size)||fields.has(tag))return false;const len=Number(size),value=qr.slice(i+4,i+4+len);if(value.length!==len)return false;fields.set(tag,value);i+=4+len;}
 return fields.get("00")==="01"&&fields.get("01")==="12"&&fields.get("53")==="360"&&fields.get("58")==="ID"&&/^\d+(?:\.\d{1,2})?$/.test(fields.get("54")||"")&&Number(fields.get("54"))===Number(amount);
}
export function verifyGateway(raw,invoice,settings,{creating=false}={}){
 const p=raw?.data??raw?.payment??raw;
 if(!p||raw?.success===false)throw new BillingError("MAPAY belum memberikan respons pembayaran valid.",502);
 const paymentId=String(p.payment_id??p.id??"");
 if(!PROVIDER_ID.test(paymentId)||p.external_id!==invoice.external_id||Number(p.amount)!==Number(invoice.amount)||p.currency!=="IDR")throw new BillingError("Invoice MAPAY tidak cocok. Pembayaran belum dapat diverifikasi.",502);
 if(!creating&&paymentId!==invoice.payment_id)throw new BillingError("ID transaksi MAPAY tidak cocok.",502);
 const status=serverStatus(p.status,settings.final);
 const qr=String(p.qris_payload??"");
 const expires=p.expires_at?new Date(p.expires_at):null;
 if(creating&&(!validateQris(qr,invoice.amount)||!expires||!Number.isFinite(+expires)||+expires<=Date.now()||status!=="PENDING"))throw new BillingError("QRIS belum tersedia atau tidak sesuai. Jangan lakukan pembayaran.",502);
 return {paymentId,status,qr,expires:expires&&Number.isFinite(+expires)?expires.toISOString():null};
}
export async function gatewayRequest(settings,url,body,fetcher=fetch){
 if(!settings.enabled)fail();
 const headers={"Accept":"application/json",[settings.header]:settings.header.toLowerCase()==="authorization"?"Bearer "+settings.key:settings.key};
 if(body)headers["Content-Type"]="application/json";
 const res=await fetcher(url,{method:body?"POST":"GET",headers,...(body?{body:JSON.stringify(body)}:{}),redirect:"error",signal:AbortSignal.timeout(12000),cache:"no-store"});
 if(!res.ok)throw new BillingError("MAPAY belum merespons dengan sukses. Jangan lakukan pembayaran ulang.",502);
 try{return await res.json()}catch{throw new BillingError("Respons MAPAY tidak valid.",502)}
}
function publicOrder(r){
 if(!r)return null;
 return {id:r.id,plan:r.plan,amount:Number(r.amount),externalId:r.external_id,status:r.status,qr:ACTIVE.has(r.status)?r.qris_payload:null,expiresAt:r.expires_at||null,createdAt:r.created_at};
}
const emptyAccount={plan:"free",expiresAt:null};
async function account(sql,uid){
 const [row]=await sql`SELECT plan,expires_at FROM jenius_entitlements WHERE uid=${uid} AND expires_at>now()`;
 return row?{plan:row.plan,expiresAt:row.expires_at}:emptyAccount;
}
export async function readAccount(uid,settings=config()){
 if(!settings.database)return {configured:false,account:emptyAccount,order:null};
 const sql=neon(settings.database);
 const entitlement=await account(sql,uid);
 const [last]=await sql`SELECT * FROM jenius_invoices WHERE uid=${uid} ORDER BY created_at DESC LIMIT 1`;
 return {configured:settings.enabled,account:entitlement,order:publicOrder(last)};
}
export async function createOrder(uid,planId,requestId,settings=config()){
 if(!settings.enabled)fail();
 const plan=getPlan(planId);
 if(!plan||!plan.amount||!UUID.test(requestId??""))throw new BillingError("Paket atau permintaan tidak valid.");
 const sql=neon(settings.database);
 const current=await account(sql,uid);
 if(current.plan!=="free"&&current.plan!==plan.id)throw new BillingError("Paket berbeda hanya dapat dipilih setelah periode saat ini berakhir.",409);
 const [previous]=await sql`SELECT * FROM jenius_invoices WHERE uid=${uid} AND request_id=${requestId}`;
 if(previous){if(previous.plan!==plan.id)throw new BillingError("Permintaan ini sudah digunakan.",409);return {account:current,order:publicOrder(previous)}}
 // One unresolved invoice per account; database enforces this across concurrent requests.
 const [open]=await sql`SELECT * FROM jenius_invoices WHERE uid=${uid} AND status IN ('CREATING','PENDING','PROCESSING','DETECTED','REVIEW') ORDER BY created_at DESC LIMIT 1`;
 if(open)return {account:current,order:publicOrder(open)};
 const id=randomUUID(),externalId="JP-"+id;
 const [row]=await sql`INSERT INTO jenius_invoices (id,uid,request_id,plan,amount,external_id,status) VALUES (${id},${uid},${requestId},${plan.id},${plan.amount},${externalId},'CREATING') ON CONFLICT DO NOTHING RETURNING *`;
 if(!row){const [duplicate]=await sql`SELECT * FROM jenius_invoices WHERE uid=${uid} AND (request_id=${requestId} OR status IN ('CREATING','PENDING','PROCESSING','DETECTED','REVIEW')) ORDER BY created_at DESC LIMIT 1`;if(!duplicate)throw new BillingError("Permintaan sedang diproses.",409);return {account:current,order:publicOrder(duplicate)}}
 try{
  const raw=await gatewayRequest(settings,settings.create,{external_id:externalId,amount:plan.amount,description:"Jenius PPT "+plan.name+" 30 hari"});
  const verified=verifyGateway(raw,row,settings,{creating:true});
  const [updated]=await sql`UPDATE jenius_invoices SET payment_id=${verified.paymentId},status='PENDING',qris_payload=${verified.qr},expires_at=${verified.expires},updated_at=now() WHERE id=${id} AND uid=${uid} AND status='CREATING' RETURNING *`;
  return {account:current,order:publicOrder(updated)};
 }catch(error){
  // Unknown create outcome: prevent a second potentially duplicate QRIS invoice.
  await sql`UPDATE jenius_invoices SET status='REVIEW',updated_at=now() WHERE id=${id} AND uid=${uid} AND status='CREATING'`;
  throw new BillingError("Invoice tidak dapat dikonfirmasi. Jangan bayar ulang; hubungi pengelola dengan nomor invoice "+externalId+".",502);
 }
}
export async function syncOrder(uid,id,settings=config()){
 if(!settings.enabled)fail();
 if(!UUID.test(id??""))throw new BillingError("Invoice tidak valid.");
 const sql=neon(settings.database);
 const [row]=await sql`SELECT * FROM jenius_invoices WHERE id=${id} AND uid=${uid}`;
 if(!row)throw new BillingError("Invoice tidak ditemukan.",404);
 if(row.applied_at||TERMINAL.has(row.status))return {account:await account(sql,uid),order:publicOrder(row)};
 if(!row.payment_id){
  if(!settings.recovery||row.status!=="REVIEW")return {account:await account(sql,uid),order:publicOrder(row)};
  const raw=await gatewayRequest(settings,settings.recovery.replace("{external_id}",encodeURIComponent(row.external_id)));
  const p=raw?.data??raw?.payment??raw;
  const candidate={...row,payment_id:String(p?.payment_id??p?.id??"")};
  const verified=verifyGateway(raw,candidate,settings);
  const qr=verified.qr,canPay=verified.status==="PENDING"&&validateQris(qr,row.amount)&&verified.expires&&Date.parse(verified.expires)>Date.now();
  // Recovered exact invoice, never create a second charge. Link it first; then verify by its provider ID.
  await sql`UPDATE jenius_invoices SET payment_id=${verified.paymentId},status='REVIEW',qris_payload=${canPay?qr:null},expires_at=${verified.expires},updated_at=now() WHERE id=${id} AND uid=${uid} AND payment_id IS NULL AND status='REVIEW'`;
  return syncOrder(uid,id,settings);
 }
 // Only server-held gateway payment ID is used, never a client-supplied payment ID.
 const raw=await gatewayRequest(settings,settings.status.replace("{payment_id}",encodeURIComponent(row.payment_id)));
 const p=verifyGateway(raw,row,settings);
 if(p.status==="SETTLED"){
   // One database statement: mark invoice exactly once AND update the entitlement.
   await sql`WITH done AS (
     UPDATE jenius_invoices SET status='SETTLED',applied_at=now(),updated_at=now()
     WHERE id=${id} AND uid=${uid} AND payment_id=${p.paymentId} AND applied_at IS NULL
     RETURNING uid,plan
   ) INSERT INTO jenius_entitlements(uid,plan,expires_at)
   SELECT uid,plan,now()+interval '30 days' FROM done
   ON CONFLICT(uid) DO UPDATE SET plan=EXCLUDED.plan,
   expires_at=GREATEST(now(),jenius_entitlements.expires_at)+interval '30 days'`;
 }else{
   await sql`UPDATE jenius_invoices SET status=${p.status},updated_at=now() WHERE id=${id} AND uid=${uid} AND applied_at IS NULL`;
 }
 const [updated]=await sql`SELECT * FROM jenius_invoices WHERE id=${id} AND uid=${uid}`;
 return {account:await account(sql,uid),order:publicOrder(updated)};
}
