// Places team names next to their dots so they never overlap each other or another dot.
// Plain geometry with an estimated text width: good enough for short names at 11px.

export interface LabelIn { id: string; cx: number; cy: number; r: number; text: string }
export interface LabelOut { id: string; text: string; x: number; y: number; anchor: "start" | "end"; leader?: [number, number, number, number] }

const CHAR_W = 6.2;
const LINE_H = 14;
const GAP = 4;

export interface Box { x1: number; y1: number; x2: number; y2: number }
const hit = (a: Box, b: Box) => a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2;

/**
 * `right` is the plot's right edge: a label that would cross it goes on the left of its dot.
 * `avoid` holds other text already drawn, such as the quadrant names.
 */
export function placeLabels(dots: LabelIn[], right: number, avoid: Box[] = []): LabelOut[] {
  const dotBoxes = dots.map((d) => ({ id: d.id, box: { x1: d.cx - d.r, y1: d.cy - d.r, x2: d.cx + d.r, y2: d.cy + d.r } }));
  const taken: Box[] = [...avoid];
  const out: LabelOut[] = [];
  for (const d of [...dots].sort((a, b) => a.cy - b.cy || a.cx - b.cx)) {
    const w = d.text.length * CHAR_W;
    const toLeft = d.cx + d.r + GAP + w > right;
    const x = toLeft ? d.cx - d.r - GAP : d.cx + d.r + GAP;
    const boxAt = (dy: number): Box => {
      const base = d.cy + dy + LINE_H / 2 - 3; // text baseline
      return { x1: toLeft ? x - w : x, x2: toLeft ? x : x + w, y1: base - LINE_H + 3, y2: base + 3 };
    };
    const free = (b: Box) => !taken.some((t) => hit(t, b)) && !dotBoxes.some((o) => o.id !== d.id && hit(o.box, b));
    let dy = 0;
    for (let i = 1; i <= 12 && !free(boxAt(dy)); i++) dy = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * LINE_H;
    const box = boxAt(dy);
    taken.push(box);
    const y = d.cy + dy + LINE_H / 2 - 3;
    out.push({
      id: d.id, text: d.text, x, y, anchor: toLeft ? "end" : "start",
      ...(dy !== 0 ? { leader: [d.cx, d.cy, x, (box.y1 + box.y2) / 2] as [number, number, number, number] } : {}),
    });
  }
  return out;
}

/** The box of a short text drawn at (x, baseline y), anchored at its start. */
export const textBox = (x: number, y: number, text: string): Box => ({ x1: x, x2: x + text.length * CHAR_W, y1: y - LINE_H + 3, y2: y + 3 });
