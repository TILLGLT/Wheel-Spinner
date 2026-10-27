interface Env { STRIPE_SECRET_KEY: string; STRIPE_PRICE_ID: string }
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const origin = new URL(request.url).origin;
  const body = new URLSearchParams({
    mode: "subscription",
    "line_items[0][price]": env.STRIPE_PRICE_ID,
    "line_items[0][quantity]": "1",
    success_url: `${origin}/?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/?checkout=cancel`,
    "subscription_data[metadata][product]": "wheel-spinner-pro",
    "metadata[product]": "wheel-spinner-pro"
  });
  const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {method:"POST",headers:{Authorization:`Bearer ${env.STRIPE_SECRET_KEY}`,"Content-Type":"application/x-www-form-urlencoded"},body});
  const data:any = await r.json();
  return Response.json(r.ok ? {url:data.url} : {error:data.error?.message || "Stripe checkout unavailable"},{status:r.ok?200:400});
};
