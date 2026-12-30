import { msg } from "@/app/lib/i18n";
import { ownerMetricWindows } from "@/app/lib/owner-metric-windows";
import { apiEndpoint } from '@/app/lib/api/endpoint';
import { ApiResponse } from '@/app/lib/api/responses';
import { getCurrentUser } from '@/app/lib/auth';
import { prisma } from '@/app/lib/db';
import { calendarDate, calendarInstant, dayKey, parseDay } from '@/app/lib/calendar';
import { commerceBusinessWhere, commerceResponse, ownerAuthorizationWhere } from '@/app/lib/commerce';
import { personName, sourceOf, type BookingSource } from '@/app/lib/appointment-client';
import type { OwnerOverview } from '@/app/lib/owner-overview-types';
import type { SubscriptionView } from '@/app/lib/commerce-types';

async function handleGET(request: Request) { return commerceResponse(async () => {
 const user = await getCurrentUser();
 if (!user) return Response.json(ApiResponse.unauthenticated('Inicia sesión.'), { status: 401 });
 const query = new URL(request.url).searchParams;
 const businessId = Number(query.get('businessId'));
 if (!Number.isInteger(businessId) || businessId < 1 || businessId > 2147483647) return Response.json(ApiResponse.invalidParameter('Selecciona un negocio.'), {status:400});
 const now = new Date();
 const today = calendarDate(now);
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
 const tomorrow=dayKey(new Date(+parseDay(today)!+86400000));
 const active={...scope,status:{in:['confirmed','pending']}};
 const windows = ownerMetricWindows(now);
 // Un cliente con varias citas cuenta una sola vez en cada período. Cancelaciones no cuentan.
 const clientCounts = Promise.all(Object.values(windows).map(window => prisma.appointment.groupBy({
  by: ['userId', 'externalClientId'], where: { ...active, dueDate: window.range }
 }).then(rows => rows.length)));
 const dayBefore = { from: dayKey(new Date(+parseDay(today)! - 86400000)), to: today };
 const lastMonth = { from: dayKey(new Date(+parseDay(windows.month.from)! - 86400000)).slice(0, 8) + '01', to: windows.month.from };
 const between = ({ from, to }: { from: string; to: string }) => ({ range: { gte: calendarInstant(from, '00:00'), lt: calendarInstant(to, '00:00') } });
 async function revenue(window: Pick<typeof windows.today, 'range'>) {
  const where = { ...scope, status: 'confirmed', dueDate: window.range };
  const [totals, bookings, missingPrices] = await Promise.all([
   prisma.appointment.groupBy({ by: ['currency'], where: { ...where, priceAmount: { not: null }, currency: { not: null } }, _sum: { priceAmount: true } }),
   prisma.appointment.count({ where }),
   prisma.appointment.count({ where: { ...where, OR: [{ priceAmount: null }, { currency: null }] } })
  ]);
  // Cada moneda conserva su total; una cita antigua sin precio no se convierte en cero.
  return { totals: totals.map(row => ({ currency: row.currency!, amount: row._sum.priceAmount!.toString() })).sort((a,b) => a.currency.localeCompare(b.currency)), bookings, missingPrices };
 }
 const summary={id:true,dueDate:true,endsAt:true,status:true,service:{select:{name:true}},user:{select:{name:true,last_name:true}},externalClient:{select:{name:true}}} as const;
 const listOrder=[{dueDate:'asc' as const},{id:'asc' as const}];
 // El próximo día con citas puede ser mañana o dentro de varias semanas.
 const nextDayPromise=prisma.appointment.findFirst({where:{...active,dueDate:{gte:calendarInstant(tomorrow,'00:00')}},orderBy:listOrder,select:{dueDate:true}}).then(async first=>{
  if(!first)return null;
  const date=calendarDate(first.dueDate);
  const where={...active,dueDate:{gte:calendarInstant(date,'00:00'),lt:calendarInstant(dayKey(new Date(+parseDay(date)!+86400000)),'00:00')}};
  const [total,rows]=await Promise.all([prisma.appointment.count({where}),prisma.appointment.findMany({where,orderBy:listOrder,take:10,select:summary})]);
  return {date,total,rows};
 });
 const metricsPromise = Promise.all([clientCounts, revenue(windows.today), revenue(windows.month)]);

 // Los totales se cuentan en la base. Las listas cortas de abajo son solo una vista previa del calendario.
 const [todayCount,upcoming,reservations,cancelled,catalogs,services,clients,appointments,activity,subscription,eligible,autonomous,measured,unknown,todayAppointments,metrics,nextDay,sourceRows]=await Promise.all([
  prisma.appointment.count({where:{...active,dueDate:{gte:calendarInstant(today,'00:00'),lt:calendarInstant(tomorrow,'00:00')}}}),
  prisma.appointment.count({where:{...active,dueDate:{gte:now}}}),
  prisma.appointment.count({where:{...scope,dueDate:period}}),
  prisma.appointment.count({where:{...scope,dueDate:period,status:{in:['cancelled','rejected']}}}),
  prisma.catalog.count({where:{businessId,state:true}}),
  prisma.service.count({where:{state:true,catalog:{businessId,state:true}}}),
  prisma.appointment.groupBy({by:['userId','externalClientId'],where:{...scope,dueDate:period}}),
  prisma.appointment.findMany({where:{...active,dueDate:{gte:now}},orderBy:[{dueDate:'asc'},{id:'asc'}],take:5,select:summary}),
  prisma.appointment.findMany({where:{...scope,createdAt:period},orderBy:[{createdAt:'desc'},{id:'desc'}],take:5,select:{id:true,createdAt:true,status:true,service:{select:{name:true}}}}),
  prisma.subscription.findFirst({where:{businessId,state:true},orderBy:{id:'desc'}}),
  prisma.business.count({where:{id:businessId,AND:[commerceBusinessWhere(now)]}}),
  prisma.appointment.count({where:{...scope,createdAt:period,origin:'CLIENT_SELF_SERVICE'}}),
  prisma.appointment.count({where:{...scope,createdAt:period,origin:{in:['CLIENT_SELF_SERVICE','OWNER_MANUAL']}}}),
  prisma.appointment.count({where:{...scope,createdAt:period,origin:'LEGACY_UNKNOWN'}}),
  prisma.appointment.findMany({where:{...active,dueDate:{gte:calendarInstant(today,'00:00'),lt:calendarInstant(tomorrow,'00:00')}},orderBy:[{dueDate:'asc'},{id:'asc'}],take:100,select:summary}),
  metricsPromise,
  nextDayPromise,
  prisma.appointment.groupBy({by:['bookingSource','origin'],where:{...scope,dueDate:period},_count:{_all:true}})
 ]);
 const noHours = { state: true, catalog: { businessId, state: true }, workingHours: { none: { state: true } },
  availability: { none: { state: true, status: 'available', date: { gte: parseDay(today)! } } },
  flexibleAvailability: { none: { state: true, date: { gte: parseDay(today)! } } } };
 const [yesterdayCount, lastMonthClients, lastMonthRevenue, pending, withoutHours, withoutHoursNames, [{ blocked }]] = await Promise.all([
  prisma.appointment.count({ where: { ...active, dueDate: between(dayBefore).range } }),
  prisma.appointment.groupBy({ by: ['userId', 'externalClientId'], where: { ...active, dueDate: between(lastMonth).range } }).then(rows => rows.length),
  revenue(between(lastMonth)),
  prisma.appointment.count({ where: { ...scope, status: 'pending', dueDate: { gte: now } } }),
  prisma.service.count({ where: noHours }),
  prisma.service.findMany({ where: noHours, orderBy: [{ name: 'asc' }, { id: 'asc' }], take: 3, select: { name: true } }),
  prisma.$queryRaw<{ blocked: number }[]>`
   SELECT count(DISTINCT a.id)::int AS blocked FROM appointments a
   JOIN services s ON s.id = a."serviceId" JOIN catalog c ON c.id = s."catalogId"
   JOIN schedule_blocks b ON b."businessId" = c."businessId" AND b.state AND b."startsAt" < COALESCE(a."endsAt", a."dueDate" + s."durationMinutes" * interval '1 minute') AND b."endsAt" > a."dueDate"
   WHERE c."businessId" = ${businessId} AND a.state AND a.status IN ('confirmed', 'pending') AND a."dueDate" >= ${now}`
 ]);
 // Las citas antiguas sin origen conocido quedan fuera del porcentaje de automatización.
 // Si no hay datos medidos, devolvemos null en vez de inventar un porcentaje.
 const [[dayClients, weekClients, monthClients], dayRevenue, monthRevenue] = metrics;
 const view=(row:typeof todayAppointments[number])=>({id:row.id,service:row.service.name,client:personName(row),dueDate:row.dueDate.toISOString(),endsAt:row.endsAt?.toISOString()??null,status:row.status});
 // Por dónde llegaron las citas del período. Las que no lo indican se cuentan aparte, sin adivinar.
 const sources=new Map<BookingSource|null,number>();
 for(const row of sourceRows){const source=sourceOf(row);sources.set(source,(sources.get(source)??0)+row._count._all);}
 const data:OwnerOverview={sources:[...sources].map(([source,count])=>({source,count})).sort((a,b)=>b.count-a.count),metrics: { clients: { today: dayClients, week: weekClients, month: monthClients }, revenue: { today: dayRevenue, month: monthRevenue }, windows: Object.fromEntries(Object.entries(windows).map(([key, value]) => [key, { from: value.from, to: value.to }])) as OwnerOverview["metrics"]["windows"] },business,period:{from,to,timezone:'America/Costa_Rica'},previous:{today:yesterdayCount,clients:lastMonthClients,revenue:lastMonthRevenue},
 attention:{withoutHours:{total:withoutHours,names:withoutHoursNames.map(row=>row.name)},blocked},
 counts:{today:todayCount,upcoming,reservations,cancelled,pending,catalogs,services,clients:clients.length},
 todayAppointments:todayAppointments.map(view),
 appointments:appointments.map(view),
 nextDay:nextDay&&{date:nextDay.date,total:nextDay.total,appointments:nextDay.rows.map(view)},
 activity:activity.map(row=>({id:row.id,service:row.service.name,createdAt:row.createdAt.toISOString(),status:row.status})),
 subscription:subscription?JSON.parse(JSON.stringify(subscription)) as SubscriptionView:null,canAcceptBookings:eligible>0,
 automation:{autonomous,measured,unknown,percentage:measured?Math.round(autonomous/measured*1000)/10:null},
 unavailable:[{label:msg("Ingresos recibidos por tu negocio"),reason:msg("Virtual Buddy no registra los cobros de tus servicios.")},{label:msg("Ocupación"),reason:msg("Falta una capacidad publicada consolidada que permita calcular un porcentaje fiable.")},{label:msg("Reservas fuera de horario comercial"),reason:msg("No existe una instantánea del horario comercial al crear cada reserva.")},{label:msg("Tiempo ahorrado estimado"),reason:msg("No se ha validado un tiempo base de gestión manual; no se estima sin esa metodología.")}]};
 return Response.json(ApiResponse.success('Resumen del negocio.',data));
}); }
export const GET = apiEndpoint(handleGET, "owner/overview", "GET");
