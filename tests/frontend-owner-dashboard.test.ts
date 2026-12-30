// @vitest-environment jsdom
import { createElement } from 'react';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import OwnerHome from '@/app/components/dashboard/OwnerHome';
import { statisticsPeriods } from '@/app/components/dashboard/OwnerStatistics';
import BusinessActivation from '@/app/components/dashboard/BusinessActivation';
import { apiGet, apiPost } from '@/app/lib/api/client';
import type { OwnerInsights } from '@/app/lib/owner-insights-types';
import type { OwnerOverview } from '@/app/lib/owner-overview-types';
vi.mock('@/app/lib/api/client',()=>({apiGet:vi.fn(),apiPost:vi.fn(),apiPut:vi.fn()}));
const data:OwnerOverview={metrics:{clients:{today:2,week:4,month:12},revenue:{today:{totals:[{currency:"CRC",amount:"15000"},{currency:"USD",amount:"25.50"}],bookings:3,missingPrices:1},month:{totals:[],bookings:2,missingPrices:2}},windows:{today:{from:"2026-12-15",to:"2026-12-16"},week:{from:"2026-12-14",to:"2026-12-21"},month:{from:"2026-12-01",to:"2027-01-01"}}},business:{id:7,name:'Estudio QA',pilotAccess:true},period:{from:'2026-12-01',to:'2026-12-16',timezone:'America/Costa_Rica'},sources:[{source:'WHATSAPP',count:4},{source:'VIRTUAL_BUDDY',count:2},{source:null,count:315}],previous:{today:0,clients:0,revenue:{totals:[],bookings:0,missingPrices:0}},attention:{withoutHours:{total:0,names:[]},blocked:0},counts:{today:2,upcoming:3,reservations:321,cancelled:1,pending:0,catalogs:2,services:3,clients:120},appointments:[],todayAppointments:[],nextDay:null,activity:[],subscription:null,canAcceptBookings:true,automation:{autonomous:2,measured:3,unknown:20,percentage:66.7},unavailable:[{label:'Ingresos estimados de servicios',reason:'No hay precios ni moneda.'}]};
const ok=(value:unknown)=>({ok:true as const,data:value,message:'Correcto'});
const insights:OwnerInsights={period:{from:'2026-12-01',to:'2027-01-01'},freeTime:[['2026-12-15',0],['2026-12-16',90],['2026-12-17',480],['2026-12-18',30],['2026-12-19',0],['2026-12-20',0],['2026-12-21',60]].map(([date,minutes])=>({date:String(date),minutes:Number(minutes)})),
 awayClients:{total:7,rows:[{id:'account-5',name:'Ana Mora',lastVisit:'2026-09-01T03:00:00Z',service:'Corte'}]},cancellations:{total:40,cancelled:5,percentage:12.5,previous:{total:0,cancelled:0,percentage:null},previousDays:31},
 services:[{currency:'CRC',total:6,rows:[{id:1,name:'Color',bookings:3,amount:'90000'},{id:2,name:'Peinado',bookings:1,amount:'0'}]},{currency:'USD',total:1,rows:[{id:1,name:'Color',bookings:1,amount:'25.5'}]}]};
const byUrl=async(url:string)=>ok(url.includes('/insights?')?insights:data) as never;
beforeEach(()=>{vi.clearAllMocks();vi.mocked(apiGet).mockReset().mockImplementation(byUrl);vi.mocked(apiPost).mockResolvedValue(ok({id:10}));});
afterEach(cleanup);
describe('Owner P0 dashboards with simulated transport',()=>{
 it('shows server totals beyond 100 and transparent automation coverage',async()=>{
  render(createElement(OwnerHome,{businessId:7,section:'statistics'}));
  await screen.findByText('321');expect(screen.getByText('66.7%')).toBeTruthy();expect(screen.getByRole('list',{name:'Por dónde llegaron'}).textContent).toBe('WhatsApp4Virtual Buddy2Sin origen indicado315');expect(screen.getByText('Sin contar 20 antiguas')).toBeTruthy();expect(screen.getByText('No hay precios ni moneda.')).toBeTruthy();
 });
 it('keeps an expired subscription distinct from a live one and preserves the support action',async()=>{
  vi.mocked(apiGet).mockResolvedValue(ok({...data,business:{...data.business,pilotAccess:false},canAcceptBookings:false,subscription:{id:1,businessId:7,planId:2,amount:'100.00',currency:'CRC',intervalMonths:1,status:'ACTIVE',periodStart:'2026-01-01T06:00:00Z',periodEnd:'2026-02-01T06:00:00Z'}}));
  render(createElement(OwnerHome,{businessId:7,section:'subscription'}));
  await screen.findByText(/No se admiten nuevas reservas/);expect(screen.getByRole('heading',{name:'Vencida'})).toBeTruthy();expect(screen.getByRole('link',{name:'Contactar con soporte'}).getAttribute('href')).toBe('/help');
 });
 it('shows the pilot state once, in the subscription section',async()=>{
  render(createElement(OwnerHome,{businessId:7,section:'subscription'}));
  expect(await screen.findByRole('heading',{name:'En etapa de prueba'})).toBeTruthy();
 });
 it('offers editable date filters after an API range error',async()=>{
  vi.mocked(apiGet).mockResolvedValueOnce({ok:false,status:400,message:'Rango inválido',code:null,data:null});
  render(createElement(OwnerHome,{businessId:7,section:'statistics'}));
  await screen.findByText('Rango inválido');expect(screen.queryByLabelText('Desde')).toBeNull();await userEvent.click(screen.getByRole('button',{name:'Otras fechas'}));expect(screen.getByLabelText('Desde')).toBeTruthy();await userEvent.click(screen.getByRole('button',{name:'Reintentar'}));await screen.findByText('321');
 });
 it('requests activation without creating a business or granting itself permissions',async()=>{
  vi.mocked(apiGet).mockResolvedValue(ok({capabilities:{superAdmin:false,owner:false,authorizedBusinessIds:[]},requests:[]}));
  render(createElement(BusinessActivation));await waitFor(()=>expect(apiGet).toHaveBeenCalled());
  await userEvent.type(screen.getByLabelText('Nombre del negocio'),'Estudio nuevo QA');await userEvent.type(screen.getByLabelText('Descripción'),'Prueba de solicitud');await userEvent.click(screen.getByRole('button',{name:'Enviar solicitud'}));
  await screen.findByText(/Solicitud enviada/);expect(apiPost).toHaveBeenCalledExactlyOnceWith('/api/v1/commerce',expect.objectContaining({name:'Estudio nuevo QA'}));expect(vi.mocked(apiPost).mock.calls.some(([url])=>url==='/api/v1/business')).toBe(false);
 });
});

it('shows unique clients for each current period and separate estimated currencies without implying collection',async()=>{
 render(createElement(OwnerHome,{businessId:7,section:'statistics'}));
 const clients=await screen.findByRole('region',{name:'Clientes con cita'}), income=screen.getByRole('region',{name:'Ingresos estimados'});
 const value=(region:HTMLElement,label:string|RegExp)=>within(region).getByText(label,{selector:'dt'}).nextElementSibling?.textContent;
 expect([value(clients,'Hoy'),value(clients,'Esta semana'),value(clients,'Este mes')]).toEqual(['2','4','12']);
 expect(within(income).getByText(/^₡/)).toBeTruthy(); expect(within(income).getByText(/^USD /)).toBeTruthy();
 expect(within(income).getByText('Falta el precio de 1 cita')).toBeTruthy();
 expect(within(income).getByText('Faltan los precios de 2 citas')).toBeTruthy();
 expect(within(income).getByText('Sin precios registrados')).toBeTruthy();
 expect(screen.getByText(/no dinero cobrado ni ganancia neta/)).toBeTruthy();
});

describe('statistics period',()=>{
 it('uses whole weeks and months in Costa Rica, across a year change',()=>{
  expect(statisticsPeriods(new Date('2027-01-01T05:30:00Z'))).toEqual([
   {label:'Esta semana',from:'2026-12-28',until:'2027-01-03'},{label:'Este mes',from:'2026-12-01',until:'2026-12-31'},{label:'Mes pasado',from:'2026-11-01',until:'2026-11-30'}]);
  expect(statisticsPeriods(new Date('2027-01-15T18:00:00Z'))[2]).toEqual({label:'Mes pasado',from:'2026-12-01',until:'2026-12-31'});
 });
 it('keeps the current figures while another period loads and never shows the old period under the new dates',async()=>{
  render(createElement(OwnerHome,{businessId:7,section:'statistics'}));
  await screen.findByText('321');
  let answer!:(value:unknown)=>void;
  vi.mocked(apiGet).mockImplementationOnce(()=>new Promise(resolve=>{answer=resolve as typeof answer;}));
  await userEvent.click(screen.getByRole('button',{name:'Mes pasado'}));
  expect(screen.getByRole('button',{name:'Mes pasado'}).getAttribute('aria-pressed')).toBe('true');
  expect(screen.queryByText('321')).toBeNull(); expect(screen.getByRole('region',{name:'Clientes con cita'})).toBeTruthy();
  const last=statisticsPeriods()[2], next=new Date(Date.parse(last.until)+86400000).toISOString().slice(0,10);
  expect(vi.mocked(apiGet).mock.lastCall?.[0]).toContain(`from=${last.from}&to=${next}`);
  await act(async()=>answer(ok({...data,counts:{...data.counts,reservations:45}})));
  expect(screen.getByText('45')).toBeTruthy();
 });
});

describe('decision figures',()=>{
 const open=()=>render(createElement(OwnerHome,{businessId:7,section:'statistics'}));
 it('shows free time, clients to recover, cancellations and what each service brings in',async()=>{
  open();
  const free=await screen.findByRole('region',{name:'Horas libres'}), away=screen.getByRole('region',{name:'Clientes que no han vuelto'});
  expect(within(free).getByText('11 h')).toBeTruthy(); expect(within(free).getByText('jueves')).toBeTruthy(); expect(within(free).getByText('1 h 30 min')).toBeTruthy(); expect(within(free).getAllByText('Nada libre')).toHaveLength(3);
  expect(within(away).getByText('7')).toBeTruthy(); expect(within(away).getByText('Ana Mora')).toBeTruthy(); expect(within(away).getByText('31 de agosto de 2026')).toBeTruthy(); expect(within(away).getByText('Y 6 más.')).toBeTruthy();
  const period=screen.getByRole('region',{name:'Resultados del período'});
  expect(within(period).getByText('12,5%')).toBeTruthy(); expect(within(period).queryByText(/días anteriores/)).toBeNull();
  expect(within(period).getByText('₡90 000')).toBeTruthy(); expect(within(period).getByText('Dólares')).toBeTruthy(); expect(within(period).getByText('Se muestran los 2 primeros de 6.')).toBeTruthy();
 });
 it('explains a failure and retries only these figures',async()=>{
  let fail=true;
  vi.mocked(apiGet).mockImplementation(async url=>url.includes('/insights?')&&fail?{ok:false,status:503,message:'Sin servicio',code:null,data:null} as never:byUrl(url));
  open(); await screen.findByText('321');
  expect((await screen.findAllByText('Sin servicio'))).toHaveLength(2); fail=false; vi.mocked(apiGet).mockClear();
  await userEvent.click(screen.getAllByRole('button',{name:'Reintentar'})[0]);
  await screen.findByText('Ana Mora'); expect(vi.mocked(apiGet).mock.calls.every(([url])=>url.includes('/insights?'))).toBe(true);
 });
 it('says so when there is nothing to fill or recover',async()=>{
  const empty={...insights,freeTime:insights.freeTime.map(day=>({...day,minutes:0})),awayClients:{total:0,rows:[]},services:[]};
  vi.mocked(apiGet).mockImplementation(async url=>ok(url.includes('/insights?')?{...insights,freeTime:insights.freeTime.map((day,index)=>({...day,minutes:index<2?60:0}))}:data) as never);
  open(); await screen.findByText('martes y miércoles'); cleanup();
  vi.mocked(apiGet).mockImplementation(async url=>ok(url.includes('/insights?')?empty:data) as never);
  open(); await screen.findByText(/No quedan horas libres/); expect(screen.getByText(/clientes por recuperar en/)).toBeTruthy(); expect(screen.getByText(/No hay citas confirmadas con precio/)).toBeTruthy();
 });
});
