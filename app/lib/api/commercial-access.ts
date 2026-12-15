import { prisma } from '@/app/lib/db';
import { getCurrentUser } from '@/app/lib/auth';
import { CommerceError, ownerAuthorizationWhere, requireCommercialBusiness } from '@/app/lib/commerce';
import { positiveId } from './input';

/** Existing handlers retain ownership/validation. This guard additionally checks
 * revocable commercial grants, including both sides of a resource move. */
export async function guardCommercialRequest(request: Request, resource: string, method: string, context?: unknown) {
 const root=resource.split('/')[0];
 if(!['business','catalog','service','inventory','item','availability','workingHours','business-schedule','schedule-block','moderation','appointment'].includes(root))return;
 if(root==='business'&&resource==='business'&&method==='POST')return;
 const query=new URL(request.url).searchParams;
 if(method==='GET'&&((root==='business'&&resource==='business/[businessId]')||(root==='service'&&!['true'].includes(query.get('availability')??'')&&!['true'].includes(query.get('workingHours')??''))))return;
 if(root==='appointment'&&(method==='POST'||(method==='GET'&&query.get('mine')==='true')))return;
 const user=await getCurrentUser();if(!user)return;
 // Leemos una copia para que el endpoint todavía pueda leer el cuerpo original de la petición.
 const body=method==='GET'||method==='DELETE'?{}:await request.clone().json().catch(()=>({}));
 const params=await (context as {params?:Promise<Record<string,string>>}|undefined)?.params??{};
 // Una petición puede mover un recurso entre negocios: reunimos tanto el origen como el destino.
 const targets=new Set<number>();
 const ids=new Map<string,Set<number>>();
 const add=(key:string,value:unknown)=>{const id=typeof value==='string'&&/^\d+$/.test(value)?Number(value):value;if(positiveId(id)){const list=ids.get(key)??new Set();list.add(id);ids.set(key,list);}};
 for(const [key,value] of [...query.entries(),...Object.entries(params),...Object.entries(body??{})])add(key,value);
 if(ids.has('id'))for(const id of ids.get('id')!)add(root==='schedule-block'?'scheduleBlockId':root+'Id',id);
 for(const [field,values] of ids)for(const id of values){
  let businessId:number|undefined;
  if(field==='businessId')businessId=id;
  else if(field==='catalogId')businessId=(await prisma.catalog.findUnique({where:{id},select:{businessId:true}}))?.businessId;
  else if(field==='serviceId')businessId=(await prisma.service.findUnique({where:{id},select:{catalog:{select:{businessId:true}}}}))?.catalog.businessId;
  else if(field==='inventoryId')businessId=(await prisma.inventory.findUnique({where:{id},select:{businessId:true}}))?.businessId;
  else if(field==='itemId')businessId=(await prisma.item.findUnique({where:{id},select:{inventory:{select:{businessId:true}}}}))?.inventory.businessId;
  else if(field==='venueId')businessId=(await prisma.venue.findUnique({where:{id},select:{businessId:true}}))?.businessId;
  else if(field==='scheduleBlockId')businessId=(await prisma.scheduleBlock.findUnique({where:{id},select:{businessId:true}}))?.businessId;
  else if(field==='moderationId')businessId=(await prisma.moderation.findUnique({where:{id},select:{businessId:true}}))?.businessId;
  else if(field==='availabilityId')businessId=(await prisma.availability.findUnique({where:{id},select:{service:{select:{catalog:{select:{businessId:true}}}}}}))?.service.catalog.businessId;
  else if(field==='workingHoursId')businessId=(await prisma.workingHours.findUnique({where:{id},select:{service:{select:{catalog:{select:{businessId:true}}}}}}))?.service.catalog.businessId;
  else if(field==='appointmentId'){
   const appointment=await prisma.appointment.findUnique({where:{id},select:{userId:true,service:{select:{catalog:{select:{businessId:true}}}}}});
   // A client keeps access to their own history; this does not grant owner actions.
   if(appointment&&!(method==='GET'&&appointment.userId===user.id))businessId=appointment.service.catalog.businessId;
  }
  if(businessId)targets.add(businessId);
 }
 // Esta revisión añade permisos comerciales; el endpoint conserva sus propias comprobaciones de dueño.
 for(const id of targets){
  const owned=await prisma.business.findFirst({where:{id,ownerId:user.id},select:{id:true}});
  if(!owned)continue; // The original handler returns its established 403/404.
  const authorized=await prisma.business.findFirst({where:{id,AND:[ownerAuthorizationWhere(user.id)]},select:{id:true}});
  if(!authorized)throw new CommerceError('La autorización para gestionar este negocio fue revocada.',403);
  if(method!=='GET'&&root!=='appointment')await requireCommercialBusiness(user.id,id);
 }
}
