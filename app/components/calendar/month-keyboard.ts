/** Focus movement only: never select a date or infer its availability. */
export function monthFocusTarget(key: string, index: number, disabled: readonly boolean[]): number | null {
    if (index < 0 || index >= disabled.length) return null;
    const rowStart = index - index % 7;
    const rowEnd = Math.min(rowStart + 6, disabled.length - 1);
    let target: number, step: number;
    let start = 0, end = disabled.length - 1;
    switch (key) {
        case "ArrowRight": target = index + 1; step = 1; break;
        case "ArrowLeft": target = index - 1; step = -1; break;
        case "ArrowDown": target = index + 7; step = 7; break;
        case "ArrowUp": target = index - 7; step = -7; break;
        case "Home": target = rowStart; step = 1; start = rowStart; end = rowEnd; break;
        case "End": target = rowEnd; step = -1; start = rowStart; end = rowEnd; break;
        default: return null;
    }
    while (target >= start && target <= end) {
        if (!disabled[target]) return target;
        target += step;
    }
    return null;
}
