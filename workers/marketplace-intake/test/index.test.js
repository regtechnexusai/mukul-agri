import test from "node:test";
import assert from "node:assert/strict";
import worker,{validate,sendAdminNotification} from "../src/index.js";
const valid={title:"Fresh Boro paddy",description:"Freshly harvested paddy available in good condition.",sellerName:"Test Farmer",mobile:"01712345678",product:"Paddy",category:"grains",district:"Bogura",upazila:"Shibganj",quantity:100,unit:"maund",priceBdt:1250,imageUrl:"",contactConsent:true};
test("accepts a complete listing and normalizes Bangladesh international mobile format",()=>{const r=validate({...valid,mobile:"+880 1712345678"});assert.equal(r.ok,true);assert.equal(r.value.mobile,"01712345678");});
test("rejects missing public-contact consent",()=>{assert.equal(validate({...valid,contactConsent:false}).ok,false);});
test("rejects invalid Bangladesh mobile numbers",()=>{assert.equal(validate({...valid,mobile:"01212345678"}).ok,false);});
test("rejects unknown categories and invalid quantities",()=>{assert.equal(validate({...valid,category:"weapons"}).ok,false);assert.equal(validate({...valid,quantity:0}).ok,false);});
test("rejects non-HTTPS image URLs",()=>{assert.equal(validate({...valid,imageUrl:"http://example.com/image.jpg"}).ok,false);});
test("rejects malformed object shapes",()=>{assert.equal(validate([]).ok,false);assert.equal(validate(null).ok,false);});
test("health reports missing admin secret and does not expose secret values",async()=>{const r=await worker.fetch(new Request("https://api.invalid/health"),{DB:{},RATE_LIMIT:{},RATE_LIMIT_SALT:"secret"});assert.equal(r.status,503);const d=await r.json();assert.equal(d.configuration.adminToken,false);assert.equal(JSON.stringify(d).includes("secret"),false);});
test("admin queue rejects missing or invalid bearer token",async()=>{const env={DB:{prepare(){return {all:async()=>({results:[]})}}},ADMIN_TOKEN:"x".repeat(40)};const r=await worker.fetch(new Request("https://api.invalid/v1/marketplace/admin/pending"),env);assert.equal(r.status,401);});
test("public listing query is restricted to published rows",async()=>{let sql="";const env={DB:{prepare(q){sql=q;return{bind(){return this},all:async()=>({results:[]})}}}};const r=await worker.fetch(new Request("https://api.invalid/v1/marketplace/listings"),env);assert.equal(r.status,200);assert.match(sql,/status='published'/);});

test("expires published listings after seven days, clears image reference and writes audit event",async()=>{
 const calls=[];
 const db={prepare(sql){calls.push(sql);return{bind(){return this},all:async()=>({results:[{reference_id:"MK-123456789ABC"}]}),run:async()=>({meta:{changes:1}})}}};
 const {expireListings}=await import("../src/index.js");
 const count=await expireListings(db);
 assert.equal(count,1);
 assert.match(calls[0],/COALESCE\(published_at,reviewed_at,created_at\)<=\?/);
 assert.match(calls[1],/status='withdrawn',image_url=''/);
 assert.match(calls[2],/listing_withdrawn/);
});

test("admin email notification includes review URL but never an administrator token",async()=>{
 const original=globalThis.fetch;let sent=null;
 globalThis.fetch=async(url,options)=>{sent={url,options,body:JSON.parse(options.body)};return new Response(JSON.stringify({id:"email_test"}),{status:200,headers:{"content-type":"application/json"}});};
 try{
  const result=await sendAdminNotification({RESEND_API_KEY:"provider-secret",ADMIN_NOTIFICATION_EMAIL:"admin@example.com",RESEND_FROM_EMAIL:"MUKUL <notify@example.com>",ADMIN_TOKEN:"x".repeat(48)},{title:"Fresh Boro paddy",reference:"MK-123456789ABC",product:"Paddy",district:"Bogura"});
  assert.equal(result.sent,true);
  assert.equal(sent.url,"https://api.resend.com/emails");
  assert.equal(sent.body.to,"admin@example.com");
  assert.match(sent.body.html,/marketplace-admin\.html/);
  assert.match(sent.body.text,/MK-123456789ABC/);
  assert.doesNotMatch(sent.body.text,/x{32,}/);
  assert.doesNotMatch(sent.body.html,/x{32,}/);
 }finally{globalThis.fetch=original;}
});
test("admin email notification safely reports missing configuration",async()=>{
 const result=await sendAdminNotification({}, {title:"Test",reference:"MK-123456789ABC",product:"Paddy",district:"Bogura"});
 assert.deepEqual(result,{sent:false,reason:"not_configured"});
});


test("admin approval requires authentication and records publication timestamp plus audit event",async()=>{
 const calls=[];
 const DB={prepare(sql){calls.push({sql,values:[]});const c=calls.at(-1);return{bind(...values){c.values=values;return this;},run:async()=>({meta:{changes:1}})};}};
 const env={DB,ADMIN_TOKEN:"a".repeat(48)};
 const denied=await worker.fetch(new Request("https://api.invalid/v1/marketplace/admin/listings/MK-123456789ABC/approve",{method:"POST"}),env);
 assert.equal(denied.status,401);
 const response=await worker.fetch(new Request("https://api.invalid/v1/marketplace/admin/listings/MK-123456789ABC/approve",{method:"POST",headers:{Authorization:"Bearer "+"a".repeat(48)}}),env);
 assert.equal(response.status,200);
 assert.equal((await response.json()).status,"published");
 assert.match(calls[0].sql,/published_at=\?/);
 assert.equal(calls[0].values[0],"published");
 assert.equal(calls[0].values[3],"MK-123456789ABC");
 assert.match(calls[1].sql,/listing_approved/);
 assert.equal(calls[1].values[0],"MK-123456789ABC");
});

test("admin rejection requires authentication and writes rejection audit without publication timestamp",async()=>{
 const calls=[];
 const DB={prepare(sql){calls.push({sql,values:[]});const c=calls.at(-1);return{bind(...values){c.values=values;return this;},run:async()=>({meta:{changes:1}})};}};
 const env={DB,ADMIN_TOKEN:"b".repeat(48)};
 const response=await worker.fetch(new Request("https://api.invalid/v1/marketplace/admin/listings/MK-ABCDEF123456/reject",{method:"POST",headers:{Authorization:"Bearer "+"b".repeat(48)}}),env);
 assert.equal(response.status,200);
 assert.equal((await response.json()).status,"rejected");
 assert.doesNotMatch(calls[0].sql,/published_at/);
 assert.match(calls[1].sql,/listing_rejected/);
});

test("admin approval returns 404 and writes no audit when listing was already reviewed",async()=>{
 const calls=[];
 const DB={prepare(sql){calls.push(sql);return{bind(){return this;},run:async()=>({meta:{changes:0}})};}};
 const env={DB,ADMIN_TOKEN:"c".repeat(48)};
 const response=await worker.fetch(new Request("https://api.invalid/v1/marketplace/admin/listings/MK-123456789ABC/approve",{method:"POST",headers:{Authorization:"Bearer "+"c".repeat(48)}}),env);
 assert.equal(response.status,404);
 assert.equal(calls.length,1);
});
