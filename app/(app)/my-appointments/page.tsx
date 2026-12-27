import CalendarSubscription from "@/app/components/calendar/CalendarSubscription";
import AppointmentCalendar from "@/app/components/dashboard/AppointmentCalendar";

export default function MyAppointmentsPage() {
    return (
        <>
            <AppointmentCalendar mode="personal" />
            <CalendarSubscription />
        </>
    );
}
