interface Env { STRIPE_SECRET_KEY: string }
export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const sid = new URL(request.url).searchParams.get("session_id");
  if (!sid || !sid.startsWith("cs_")) return Response.json({active:false},{status:400});
  const url=`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sid)}?expand%5B%5D=subscription`;
  const r=await fetch(url,{headers:{Authorization:`Bearer ${env.STRIPE_SECRET_KEY}`}}); const d:any=await r.json();
  if(!r.ok) return Response.json({active:false},{status:400});
  const status=d.subscription?.status; const active=d.payment_status==="paid" && ["active","trialing"].includes(status);
  return Response.json({active,status});
};
