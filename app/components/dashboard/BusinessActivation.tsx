"use client";
import { useEffect, useState } from 'react';
import { apiGet } from '@/app/lib/api/client';
import type { CommerceAccount } from '@/app/lib/commerce-types';
import Button from '@/app/components/ui/Button';
import BusinessOnboarding from './BusinessOnboarding';

export default function BusinessActivation({onCancel}:{onCancel?:()=>void}) {
 const [account,setAccount]=useState<CommerceAccount|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[retry,setRetry]=useState(0);
 // Solo consultamos las solicitudes de la cuenta actual; enviarlas no activa el negocio automáticamente.
 useEffect(()=>{let active=true;apiGet<CommerceAccount>('/api/v1/commerce').then(r=>{if(active){if(r.ok)setAccount(r.data);else setError(r.message);}});return()=>{active=false;};},[retry]);
 return <section className="mx-auto max-w-3xl space-y-5">
 {account && account.requests.length>0 && <div className="rounded-card border border-line bg-white p-5"><h2 className="font-semibold">Tus solicitudes</h2><ul className="mt-2 space-y-2 text-sm">{account.requests.map(r=><li key={r.id} className="break-words">{r.name} · {r.status==='PENDING'?'Pendiente de revisión':r.status==='APPROVED'?'Aprobada':r.status==='REJECTED'?'No aprobada':r.status}</li>)}</ul></div>}
 {notice&&<p role="status" className="rounded-xl bg-brand-soft p-4 text-sm text-brand-strong">{notice}</p>}
 <BusinessOnboarding activationRequest onCancel={onCancel} onRequested={()=>{setNotice('Solicitud enviada. TI verificará el pago antes de habilitar tu negocio. La solicitud no publica servicios ni activa permisos.');setRetry(n=>n+1);}}/>
 {error&&<div role="alert" className="rounded-xl border border-danger-200 bg-white p-4 text-sm text-danger-800"><p>{error}</p><Button variant="secondary" onClick={()=>{setError('');setRetry(n=>n+1);}}>Reintentar consulta</Button></div>}
 </section>;
}
