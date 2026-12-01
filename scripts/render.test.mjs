import { test } from "node:test";
import assert from "node:assert/strict";
import { escapeXml, gridSvg, SESSION, terminalSvg, THEMES } from "./render.mjs";

const calendar = {
  totalContributions: 1234,
  weeks: [
    { contributionDays: [
      { date: "2026-11-29", weekday: 0, contributionCount: 0, contributionLevel: "NONE" },
      { date: "2026-11-30", weekday: 1, contributionCount: 9, contributionLevel: "FOURTH_QUARTILE" },
    ] },
    { contributionDays: [{ date: "2026-12-01", weekday: 2, contributionCount: 2, contributionLevel: "FIRST_QUARTILE" }] },
  ],
};

test("escapes text that would break the SVG", () => {
  assert.equal(escapeXml(`a & <b> "c"`), "a &amp; &lt;b&gt; &quot;c&quot;");
});

for (const theme of Object.keys(THEMES)) {
  test(`${theme} terminal shows every command and its output`, () => {
    const { svg } = terminalSvg(theme);
    for (const line of SESSION) {
      assert.ok(svg.includes(escapeXml(line.cmd)), line.cmd);
      for (const [, text] of line.out.flat()) assert.ok(svg.includes(escapeXml(text)), text);
    }
    assert.ok(svg.includes(`fill="${THEMES[theme].bg}"`));
  });

  test(`${theme} images have no scripts, a title, and stop moving for reduced motion`, () => {
    for (const svg of [terminalSvg(theme).svg, gridSvg(theme, calendar)]) {
      assert.doesNotMatch(svg, /<script|on\w+=/i);
      assert.match(svg, /<title id="\w">[^<]+<\/title>/);
      assert.match(svg, /prefers-reduced-motion: reduce\) \{ \* \{ animation: none !important; \} \}/);
    }
  });

  test(`${theme} grid draws one cell per day in the level color, with the yearly total`, () => {
    const svg = gridSvg(theme, calendar);
    const levels = THEMES[theme].levels;
    assert.equal((svg.match(/<rect x="\d+" y="\d+" width="10" height="10" rx="2" fill="#\w+"( style="[^"]+")?\/>/g) ?? []).length, 3 + levels.length);
    assert.ok(svg.includes(`fill="${levels[4]}" style="animation:pop`));
    assert.ok(svg.includes(`<title id="g">1234 contributions in the last year</title>`));
    assert.ok(svg.includes(">1,234</tspan>"));
  });
}

test("each command starts after the previous output appears", () => {
  const { svg } = terminalSvg("dark");
  const starts = [...svg.matchAll(/(?:type [\d.]+s steps\(\d+\)|appear \.01s linear) ([\d.]+)s/g)].map((m) => Number(m[1]));
  assert.deepEqual(starts, [...starts].sort((a, b) => a - b));
});
