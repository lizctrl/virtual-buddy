import type { Metadata } from "next";
import HelpCenter from "@/app/components/help/HelpCenter";

export const metadata: Metadata = {
    title: "Centro de ayuda",
    description: "Respuestas sobre reservas, citas, sesiones grupales y gestión de negocios en Virtual Buddy.",
    alternates: { canonical: "/help" }
};

export default function HelpPage() { return <HelpCenter />; }
