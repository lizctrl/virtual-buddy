import { describe, expect, it } from "vitest";
import { greetingAt } from "@/app/components/dashboard/home/DashboardWelcomeBanner";
import { weekOccupancy } from "@/app/components/dashboard/home/occupancy";
import { parseCover } from "@/app/lib/business-cover";
import { imageType } from "@/app/lib/business-image";
import { accentTokens, contrast } from "@/app/lib/dashboard-accent";
import { accents, applyLayout, defaultDashboard, moveItem, packWidgets, readDashboard, widgetIds, widgetRules, type WidgetId, type WidgetSize } from "@/app/lib/dashboard-layout";
import { visibleArea } from "@/app/lib/image-file";

describe("dashboard settings", () => {
    it("round-trips the default and rejects anything the page does not offer", () => {
        const base = defaultDashboard();
        expect(readDashboard(JSON.parse(JSON.stringify(base)), true)).toEqual(base);
        const first = base.widgets[0];
        for (const change of [{ layout: "toString" }, { accent: "red" }, { accent: "#12345" }, { accent: "constructor" }, { widgets: null }, { widgets: [first, first] },
            { widgets: [{ ...first, id: "__proto__" }] }, { widgets: [{ ...first, size: "full" }] }, { widgets: [{ ...first, visible: 1 }] }, { actions: [{ id: "pay", visible: true }] }])
            expect(readDashboard({ ...base, ...change }, true), JSON.stringify(change)).toBeNull();
        expect(readDashboard(null, true)).toBeNull();
    });
    it("drops what no longer exists and leaves a widget added later hidden", () => {
        const read = readDashboard({ layout: "old", accent: "#ABCDEF", widgets: [{ id: "gone", visible: true, size: "small" }, { id: "link", visible: true, size: "small" }], actions: "x" })!;
        expect(read.layout).toBe("standard"); expect(read.accent).toBe("#abcdef");
        expect(read.widgets[0]).toEqual({ id: "link", visible: true, size: "medium" });
        expect(read.widgets.slice(1).every(widget => !widget.visible)).toBe(true);
        expect(read.widgets.map(widget => widget.id).sort()).toEqual([...widgetIds].sort());
        expect(readDashboard(undefined)).toEqual(defaultDashboard());
    });
    it("a distribution reorders and resizes without showing hidden widgets", () => {
        const base = defaultDashboard();
        const hidden = { ...base, widgets: base.widgets.map(widget => widget.id === "agenda" ? { ...widget, visible: false, size: "full" as const } : widget) };
        const focused = applyLayout(hidden, "focused");
        expect(focused.widgets.slice(0, 3).map(widget => widget.id)).toEqual(["agenda", "attention", "actions"]);
        expect(focused.widgets.find(widget => widget.id === "agenda")).toEqual({ id: "agenda", visible: false, size: "large" });
    });
    it("moves by step or to another item and stops at the edges", () => {
        const items = ["a", "b", "c"].map(id => ({ id }));
        const order = (id: string, target: string | number) => moveItem(items, id, target).map(item => item.id).join("");
        expect([order("a", 1), order("a", "c"), order("c", "a"), order("a", -1), order("c", 1), order("x", "a")]).toEqual(["bac", "bca", "cab", "abc", "abc", "abc"]);
    });
});

describe("grid without gaps", () => {
    const check = (widgets: { id: WidgetId; size: WidgetSize }[]) => {
        const placed = packWidgets(widgets);
        let used = 0, midUsed = 0, column = 0;
        for (const { id } of widgets) {
            const { span, mid, wide } = placed.get(id)!;
            expect(span).toBeGreaterThan(0);
            used += span;
            expect(used).toBeLessThanOrEqual(12);
            if (used === 12) used = 0;
            midUsed = (midUsed + mid) % 12;
            if (wide) expect(column).toBe(0); else column = 1 - column;
        }
        expect([used, midUsed, column]).toEqual([0, 0, 0]);
        return widgets.map(({ id }) => placed.get(id)!.span);
    };
    it("fills every row for every combination of visible widgets", () => {
        const all = defaultDashboard().widgets;
        for (let mask = 1; mask < 2 ** all.length; mask++) check(all.filter((_, index) => mask & 2 ** index));
        for (const sizeIndex of [1, 2]) for (let mask = 1; mask < 2 ** all.length; mask += 7)
            check(all.filter((_, index) => mask & 2 ** index).map(({ id }) => { const sizes = widgetRules[id].sizes; return { id, size: sizes[sizeIndex % sizes.length] }; }));
    });
    it("seats a lone figure beside its neighbours instead of stretching it across the page", () => {
        expect(check([{ id: "agenda", size: "large" }, { id: "attention", size: "medium" }, { id: "today", size: "small" }])).toEqual([6, 4, 2]);
        expect(check([{ id: "agenda", size: "full" }, { id: "today", size: "small" }])).toEqual([12, 12]);
    });
    it("keeps the four figures and the 7/5 pairs of the reference", () => {
        expect(check(defaultDashboard().widgets.filter(widget => widget.visible))).toEqual([3, 3, 3, 3, 7, 5, 7, 5, 12]);
        expect(check(defaultDashboard().widgets.slice(0, 5))).toEqual([4, 4, 4, 6, 6]);
    });
});

it("every accent, even a pale one, keeps white text and soft backgrounds readable", () => {
    for (const color of [...Object.keys(accents), "#ffff00", "#ffffff", "#000000", "#9ad1ff"]) {
        const { brand, strong, soft } = accentTokens(color);
        expect(contrast(brand, "#ffffff"), color).toBeGreaterThanOrEqual(4.5);
        expect(contrast(strong, soft), color).toBeGreaterThanOrEqual(4.5);
        const night = accentTokens(color, true);
        for (const under of ["#142b35", "#1b3540", "#071920"]) expect(contrast(night.brand, under), color).toBeGreaterThanOrEqual(4.5);
        expect(contrast(night.strong, night.soft), color).toBeGreaterThanOrEqual(4.5);
    }
    for (const accent of Object.values(accents)) expect(accentTokens(accent.hex).brand).toBe(accent.hex.toLowerCase());
});

it("greets by the hour of the device", () => {
    expect([0, 4, 5, 11, 12, 18, 19, 23].map(greetingAt)).toEqual(["Buenas noches", "Buenas noches", "Buenos días", "Buenos días", "Buenas tardes", "Buenas tardes", "Buenas noches", "Buenas noches"]);
});

describe("images", () => {
    it("recognizes the format by content", () => {
        const bytes = (...start: number[]) => { const data = new Uint8Array(40); data.set(start); return data; };
        const text = (value: string) => [...value].map(char => char.charCodeAt(0));
        expect(imageType(bytes(0x89, 0x50, 0x4e, 0x47, 13, 10, 0x1a, 10))).toBe("image/png");
        expect(imageType(bytes(0xff, 0xd8, 0xff))).toBe("image/jpeg");
        expect(imageType(bytes(...text("RIFF"), 0, 0, 0, 0, ...text("WEBP")))).toBe("image/webp");
        for (const other of ["<svg xmlns=", "GIF89a", "<html>", "RIFF    WAVE"]) expect(imageType(bytes(...text(other)))).toBeNull();
        expect(imageType(new Uint8Array([0xff, 0xd8, 0xff]))).toBeNull();
    });
    it("crops the part chosen in the preview", () => {
        expect(visibleArea(400, 200, 1, { x: 50, y: 50, zoom: 100 })).toEqual({ width: 200, height: 200, left: 100, top: 0 });
        expect(visibleArea(400, 200, 1, { x: 100, y: 100, zoom: 200 })).toEqual({ width: 100, height: 100, left: 300, top: 100 });
    });
    it("accepts only listed backgrounds and whole positions in range", () => {
        expect(parseCover({ bannerStyle: "waves", bannerX: 0, bannerY: 100, bannerZoom: 300 })).toEqual({ bannerStyle: "waves", bannerX: 0, bannerY: 100, bannerZoom: 300 });
        for (const body of [{ bannerStyle: "url(x)" }, { bannerX: 101 }, { bannerY: -1 }, { bannerZoom: 99 }, { bannerX: 1.5 }, { bannerX: "5" }]) expect(parseCover(body), JSON.stringify(body)).toBeNull();
    });
});

it("counts occupied time once and never above the time open", () => {
    const venue = { id: 1, name: "Sala", state: true };
    const openings = { venues: [venue], entries: [], dated: [], weekly: [{ id: 1, weekDay: "Friday", startTime: "09:00", endTime: "13:00", venueId: 1, managed: true, service: { id: 2, name: "Corte" } }] } as unknown as Parameters<typeof weekOccupancy>[1];
    const visit = (from: string, to: string | null, status = "confirmed") => ({ status, dueDate: `2027-01-01T${from}:00-06:00`, endsAt: to && `2027-01-01T${to}:00-06:00` });
    const day = (rows: ReturnType<typeof visit>[]) => weekOccupancy(["2027-01-01"], openings, [], rows as never, "2027-01-01")[0];
    expect(day([])).toEqual({ date: "2027-01-01", booked: 0, open: 240 });
    expect(day([visit("09:00", "10:00"), visit("09:30", "10:30", "pending"), visit("11:00", "12:00", "cancelled")])).toMatchObject({ booked: 90, open: 240 });
    // Outside the current hours: it still takes time.
    expect(day([visit("14:00", "15:00")])).toMatchObject({ booked: 60, open: 300 });
});
