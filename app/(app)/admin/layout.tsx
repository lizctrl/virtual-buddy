import type { ReactNode } from 'react';
import { notFound, redirect } from 'next/navigation';
import { getCurrentUser } from '@/app/lib/auth';
import { CommerceError, requireSuperAdmin } from '@/app/lib/commerce';
export const metadata = { title: 'Administración', robots: { index: false, follow: false } };
export default async function AdminLayout({children}:{children:ReactNode}) {
 const user=await getCurrentUser();
 if(!user)redirect('/login?intent=business');
 try {await requireSuperAdmin(user.id);} catch(error) {if(error instanceof CommerceError&&error.status===403)notFound();throw error;}
 return children;
}
