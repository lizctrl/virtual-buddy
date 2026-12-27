import type { ReactNode } from "react";

export default function AuthCard({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
    return <main className="flex min-h-screen items-center justify-center bg-[#f5f4fb] p-4 text-slate-900">
        <div className="w-full max-w-md min-w-0 rounded-xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-8">
            <h1 className="text-2xl font-bold">{title}</h1>
            <p className="mt-1 mb-6 text-sm text-slate-600">{intro}</p>
            {children}
        </div>
    </main>;
}
