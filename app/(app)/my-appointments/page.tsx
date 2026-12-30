import PageLayout from "@/app/components/layout/PageLayout";
import CalendarSubscription from "@/app/components/calendar/CalendarSubscription";
import AppointmentCalendar from "@/app/components/dashboard/AppointmentCalendar";

export default function MyAppointmentsPage() {
    return (
        <PageLayout>
            <AppointmentCalendar mode="personal" />
            <CalendarSubscription />
        </PageLayout>
    );
}
