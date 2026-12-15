import { apiEndpoint } from '@/app/lib/api/endpoint';
import { ApiResponse } from '@/app/lib/api/responses';
import { getCurrentUser } from '@/app/lib/auth';
import { prisma } from '@/app/lib/db';
import { calendarDate, calendarInstant, dayKey, parseDay } from '@/app/lib/calendar';
import { commerceBusinessWhere, commerceResponse, ownerAuthorizationWhere } from '@/app/lib/commerce';
import type { OwnerOverview } from '@/app/lib/owner-overview-types';
import type { SubscriptionView } from '@/app/lib/commerce-types';

async function handleGET(request: Request) { return commerceResponse(async () => {
 const user = await getCurrentUser();
 if (!user) return Response.json(ApiResponse.unauthenticated('Inicia sesión.'), { status: 401 });
 const query = new URL(request.url).searchParams;
 const businessId = Number(query.get('businessId'));
 if (!Number.isInteger(businessId) || businessId < 1 || businessId > 2147483647) return Response.json(ApiResponse.invalidParameter('Selecciona un negocio.'), {status:400});
 const today = calendarDate(new Date());
 const from = query.get('from') ?? today.slice(0,7)+'-01';
 const to = query.get('to') ?? dayKey(new Date(+parseDay(today)!+86400000));
 const startDay=parseDay(from), endDay=parseDay(to);
 if (!startDay || !endDay || +endDay <= +startDay || +endDay-+startDay>366*86400000) return Response.json(ApiResponse.invalidParameter('Usa un rango válido de hasta 366 días; Hasta es exclusivo.'),{status:400});
 // El negocio debe pertenecer a la cuenta de la sesión; no confiamos solo en el ID enviado.
 const business=await prisma.business.findFirst({where:{id:businessId,ownerId:user.id,state:true,AND:[ownerAuthorizationWhere(user.id)]},select:{id:true,name:true,pilotAccess:true}});
 if(!business)return Response.json(ApiResponse.notFound('Negocio no autorizado.'),{status:404});
 const scope={state:true,service:{catalog:{businessId}}};
 // Convertimos los días de Costa Rica a instantes. "Hasta" no se incluye para no contar dos veces el límite.
 const period={gte:calendarInstant(from,'00:00'),lt:calendarInstant(to,'00:00')};
 const now=new Date(); const tomorrow=dayKey(new Date(+parseDay(today)!+86400000));
 const active={...scope,status:{in:['confirmed','pending']}};
 // Los totales se cuentan en la base. Las listas cortas de abajo son solo una vista previa del calendario.
 const [todayCount,upcoming,reservations,cancelled,catalogs,services,clients,appointments,activity,subscription,eligible,autonomous,measured,unknown,todayAppointments]=await Promise.all([
  prisma.appointment.count({where:{...active,dueDate:{gte:calendarInstant(today,'00:00'),lt:calendarInstant(tomorrow,'00:00')}}}),
  prisma.appointment.count({where:{...active,dueDate:{gte:now}}}),
  prisma.appointment.count({where:{...scope,dueDate:period}}),
  prisma.appointment.count({where:{...scope,dueDate:period,status:{in:['cancelled','rejected']}}}),
  prisma.catalog.count({where:{businessId,state:true}}),
  prisma.service.count({where:{state:true,catalog:{businessId,state:true}}}),
  prisma.appointment.groupBy({by:['userId'],where:{...scope,dueDate:period}}),
  prisma.appointment.findMany({where:{...active,dueDate:{gte:now}},orderBy:[{dueDate:'asc'},{id:'asc'}],take:5,select:{id:true,dueDate:true,endsAt:true,status:true,service:{select:{name:true}},user:{select:{name:true,last_name:true}}}}),
  prisma.appointment.findMany({where:{...scope,createdAt:period},orderBy:[{createdAt:'desc'},{id:'desc'}],take:5,select:{id:true,createdAt:true,status:true,service:{select:{name:true}}}}),
  prisma.subscription.findFirst({where:{businessId,state:true},orderBy:{id:'desc'}}),
  prisma.business.count({where:{id:businessId,AND:[commerceBusinessWhere(now)]}}),
  prisma.appointment.count({where:{...scope,createdAt:period,origin:'CLIENT_SELF_SERVICE'}}),
  prisma.appointment.count({where:{...scope,createdAt:period,origin:{in:['CLIENT_SELF_SERVICE','OWNER_MANUAL']}}}),
  prisma.appointment.count({where:{...scope,createdAt:period,origin:'LEGACY_UNKNOWN'}}),
  prisma.appointment.findMany({where:{...active,dueDate:{gte:calendarInstant(today,'00:00'),lt:calendarInstant(tomorrow,'00:00')}},orderBy:[{dueDate:'asc'},{id:'asc'}],take:10,select:{id:true,dueDate:true,endsAt:true,status:true,service:{select:{name:true}},user:{select:{name:true,last_name:true}}}})
 ]);
 // Las citas antiguas sin origen conocido quedan fuera del porcentaje de automatización.
 // Si no hay datos medidos, devolvemos null en vez de inventar un porcentaje.
 const data:OwnerOverview={business,period:{from,to,timezone:'America/Costa_Rica'},counts:{today:todayCount,upcoming,reservations,cancelled,catalogs,services,clients:clients.length},
 todayAppointments:todayAppointments.map(row=>({id:row.id,service:row.service.name,client:row.user.name+" "+row.user.last_name,dueDate:row.dueDate.toISOString(),endsAt:row.endsAt?.toISOString()??null,status:row.status})),
 appointments:appointments.map(row=>({id:row.id,service:row.service.name,client:row.user.name+' '+row.user.last_name,dueDate:row.dueDate.toISOString(),endsAt:row.endsAt?.toISOString()??null,status:row.status})),
 activity:activity.map(row=>({id:row.id,service:row.service.name,createdAt:row.createdAt.toISOString(),status:row.status})),
 subscription:subscription?JSON.parse(JSON.stringify(subscription)) as SubscriptionView:null,canAcceptBookings:eligible>0,
 automation:{autonomous,measured,unknown,percentage:measured?Math.round(autonomous/measured*1000)/10:null},
 unavailable:[{label:'Ingresos estimados de servicios',reason:'Los servicios y las reservas aún no registran precios ni moneda.'},{label:'Ingresos recibidos por tu negocio',reason:'Virtual Buddy no registra los cobros de tus servicios.'},{label:'Ocupación',reason:'Falta una capacidad publicada consolidada que permita calcular un porcentaje fiable.'},{label:'Reservas fuera de horario comercial',reason:'No existe una instantánea del horario comercial al crear cada reserva.'},{label:'Tiempo ahorrado estimado',reason:'No se ha validado un tiempo base de gestión manual; no se estima sin esa metodología.'}]};
 return Response.json(ApiResponse.success('Resumen del negocio.',data));
}); }
export const GET = apiEndpoint(handleGET, "owner/overview", "GET");
