// @vitest-environment jsdom
import { createElement } from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import OwnerHome from '@/app/components/dashboard/OwnerHome';
import BusinessActivation from '@/app/components/dashboard/BusinessActivation';
import { apiGet, apiPost } from '@/app/lib/api/client';
import type { OwnerOverview } from '@/app/lib/owner-overview-types';
vi.mock('@/app/lib/api/client',()=>({apiGet:vi.fn(),apiPost:vi.fn()}));
const data:OwnerOverview={business:{id:7,name:'Estudio QA',pilotAccess:true},period:{from:'2026-12-01',to:'2026-12-16',timezone:'America/Costa_Rica'},counts:{today:2,upcoming:3,reservations:321,cancelled:1,catalogs:2,services:3,clients:120},appointments:[],todayAppointments:[],activity:[],subscription:null,canAcceptBookings:true,automation:{autonomous:2,measured:3,unknown:20,percentage:66.7},unavailable:[{label:'Ingresos estimados de servicios',reason:'No hay precios ni moneda.'}]};
const ok=(value:unknown)=>({ok:true as const,data:value,message:'Correcto'});
beforeEach(()=>{vi.clearAllMocks();vi.mocked(apiGet).mockResolvedValue(ok(data));vi.mocked(apiPost).mockResolvedValue(ok({id:10}));});
afterEach(cleanup);
describe('Owner P0 dashboards with simulated transport',()=>{
 it('shows server totals beyond 100 and transparent automation coverage',async()=>{
  render(createElement(OwnerHome,{businessId:7,name:'Lizbeth',onAction:vi.fn()}));
  await screen.findByText('321');expect(screen.getByText('66.7%')).toBeTruthy();expect(screen.getByText('20')).toBeTruthy();expect(screen.getByText('No hay precios ni moneda.')).toBeTruthy();expect(screen.getByText('Piloto acompañado')).toBeTruthy();
 });
 it('keeps an expired subscription distinct from a live one and preserves the support action',async()=>{
  vi.mocked(apiGet).mockResolvedValue(ok({...data,business:{...data.business,pilotAccess:false},canAcceptBookings:false,subscription:{id:1,businessId:7,planId:2,amount:'100.00',currency:'CRC',intervalMonths:1,status:'ACTIVE',periodStart:'2026-01-01T06:00:00Z',periodEnd:'2026-02-01T06:00:00Z'}}));
  render(createElement(OwnerHome,{businessId:7,name:'Lizbeth',section:'subscription',onAction:vi.fn()}));
  await screen.findByText(/No se admiten nuevas reservas/);expect(screen.getByRole('heading',{name:'Vencida'})).toBeTruthy();expect(screen.getByRole('link',{name:'Contactar con soporte'}).getAttribute('href')).toBe('/help');
 });
 it('offers editable date filters after an API range error',async()=>{
  vi.mocked(apiGet).mockResolvedValueOnce({ok:false,status:400,message:'Rango inválido',code:null,data:null});
  render(createElement(OwnerHome,{businessId:7,name:'Lizbeth',onAction:vi.fn()}));
  await screen.findByText('Rango inválido');expect(screen.getByLabelText('Desde')).toBeTruthy();await userEvent.click(screen.getByRole('button',{name:'Reintentar'}));await screen.findByText('321');
 });
 it('requests activation without creating a business or granting itself permissions',async()=>{
  vi.mocked(apiGet).mockResolvedValue(ok({capabilities:{superAdmin:false,owner:false,authorizedBusinessIds:[]},requests:[]}));
  render(createElement(BusinessActivation));await waitFor(()=>expect(apiGet).toHaveBeenCalled());
  await userEvent.type(screen.getByLabelText('Nombre del negocio'),'Estudio nuevo QA');await userEvent.type(screen.getByLabelText('Descripción'),'Prueba de solicitud');await userEvent.click(screen.getByRole('button',{name:'Enviar solicitud'}));
  await screen.findByText(/Solicitud enviada/);expect(apiPost).toHaveBeenCalledExactlyOnceWith('/api/v1/commerce',expect.objectContaining({name:'Estudio nuevo QA'}));expect(vi.mocked(apiPost).mock.calls.some(([url])=>url==='/api/v1/business')).toBe(false);
 });
});
