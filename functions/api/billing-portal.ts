interface Env { STRIPE_SECRET_KEY: string }
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const {session_id}=await request.json<any>(); if(!session_id) return Response.json({error:"Missing Stripe session"},{status:400});
  const sr=await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(session_id)}`,{headers:{Authorization:`Bearer ${env.STRIPE_SECRET_KEY}`}}); const s:any=await sr.json();
  if(!sr.ok || !s.customer) return Response.json({error:"Stripe customer not found"},{status:400});
  const origin=new URL(request.url).origin; const body=new URLSearchParams({customer:s.customer,return_url:origin});
  const r=await fetch("https://api.stripe.com/v1/billing_portal/sessions",{method:"POST",headers:{Authorization:`Bearer ${env.STRIPE_SECRET_KEY}`,"Content-Type":"application/x-www-form-urlencoded"},body}); const d:any=await r.json();
  return Response.json(r.ok?{url:d.url}:{error:d.error?.message||"Billing portal unavailable"},{status:r.ok?200:400});
};
