const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const PHONE_RE = /^(?:\+?88)?01[3-9][0-9]{8}$/;
const MAX_BODY_BYTES = 16 * 1024;
const CATEGORIES = new Set(["grains","fresh","inputs","machinery","services","livestock","other"]);
function json(body,status,origin,allowed=[]){
 const h=new Headers(JSON_HEADERS);
 if(origin && allowed.includes(origin)){h.set("access-control-allow-origin",origin);h.set("vary","Origin");h.set("access-control-allow-methods","GET, POST, OPTIONS");h.set("access-control-allow-headers","Content-Type, Authorization");h.set("access-control-max-age","600");}
 return new Response(JSON.stringify(body),{status,headers:h});
}
function clean(v,n){if(typeof v!=="string")return "";return Array.from(v).filter(c=>{const x=c.charCodeAt(0);return x>31&&x!==127;}).join("").trim().slice(0,n);}
function fail(error,status=400){return {ok:false,error,status};}
function validImage(value){if(!value)return "";try{const u=new URL(value);return u.protocol==="https:" && u.username==="" && u.password==="" ? u.href.slice(0,1000):null;}catch{return null;}}
function validate(input){
 if(!input||typeof input!=="object"||Array.isArray(input))return fail("A JSON object is required.");
 const title=clean(input.title,120),description=clean(input.description,1600),seller=clean(input.sellerName,80);
 let phone=clean(input.mobile,20).replace(/[ ()-]/g,"");
 if(phone.startsWith("+880"))phone="0"+phone.slice(4);else if(phone.startsWith("880"))phone="0"+phone.slice(3);
 const product=clean(input.product,100),category=clean(input.category,30),district=clean(input.district,60),upazila=clean(input.upazila,60);
 const quantity=Number(input.quantity),unit=clean(input.unit,30),price=Number(input.priceBdt);
 const imageUrl=validImage(clean(input.imageUrl,1000));
 if(!title||!description||!seller||!PHONE_RE.test(phone)||!product||!CATEGORIES.has(category)||!district||!unit||!Number.isFinite(quantity)||quantity<=0||quantity>1000000||!Number.isFinite(price)||price<0||price>1000000000)return fail("Please complete all required fields with valid values.");
 if(imageUrl===null)return fail("Product image must use a valid HTTPS URL.");
 if(input.contactConsent!==true)return fail("You must consent to public display of your mobile/WhatsApp number.");
 return {ok:true,value:{title,description,sellerName:seller,mobile:phone,product,category,district,upazila,quantity,unit,priceBdt:price,imageUrl}};
}
async function rateLimit(request,env){
 if(!env.RATE_LIMIT || !env.RATE_LIMIT_SALT)return false;
 const ip=request.headers.get("CF-Connecting-IP")||"unknown";
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(env.RATE_LIMIT_SALT+":"+ip));
 const key=[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,"0")).join("");
 const r=await env.RATE_LIMIT.limit({key});return r.success;
}
function admin(request,env){const expected=env.ADMIN_TOKEN||"";const supplied=(request.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"");return expected.length>=32 && supplied.length===expected.length && supplied===expected;}
function htmlEscape(value){return String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));}
async function sendAdminNotification(env,listing){
 const apiKey=env.RESEND_API_KEY||"",to=env.ADMIN_NOTIFICATION_EMAIL||"",from=env.RESEND_FROM_EMAIL||"";
 if(!apiKey||!to||!from)return {sent:false,reason:"not_configured"};
 const adminUrl=env.MARKETPLACE_ADMIN_URL||"https://mukulagri.com/ecosystem/marketplace-admin.html";
 const title=htmlEscape(listing.title),reference=htmlEscape(listing.reference),product=htmlEscape(listing.product),district=htmlEscape(listing.district);
 const subject="MUKUL Marketplace: New product submission "+listing.reference;
 const text="A new product listing is awaiting content review.\n\nTitle: "+listing.title+"\nReference: "+listing.reference+"\nProduct: "+listing.product+"\nDistrict: "+listing.district+"\nStatus: Pending review\n\nOpen the administrator review panel: "+adminUrl+"\n\nThe administrator token is not included in this email.";
 const html="<div style=\"font-family:Arial,sans-serif;line-height:1.6;color:#183b2b\"><h2>New MUKUL Marketplace submission</h2><p>A product listing is awaiting content review.</p><table cellpadding=\"7\" cellspacing=\"0\"><tr><td><b>Title</b></td><td>"+title+"</td></tr><tr><td><b>Reference</b></td><td>"+reference+"</td></tr><tr><td><b>Product</b></td><td>"+product+"</td></tr><tr><td><b>District</b></td><td>"+district+"</td></tr><tr><td><b>Status</b></td><td>Pending review</td></tr></table><p><a href=\""+htmlEscape(adminUrl)+"\" style=\"display:inline-block;background:#174c35;color:#fff;padding:12px 18px;border-radius:8px;text-decoration:none;font-weight:bold\">Open Administrator Review Panel</a></p><p style=\"font-size:12px;color:#607168\">Sign in using your administrator token. No access token or password is included in this email.</p></div>";
 try{
  const response=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+apiKey,"Content-Type":"application/json"},body:JSON.stringify({from,to,subject,text,html})});
  if(!response.ok){console.error("Marketplace admin notification failed with HTTP",response.status);return {sent:false,reason:"provider_error"};}
  return {sent:true};
 }catch(error){console.error("Marketplace admin notification request failed",error?.name||"Error");return {sent:false,reason:"network_error"};}
}
async function expireListings(db){
 const cutoff=new Date(Date.now()-7*24*60*60*1000).toISOString();
 const due=await db.prepare("SELECT reference_id FROM marketplace_listings WHERE status='published' AND COALESCE(published_at,reviewed_at,created_at)<=?").bind(cutoff).all();
 for(const row of due.results||[]){
  const now=new Date().toISOString();
  const result=await db.prepare("UPDATE marketplace_listings SET status='withdrawn',image_url='' WHERE reference_id=? AND status='published' AND COALESCE(published_at,reviewed_at,created_at)<=?").bind(row.reference_id,cutoff).run();
  if(result.meta&&result.meta.changes===1)await db.prepare("INSERT INTO marketplace_listing_audit (reference_id,event_type,created_at) VALUES (?,'listing_withdrawn',?)").bind(row.reference_id,now).run();
 }
 return (due.results||[]).length;
}
export default {async fetch(request,env){
 const origin=request.headers.get("Origin")||"",allowed=(env.ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).filter(Boolean);
 const url=new URL(request.url),path=url.pathname,method=request.method;
 if(method==="OPTIONS"){if(!allowed.includes(origin))return json({ok:false,error:"Origin not allowed."},403,origin,allowed);return new Response(null,{status:204,headers:{"access-control-allow-origin":origin,"access-control-allow-methods":"GET, POST, OPTIONS","access-control-allow-headers":"Content-Type, Authorization","access-control-max-age":"600","vary":"Origin"}});}
 if(origin&&!allowed.includes(origin))return json({ok:false,error:"Origin not allowed."},403,origin,allowed);
 if(path==="/health"&&method==="GET")return json({ok:Boolean(env.DB&&env.RATE_LIMIT&&env.RATE_LIMIT_SALT&&env.ADMIN_TOKEN&&env.RESEND_API_KEY&&env.ADMIN_NOTIFICATION_EMAIL&&env.RESEND_FROM_EMAIL),service:"mukul-marketplace",mode:"moderated-listings",configuration:{database:Boolean(env.DB),rateLimit:Boolean(env.RATE_LIMIT),rateLimitSalt:Boolean(env.RATE_LIMIT_SALT),adminToken:Boolean(env.ADMIN_TOKEN),emailProviderKey:Boolean(env.RESEND_API_KEY),adminNotificationEmail:Boolean(env.ADMIN_NOTIFICATION_EMAIL),emailSender:Boolean(env.RESEND_FROM_EMAIL)},missing:["DB","RATE_LIMIT","RATE_LIMIT_SALT","ADMIN_TOKEN","RESEND_API_KEY","ADMIN_NOTIFICATION_EMAIL","RESEND_FROM_EMAIL"].filter(k=>!env[k])},env.DB&&env.RATE_LIMIT&&env.RATE_LIMIT_SALT&&env.ADMIN_TOKEN&&env.RESEND_API_KEY&&env.ADMIN_NOTIFICATION_EMAIL&&env.RESEND_FROM_EMAIL?200:503,origin,allowed);
 if(!env.DB)return json({ok:false,error:"Marketplace service is not configured."},503,origin,allowed);
 if(path==="/v1/marketplace/listings"&&method==="GET"){
  const q=clean(url.searchParams.get("q")||"",80),category=clean(url.searchParams.get("category")||"",30),district=clean(url.searchParams.get("district")||"",60);
  let sql="SELECT reference_id,title,description,seller_name,mobile,product,category,district,upazila,quantity,unit,price_bdt,image_url,created_at FROM marketplace_listings WHERE status='published'";
  const args=[];if(q){sql+=" AND (title LIKE ? OR product LIKE ? OR description LIKE ?)";args.push("%"+q+"%","%"+q+"%","%"+q+"%");}
  if(category&&CATEGORIES.has(category)){sql+=" AND category=?";args.push(category);}if(district){sql+=" AND district=?";args.push(district);}
  sql+=" ORDER BY created_at DESC LIMIT 100";
  await expireListings(env.DB);
  sql=sql.replace("image_url,created_at FROM","image_url,created_at,published_at FROM");
  const rows=await env.DB.prepare(sql).bind(...args).all();return json({ok:true,listings:rows.results||[]},200,origin,allowed);
 }
 if(path==="/v1/marketplace/listings"&&method==="POST"){
  const ct=(request.headers.get("content-type")||"").toLowerCase();if(!ct.includes("application/json"))return json({ok:false,error:"Content-Type must be application/json."},415,origin,allowed);
  const len=Number(request.headers.get("content-length")||0);if(len>MAX_BODY_BYTES)return json({ok:false,error:"Request body is too large."},413,origin,allowed);
  let body;try{const raw=await request.text();if(new TextEncoder().encode(raw).byteLength>MAX_BODY_BYTES)return json({ok:false,error:"Request body is too large."},413,origin,allowed);body=JSON.parse(raw);}catch{return json({ok:false,error:"Malformed or oversized JSON."},400,origin,allowed);}
  const checked=validate(body);if(!checked.ok)return json({ok:false,error:checked.error},checked.status,origin,allowed);
  if(!await rateLimit(request,env))return json({ok:false,error:"Submission limit reached. Please try again later."},429,origin,allowed);
  const v=checked.value,reference="MK-"+crypto.randomUUID().replace(/-/g,"").slice(0,12).toUpperCase(),now=new Date().toISOString();
  try{await env.DB.prepare("INSERT INTO marketplace_listings (reference_id,title,description,seller_name,mobile,product,category,district,upazila,quantity,unit,price_bdt,image_url,status,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'pending_review',?)").bind(reference,v.title,v.description,v.sellerName,v.mobile,v.product,v.category,v.district,v.upazila,v.quantity,v.unit,v.priceBdt,v.imageUrl,now).run();
   await env.DB.prepare("INSERT INTO marketplace_listing_audit (reference_id,event_type,created_at) VALUES (?,'listing_submitted',?)").bind(reference,now).run();
  }catch{return json({ok:false,error:"The listing could not be saved. Please try again."},503,origin,allowed);}
  const notification=await sendAdminNotification(env,{title:v.title,reference,product:v.product,district:v.district});
  return json({ok:true,reference,status:"pending_review",notificationSent:notification.sent,message:"Your listing has been submitted for content review. It will appear publicly only after approval."},201,origin,allowed);
 }
 if(path==="/v1/marketplace/admin/pending"&&method==="GET"){
  if(!admin(request,env))return json({ok:false,error:"Unauthorized."},401,origin,allowed);
  const rows=await env.DB.prepare("SELECT reference_id,title,description,seller_name,mobile,product,category,district,upazila,quantity,unit,price_bdt,image_url,created_at,published_at FROM marketplace_listings WHERE status='pending_review' ORDER BY created_at ASC LIMIT 100").all();
  return json({ok:true,listings:rows.results||[]},200,origin,allowed);
 }
 const action=path.match(/^\/v1\/marketplace\/admin\/listings\/(MK-[A-Z0-9]{12})\/(approve|reject)$/);
 if(action&&method==="POST"){
  if(!admin(request,env))return json({ok:false,error:"Unauthorized."},401,origin,allowed);
  const ref=action[1],decision=action[2],status=decision==="approve"?"published":"rejected",event=decision==="approve"?"listing_approved":"listing_rejected",now=new Date().toISOString();
  const result=decision==="approve"
   ? await env.DB.prepare("UPDATE marketplace_listings SET status=?,reviewed_at=?,published_at=? WHERE reference_id=? AND status='pending_review'").bind(status,now,now,ref).run()
   : await env.DB.prepare("UPDATE marketplace_listings SET status=?,reviewed_at=? WHERE reference_id=? AND status='pending_review'").bind(status,now,ref).run();
  if(!result.meta||result.meta.changes!==1)return json({ok:false,error:"Listing not found or already reviewed."},404,origin,allowed);
  await env.DB.prepare("INSERT INTO marketplace_listing_audit (reference_id,event_type,created_at) VALUES (?,?,?)").bind(ref,event,now).run();
  return json({ok:true,reference:ref,status},200,origin,allowed);
 }
 return json({ok:false,error:"Not found."},404,origin,allowed);
},async scheduled(controller,env,ctx){
 if(!env.DB)throw new Error("Marketplace database is not configured.");
 ctx.waitUntil(expireListings(env.DB));
}};
export {validate,expireListings,sendAdminNotification};
