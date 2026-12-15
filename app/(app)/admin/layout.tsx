import type { ReactNode } from 'react';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/app/lib/auth';
import { CommerceError, requireSuperAdmin } from '@/app/lib/commerce';
export const metadata = { title: 'Administración', robots: { index: false, follow: false } };
export default async function AdminLayout({children}:{children:ReactNode}) {
 // Esta protección corre en el servidor, antes de mostrar la pantalla de administración.
 const user=await getCurrentUser();
 if(!user)redirect('/login?intent=business');
 // Sin permiso mostramos 404. Un fallo de base de datos se propaga para no confundirlo con falta de permiso.
 try {await requireSuperAdmin(user.id);} catch(error) {if(error instanceof CommerceError&&error.status===403)notFound();throw error;}
 return children;
}
