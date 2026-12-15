import { useState } from "react";
export type Portal = "investebtc" | "abc24horas";
export function useAdminPortal(user: {role:string;portal_access?:string}) {
  const [chosen,setChosen]=useState<Portal>(()=> typeof window!=="undefined" && (sessionStorage.getItem("admin-editorial-portal")==="abc24horas" || location.hostname.startsWith("abc24horas.")) ? "abc24horas" : "investebtc");
  const portal:Portal=user.role!=="admin" ? "abc24horas" : chosen;
  const setPortal=(value:Portal)=>{setChosen(value);sessionStorage.setItem("admin-editorial-portal",value)};
  return {portal,setPortal};
}
export function PortalSelect({value,onChange}:{value:Portal;onChange:(v:Portal)=>void}) {
  return <label className="mb-5 flex items-center gap-3 text-sm font-bold">Portal<select value={value} onChange={e=>onChange(e.target.value as Portal)} className="rounded border bg-background p-2"><option value="investebtc">InvesteBTC</option><option value="abc24horas">ABC 24 Horas</option></select></label>;
}
