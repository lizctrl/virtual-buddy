/** Place overlapping time ranges in lanes without changing duration or data. */
export function timelineLayout<T extends { start: number; end: number }>(events: T[]) {
    const groups: { events: (T & { lane: number })[]; laneEnds: number[]; end: number }[] = [];
    for (const event of [...events].sort((a, b) => a.start - b.start)) {
        let group = groups.at(-1);
        if (!group || event.start >= group.end) {
            group = { events: [], laneEnds: [], end: event.end };
            groups.push(group);
        }
        const available = group.laneEnds.findIndex(end => end <= event.start);
        const lane = available < 0 ? group.laneEnds.length : available;
        group.laneEnds[lane] = event.end;
        group.end = Math.max(group.end, event.end);
        group.events.push({ ...event, lane });
    }
    return groups.flatMap(group => group.events.map(event => ({ ...event, lanes: group.laneEnds.length })));
}
