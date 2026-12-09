import AppLayout from "@/app/components/layout/AppLayout";

/** One persistent navigation shell; route groups preserve all public URLs. */
export default function ApplicationLayout({ children }: { children: React.ReactNode }) {
    return <AppLayout>{children}</AppLayout>;
}
