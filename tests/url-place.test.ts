// @vitest-environment jsdom
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useUrlPlace, writePlace } from "@/app/lib/url-place";

const sections = { home: "inicio", agenda: "agenda" };
function Probe() {
    const [section, setSection] = useUrlPlace<"home" | "agenda">("seccion", sections, "home");
    const [day, setDay] = useUrlPlace<string>("dia", "day", "2099-01-01");
    const [loose, setLoose] = useUrlPlace<"home" | "agenda">(null, sections, "home");
    return createElement("div", null,
        createElement("p", null, `${section} ${day} ${loose}`),
        createElement("button", { onClick: () => setSection("agenda") }, "agenda"),
        createElement("button", { onClick: () => setSection("home") }, "home"),
        createElement("button", { onClick: () => setDay("2099-02-03") }, "day"),
        createElement("button", { onClick: () => setLoose("agenda") }, "loose"));
}
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
/** Refrescar: la página se monta de nuevo con la misma dirección. */
const refresh = () => { cleanup(); render(createElement(Probe)); };

describe("place kept in the address", () => {
    beforeEach(() => window.history.replaceState(null, "", "/dashboard"));
    afterEach(cleanup);

    it("survives a refresh without adding history entries, and never writes the default", () => {
        render(createElement(Probe));
        const entries = window.history.length;
        press("agenda"); press("day"); press("loose");
        expect(window.location.search).toBe("?seccion=agenda&dia=2099-02-03");
        expect(window.history.length).toBe(entries);
        refresh();
        // The value without a name is local and starts over.
        expect(screen.getByText("agenda 2099-02-03 home")).toBeTruthy();
        press("home");
        expect(window.location.search).toBe("?dia=2099-02-03");
        writePlace({ dia: null });
        expect(window.location.href).not.toContain("?");
    });
    it.each(["?seccion=otra&dia=2099-02-31", "?seccion=home&dia=hoy", "?seccion=&dia=<b>"])("ignores an unknown address value: %s", search => {
        window.history.replaceState(null, "", "/dashboard" + search);
        render(createElement(Probe));
        expect(screen.getByText("home 2099-01-01 home")).toBeTruthy();
    });
    it("renders the default on the server, so hydration matches", () => {
        window.history.replaceState(null, "", "/dashboard?seccion=agenda");
        expect(renderToString(createElement(Probe))).toContain("home 2099-01-01 home");
    });
});
