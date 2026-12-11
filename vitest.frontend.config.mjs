import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** Presentation/navigation regressions: no database setup, truncation or secrets. */
export default defineConfig({
    resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
    test: {
        environment: "node",
        include: [
            "tests/calendar-validation.test.ts",
            "tests/public-recovery.test.ts",
            "tests/api-client-messages.test.ts",
            "tests/personal-calendar-filters.test.ts",
            "tests/appointment-ics.test.ts",
            "tests/landing.test.ts",
            "tests/help.test.ts",
            "tests/client-feedback.test.ts",
            "tests/booking-qr.test.ts",
            "tests/owner-feedback.test.ts",
            "tests/business-selection.test.ts",
            "tests/frontend-ui.test.ts",
            "tests/group-session-form.test.ts",
            "tests/booking-auth-context.test.ts",
            "tests/calendar-components.test.ts",
            "tests/public-share.test.ts",
            "tests/personal-appointment-navigation.test.ts",
            "tests/directory.test.ts",
            "tests/accessibility.test.ts",
            "tests/weekly-schedule-form.test.ts",
            "tests/dated-schedule-form.test.ts",
            "tests/schedule-block-form.test.ts"
        ]
    }
});
