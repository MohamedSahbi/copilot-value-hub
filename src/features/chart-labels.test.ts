import { describe, expect, it } from "vitest";
import { placeLabels, textBox } from "@/features/chart-labels";

const box = (l: ReturnType<typeof placeLabels>[number]) => {
  const w = l.text.length * 6.2;
  return { x1: l.anchor === "end" ? l.x - w : l.x, x2: l.anchor === "end" ? l.x : l.x + w, y1: l.y - 11, y2: l.y + 3 };
};

describe("team names beside the dots", () => {
  it("never overlap, even when dots sit on top of each other", () => {
    const dots = ["Cloud Automation", "Customer Portal", "Fleet Insights", "Tools Connectivity"].map((t, i) => ({ id: t, text: t, cx: 240 + i * 4, cy: 200 + i * 3, r: 8 }));
    const out = placeLabels(dots, 476);
    expect(out).toHaveLength(4);
    for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
      const a = box(out[i]), b = box(out[j]);
      expect(a.x1 < b.x2 && b.x1 < a.x2 && a.y1 < b.y2 && b.y1 < a.y2).toBe(false);
    }
    expect(out.some((l) => l.leader)).toBe(true);
  });
  it("goes left of a dot near the right edge, and right otherwise", () => {
    const [a, b] = placeLabels([{ id: "a", text: "Edge Team", cx: 460, cy: 100, r: 6 }, { id: "b", text: "Mid Team", cx: 100, cy: 300, r: 6 }], 476);
    expect(a.anchor).toBe("end");
    expect(b.anchor).toBe("start");
    expect(a.leader).toBeUndefined();
  });
  it("moves away from text already drawn, such as a quadrant name", () => {
    const coach = textBox(250, 212, "Coach");
    const [l] = placeLabels([{ id: "a", text: "Cloud Automation", cx: 240, cy: 210, r: 6 }], 476, [coach]);
    const b = box(l);
    expect(b.x1 < coach.x2 && coach.x1 < b.x2 && b.y1 < coach.y2 && coach.y1 < b.y2).toBe(false);
  });
});
