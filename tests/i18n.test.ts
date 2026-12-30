import { readdirSync, readFileSync } from "node:fs";
import ts from "typescript";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dateFormat, setLanguage, t } from "@/app/lib/i18n";
import { en } from "@/app/lib/i18n/en";
import { inLocale, preferredLocale } from "@/app/lib/i18n/server";
import { helpArticles, helpSupport, searchHelp } from "@/app/lib/help";
import { formatServiceMoney } from "@/app/lib/service-pricing";
import { apiErrorMessage } from "@/app/lib/api/error-messages";
import { blockText } from "@/app/components/dashboard/schedule-block-form";

const request = vi.hoisted(() => ({ cookie: undefined as string | undefined, accept: "" }));
vi.mock("next/headers", () => ({
    cookies: async () => ({ get: () => request.cookie === undefined ? undefined : { value: request.cookie } }),
    headers: async () => ({ get: () => request.accept })
}));

const spanish = { locale: "es" as const, messages: {} }, english = { locale: "en" as const, messages: en };
beforeEach(() => setLanguage(spanish));
afterEach(() => setLanguage(spanish));

const keys = new Set<string>(), dynamic: string[] = [], tooEarly: string[] = [];
for (const file of readdirSync("app", { recursive: true, encoding: "utf8" }).filter(file => /\.tsx?$/.test(file) && !file.includes("lib/i18n")).map(file => `app/${file}`)) {
    const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const visit = (node: ts.Node, inside: boolean) => {
        if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && ["t", "msg"].includes(node.expression.text) && node.arguments.length) {
            const [text] = node.arguments, place = `${file}:${source.getLineAndCharacterOfPosition(node.pos).line + 1}`;
            if (ts.isStringLiteralLike(text)) keys.add(text.text);
            else if (ts.isTemplateExpression(text) || ts.isBinaryExpression(text)) dynamic.push(place);
            if (node.expression.text === "t" && !inside) tooEarly.push(place);
        }
        ts.forEachChild(node, child => visit(child, inside || ts.isFunctionLike(node)));
    };
    visit(source, false);
}

describe("translations", () => {
    const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

    it("finds the marked texts", () => expect(keys.size).toBeGreaterThan(900));
    it("every marked text has English", () => expect([...keys].filter(key => !en[key])).toEqual([]));
    it("English keeps every value of the original", () =>
        expect(Object.keys(en).filter(key => placeholders(key).join() !== placeholders(en[key]).join())).toEqual([]));
    it("texts are whole and never built from pieces", () => expect(dynamic).toEqual([]));
    it("no text is translated while a module loads, before the language is known", () => expect(tooEarly).toEqual([]));

    it("fills values, hides the note after || and falls back to Spanish", () => {
        expect(t("Paso {step} de 2", { step: 1 })).toBe("Paso 1 de 2");
        expect(t("Mañana||parte del día")).toBe("Mañana");
        setLanguage(english);
        expect(t("Paso {step} de 2", { step: 1 })).toBe("Step 1 of 2");
        expect(t("Mañana||parte del día")).toBe("Morning");
        expect(t("Mañana")).toBe("Tomorrow");
        expect(t("Texto sin traducir {n}", { n: 2 })).toBe("Texto sin traducir 2");
    });
});

describe("text for another reader", () => {
    it("uses their language only while it writes, even if it fails", () => {
        expect(inLocale("en", () => t("Mis citas"))).toBe("My appointments");
        expect(t("Mis citas")).toBe("Mis citas");
        expect(() => inLocale("en", (): string => { throw new Error("x"); })).toThrow("x");
        expect(t("Mis citas")).toBe("Mis citas");
        setLanguage(english);
        expect(inLocale("es", () => t("Mis citas"))).toBe("Mis citas");
    });
});

describe("help in English", () => {
    it("finds answers with English words and names the English buttons", () => {
        setLanguage(english);
        const first = (query: string) => searchHelp(query)[0]?.id;
        expect(first("how do I cancel my appointment")).toBe("cancelaciones");
        expect(first("changing my password")).toBe("contrasena");
        expect(first("vacation")).toBe("bloqueos");
        expect(first("prices")).toBe("precios");
        expect(first("lunch")).toBe("descansos");
        expect(decodeURIComponent(helpSupport.whatsappUrl)).toContain("Hi, I need help");
        // Every quoted button exists with that same name.
        const names = new Set(Object.values(en)), quoted = helpArticles.flatMap(article => [article.answer, ...article.steps ?? [], article.note ?? ""]).flatMap(text => [...text.matchAll(/“([^”]+)”/g)].map(match => match[1]));
        expect(quoted.length).toBeGreaterThan(20);
        expect(quoted.filter(name => !names.has(name) && name !== "Haircuts")).toEqual([]);
        expect(helpArticles.flatMap(article => [article.title, article.answer, ...article.steps ?? [], article.note ?? "", article.route?.label ?? ""]).filter(text => /[¿¡«ñ]/.test(text))).toEqual([]);
    });
});

describe("dates, money and errors", () => {
    const start = new Date("2026-12-07T15:00:00Z"), end = new Date("2026-12-07T19:30:00Z");

    it("one stored format follows the language and keeps Costa Rica time", () => {
        const format = dateFormat({ weekday: "long", hour: "numeric", timeZone: "America/Costa_Rica" });
        expect(format.format(start)).toMatch(/lunes.*9 a/);
        setLanguage(english);
        expect(format.format(start)).toMatch(/Monday.*9\sAM/);
    });

    it("money keeps its thousands and its currency", () => {
        const spanishMoney = formatServiceMoney("12000", "CRC");
        setLanguage(english);
        const englishMoney = formatServiceMoney("12000", "CRC");
        expect(englishMoney).toContain("12,000");
        expect(spanishMoney.replace(/\D/g, "").slice(0, 5)).toBe("12000");
        expect(formatServiceMoney("12.5", "USD")).toContain("12.5");
    });

    it("blocks and server errors read as whole English sentences", () => {
        setLanguage(english);
        expect(blockText(start, end)).toMatch(/^Monday, December 7(, 2026)?, 9.* to 1:30/);
        expect(apiErrorMessage(400, null, "Revisa el campo dueDate.")).toBe("Check this field: appointment date and time.");
        expect(apiErrorMessage(409, null, "El 2026-12-07 se cruza con otro turno personalizado, bloqueo o reserva.")).toBe("2026-12-07 overlaps with another custom time, block or booking.");
        expect(apiErrorMessage(500, null, "SELECT * FROM users")).toBe("We couldn’t complete the operation. Try again later.");
    });
});

it.each([
    ["en", "es-CR", "en"], ["es", "en-US,en;q=0.9", "es"], ["fr", "en", "en"],
    [undefined, "en-US,en;q=0.9,es;q=0.8", "en"], [undefined, "es-CR,es;q=0.9,en;q=0.8", "es"], [undefined, "fr-FR,fr;q=0.9,en;q=0.5", "en"], [undefined, "fr", "es"], [undefined, "", "es"]
])("cookie %s and browser %s open in %s", async (cookie, accept, expected) => {
    Object.assign(request, { cookie, accept });
    expect(await preferredLocale()).toBe(expected);
});
