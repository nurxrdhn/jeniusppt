import test from "node:test";
import assert from "node:assert/strict";
import {config,verifyGateway,validateQris} from "../server/billing.mjs";
const inv={external_id:"JP-aa",amount:19000,payment_id:"PAY-1"};
const settings={final:"SETTLED"};
const raw={success:true,data:{payment_id:"PAY-1",external_id:"JP-aa",amount:19000,currency:"IDR",status:"SETTLED"}};
test("checkout disabled without confirmed merchant configuration",()=>assert.equal(config({MAPAY_CHECKOUT_ENABLED:"true"}).enabled,false));
test("settlement requires matching server-held invoice and amount",()=>{assert.equal(verifyGateway(raw,inv,settings).status,"SETTLED");assert.throws(()=>verifyGateway({data:{...raw.data,amount:1}},inv,settings));assert.throws(()=>verifyGateway({data:{...raw.data,external_id:"wrong"}},inv,settings));assert.throws(()=>verifyGateway({data:{...raw.data,payment_id:"other"}},inv,settings));});
test("payment detected or unverified does not activate",()=>{for(const status of ["PAID","PAYMENT DETECTED","PROCESSING","SUCCESS","AWAITING_VERIFICATION"]){assert.notEqual(verifyGateway({data:{...raw.data,status}},inv,settings).status,"SETTLED")}});
// Offline synthetic TLV fixture, never rendered or payable.
function qr(amount){const head="0002010102125303360"+ "54"+String(String(amount).length).padStart(2,"0")+amount+"5802ID6304";let crc=0xffff;for(const c of Buffer.from(head)){crc^=c<<8;for(let i=0;i<8;i++)crc=((crc&0x8000)?(crc<<1)^0x1021:crc<<1)&0xffff;}return head+crc.toString(16).toUpperCase().padStart(4,"0");}
test("new QRIS must be valid and pending",()=>{const future=new Date(Date.now()+900000).toISOString();assert.equal(verifyGateway({data:{...raw.data,status:"PENDING",qris_payload:qr(19000),expires_at:future}},inv,settings,{creating:true}).status,"PENDING");assert.throws(()=>verifyGateway({data:{...raw.data,status:"PENDING",qris_payload:"fake",expires_at:future}},inv,settings,{creating:true}));});

test("QRIS wrong amount or checksum rejected",()=>{assert.equal(validateQris(qr(19000),19000),true);assert.equal(validateQris(qr(39000),19000),false);const valid=qr(19000);assert.equal(validateQris(valid.slice(0,-1)+(valid.endsWith("0")?"1":"0"),19000),false);});
