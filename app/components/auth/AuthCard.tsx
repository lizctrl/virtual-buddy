import type { ReactNode } from "react";
import Link from "next/link";
import Brand from "@/app/components/ui/Brand";

export default function AuthCard({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
    return <main className="flex min-h-screen items-center justify-center bg-canvas p-4 text-neutral-900">
        <div className="w-full max-w-md min-w-0 auth-surface rounded-xl border border-brand-100 bg-white p-5 shadow-sm sm:p-8">
            <Link href="/" className="mb-6 inline-flex min-h-11 items-center gap-2 text-lg font-bold text-brand-deep"><Brand /></Link>
            <h1 className="text-2xl font-bold">{title}</h1>
            <p className="mt-1 mb-6 text-sm text-neutral-600">{intro}</p>
            {children}
        </div>
    </main>;
}
