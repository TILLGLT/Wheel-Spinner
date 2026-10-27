import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
export type Tier = "free" | "pro";
interface TierContextValue {tier:Tier;isLoaded:boolean;upgradeModalOpen:boolean;openUpgradeModal:()=>void;closeUpgradeModal:()=>void;refreshTier:()=>Promise<Tier>;triggerCheckout:()=>Promise<{error?:string}>;triggerBillingPortal:()=>Promise<{error?:string}>}
const Ctx=createContext<TierContextValue>({tier:"free",isLoaded:false,upgradeModalOpen:false,openUpgradeModal:()=>{},closeUpgradeModal:()=>{},refreshTier:async()=>"free",triggerCheckout:async()=>({}),triggerBillingPortal:async()=>({})});
const SESSION_KEY="wheel-stripe-session";
export function TierProvider({children}:{children:ReactNode}){
 const [tier,setTier]=useState<Tier>("free"); const [isLoaded,setLoaded]=useState(false); const [upgradeModalOpen,setOpen]=useState(false);
 const refreshTier=useCallback(async()=>{const sid=localStorage.getItem(SESSION_KEY); if(!sid){setTier("free");setLoaded(true);return "free" as Tier;} try{const r=await fetch(`/api/verify-session?session_id=${encodeURIComponent(sid)}`);const d=await r.json();const t:Tier=d.active?"pro":"free";setTier(t);setLoaded(true);return t;}catch{setLoaded(true);return tier;}},[tier]);
 useEffect(()=>{const p=new URLSearchParams(location.search);const sid=p.get("session_id");if(sid){localStorage.setItem(SESSION_KEY,sid);history.replaceState({},"",location.pathname);refreshTier();}else refreshTier();},[]);
 const triggerCheckout=useCallback(async()=>{try{const r=await fetch("/api/checkout",{method:"POST"});const d=await r.json();if(d.url){location.href=d.url;return{};}return{error:d.error||"Checkout unavailable."};}catch{return{error:"Network error. Please try again."};}},[]);
 const triggerBillingPortal=useCallback(async()=>{const sid=localStorage.getItem(SESSION_KEY);if(!sid)return{error:"No Stripe purchase found on this device."};try{const r=await fetch("/api/billing-portal",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({session_id:sid})});const d=await r.json();if(d.url){location.href=d.url;return{};}return{error:d.error||"Billing portal unavailable."};}catch{return{error:"Network error. Please try again."};}},[]);
 return <Ctx.Provider value={{tier,isLoaded,upgradeModalOpen,openUpgradeModal:()=>setOpen(true),closeUpgradeModal:()=>setOpen(false),refreshTier,triggerCheckout,triggerBillingPortal}}>{children}</Ctx.Provider>
}
export const useTier=()=>useContext(Ctx); export const useIsPro=()=>useTier().tier==="pro";
