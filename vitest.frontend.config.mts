import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** Frontend checks never prepare, mutate or connect to a database. */
export default defineConfig({
    resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
    test: {
        environment: "node",
        include: ["tests/**/*.test.ts"],
        exclude: ["tests/backend-sprint.test.ts", "tests/isolation.test.ts", "tests/production-security.test.ts", "tests/api-input-fuzz.test.ts", "tests/commercial.test.ts"],
    },
});
