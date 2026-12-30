"use client";
import { useEffect, useState } from 'react';
import { apiGet } from '@/app/lib/api/client';
import type { CommerceAccount } from '@/app/lib/commerce-types';
import { showSuccess } from '@/app/components/ui/alerts';
import Button from '@/app/components/ui/Button';
import { t } from "@/app/lib/i18n";
import BusinessOnboarding from './BusinessOnboarding';

export default function BusinessActivation({onCancel}:{onCancel?:()=>void}) {
 const [account,setAccount]=useState<CommerceAccount|null>(null),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 // Solo consultamos las solicitudes de la cuenta actual; enviarlas no activa el negocio automáticamente.
 useEffect(()=>{let active=true;apiGet<CommerceAccount>('/api/v1/commerce').then(r=>{if(active){if(r.ok)setAccount(r.data);else setError(r.message);}});return()=>{active=false;};},[retry]);
 return <section className="mx-auto max-w-3xl space-y-5">
 {account && account.requests.length>0 && <div className="rounded-card border border-line bg-surface p-5"><h2 className="font-semibold">{t("Tus solicitudes")}</h2><ul className="mt-2 space-y-2 text-sm">{account.requests.map(r=><li key={r.id} className="break-words">{r.name} · {r.status==='PENDING'?t("Pendiente de revisión"):r.status==='APPROVED'?t("Aprobada"):r.status==='REJECTED'?t("No aprobada"):r.status}</li>)}</ul></div>}
 <BusinessOnboarding activationRequest onCancel={onCancel} onRequested={()=>{setRetry(n=>n+1);void showSuccess({title:t("¡Solicitud enviada correctamente!"),text:t("TI verificará el pago antes de habilitar tu negocio. La solicitud no publica servicios ni activa permisos.")});}}/>
 {error&&<div role="alert" className="rounded-xl border border-danger-200 bg-surface p-4 text-sm text-danger-800"><p>{error}</p><Button variant="secondary" onClick={()=>{setError('');setRetry(n=>n+1);}}>{t("Reintentar consulta")}</Button></div>}
 </section>;
}
