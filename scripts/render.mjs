// Pure SVG renderers for the profile README. No dependencies, no scripts in the output:
// GitHub serves these as images, so all motion is CSS and the final frame is the resting state.

export const THEMES = {
  dark: {
    bg: "#0d1117",
    chrome: "#161b22",
    border: "#30363d",
    text: "#e6edf3",
    muted: "#8b949e",
    accent: "#f0883e",
    prompt: "#7ee787",
    levels: ["#161b22", "#5a2a12", "#9a4a1c", "#d8682a", "#ffa657"],
  },
  light: {
    bg: "#ffffff",
    chrome: "#f6f8fa",
    border: "#d0d7de",
    text: "#1f2328",
    muted: "#59636e",
    accent: "#bc4c00",
    prompt: "#1a7f37",
    levels: ["#eff2f5", "#ffd8b5", "#fb8f44", "#e16f24", "#953800"],
  },
};

export function escapeXml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const FONT = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace";
const CHAR = 8.7; // generous monospace advance at 14px, so the cover always clears the text
const LINE = 22;

const dirs = (names) => names.flatMap((n, i) => (i ? [["text", "  "], ["accent", n + "/"]] : [["accent", n + "/"]]));

// Each entry: a command and the lines it prints (each line is a list of [tone, text] segments).
export const SESSION = [
  { cmd: "whoami", out: [[["text", "Daniel Goddard"], ["muted", " · founder @ "], ["accent", "Daga Studio"]]] },
  {
    cmd: "ls ~/projects",
    out: [
      dirs(["secondeye", "sobra-na-venda", "pocket-grudge", "streamanage"]),
      dirs(["tibia-service", "breno-miranda", "duohype"]).concat([["muted", "  (building)"]]),
    ],
  },
  { cmd: "cat stack.txt", out: [[["text", "TypeScript · React · Next.js · React Native · Node · AWS"]]] },
  { cmd: "npm test && npm run deploy", out: [[["prompt", "✓ "], ["text", "tests green, shipped to production"]]] },
];

/** Terminal that types each command, then reveals its output. Returns { svg, duration }. */
export function terminalSvg(theme, session = SESSION) {
  const c = THEMES[theme];
  const x0 = 20;
  const top = 52;
  const typeSpeed = 0.06; // seconds per character
  let t = 0.6;
  const rows = [];
  let y = top;

  session.forEach((line, i) => {
    const typeTime = line.cmd.length * typeSpeed;
    const promptW = 2 * CHAR;
    const coverW = line.cmd.length * CHAR + 6;
    rows.push(`
  <g class="cmd">
    <text x="${x0}" y="${y}"><tspan fill="${c.prompt}">$</tspan><tspan x="${x0 + promptW}">${escapeXml(line.cmd)}</tspan></text>
    <rect class="cover" x="${x0 + promptW - 2}" y="${y - 15}" width="${coverW}" height="${LINE}" fill="${c.bg}"
      style="--w:${coverW}px;animation:type ${typeTime.toFixed(2)}s steps(${line.cmd.length}) ${t.toFixed(2)}s both"/>
  </g>`);
    t += typeTime + 0.25;
    y += LINE;
    line.out.forEach((segments, k) => {
      const spans = segments.map(([tone, s]) => `<tspan fill="${c[tone]}">${escapeXml(s)}</tspan>`).join("");
      if (k) y += LINE;
      rows.push(`
  <text class="out" x="${x0}" y="${y}" style="animation:appear .01s linear ${(t + k * 0.12).toFixed(2)}s both">${spans}</text>`);
    });
    t += 0.45 + (line.out.length - 1) * 0.12;
    y += LINE + (i < session.length - 1 ? 8 : 0);
  });

  const cursorY = y + 8;
  const height = cursorY + 24;
  const width = 640;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="t">
  <title id="t">Terminal: whoami prints Daniel Goddard, founder at Daga Studio. Projects: SecondEye, Sobra na Venda, Pocket Grudge, Streamanage, Tibia Service, Breno Miranda and DuoHype (being built). Stack: TypeScript, React, Next.js, React Native, Node, AWS.</title>
  <style>
    text { font-family: ${FONT}; font-size: 14px; fill: ${c.text}; white-space: pre; }
    .cover { transform: translateX(var(--w)); }
    @keyframes type { from { transform: translateX(0); } to { transform: translateX(var(--w)); } }
    @keyframes appear { from { opacity: 0; } to { opacity: 1; } }
    @keyframes blink { 50% { opacity: 0; } }
    .cursor { animation: blink 1.1s steps(1) infinite; }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
  </style>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="10" fill="${c.bg}" stroke="${c.border}"/>
  <path d="M0.5 30 V10.5 a10 10 0 0 1 10 -10 H${width - 10.5} a10 10 0 0 1 10 10 V30 Z" fill="${c.chrome}"/>
  <line x1="0.5" y1="30" x2="${width - 0.5}" y2="30" stroke="${c.border}"/>
  <circle cx="20" cy="15" r="5.5" fill="#ff5f57"/><circle cx="38" cy="15" r="5.5" fill="#febc2e"/><circle cx="56" cy="15" r="5.5" fill="#28c840"/>
  <text x="${width / 2}" y="19.5" text-anchor="middle" style="font-size:12px;fill:${c.muted}">daniel@daga-studio: ~</text>
${rows.join("")}
  <g style="animation:appear .01s linear ${t.toFixed(2)}s both">
    <text x="${x0}" y="${cursorY}" fill="${c.prompt}">$</text>
    <rect class="cursor" x="${x0 + 2 * CHAR}" y="${cursorY - 13}" width="8" height="16" fill="${c.accent}"/>
  </g>
</svg>
`;
  return { svg, duration: t };
}

const LEVEL = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

/** Contribution calendar drawn as a minimap that lights up column by column. */
export function gridSvg(theme, calendar) {
  const c = THEMES[theme];
  const cell = 10;
  const gap = 3;
  const left = 16;
  const top = 44;
  const weeks = calendar.weeks;
  const width = Math.max(360, left * 2 + weeks.length * (cell + gap) - gap); // room for the legend
  const height = top + 7 * (cell + gap) - gap + 36;
  const cells = [];
  weeks.forEach((week, col) => {
    for (const day of week.contributionDays) {
      const level = LEVEL[day.contributionLevel] ?? 0;
      const x = left + col * (cell + gap);
      const y = top + day.weekday * (cell + gap);
      const anim = level > 0 ? ` style="animation:pop .5s ease-out ${(col * 0.035).toFixed(3)}s both"` : "";
      cells.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2" fill="${c.levels[level]}"${anim}/>`);
    }
  });
  const total = calendar.totalContributions;
  const scanEnd = left + weeks.length * (cell + gap);
  const legendY = height - 14;
  const boxesEnd = width - left - 34;
  const firstBox = boxesEnd - 5 * (cell + gap) + gap;
  const legend = c.levels
    .map((fill, i) => `<rect x="${firstBox + i * (cell + gap)}" y="${legendY - 9}" width="${cell}" height="${cell}" rx="2" fill="${fill}"/>`)
    .join("");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="g">
  <title id="g">${total} contributions in the last year</title>
  <style>
    text { font-family: ${FONT}; font-size: 12px; fill: ${c.muted}; }
    @keyframes pop { from { opacity: 0; transform: scale(.2); } to { opacity: 1; transform: scale(1); } }
    @keyframes scan { from { transform: translateX(0); opacity: 1; } 90% { opacity: 1; } to { transform: translateX(${scanEnd - left}px); opacity: 0; } }
    rect { transform-box: fill-box; transform-origin: center; }
    .scan { opacity: 0; animation: scan ${(weeks.length * 0.035 + 0.4).toFixed(2)}s linear both; }
    @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
  </style>
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="10" fill="${c.bg}" stroke="${c.border}"/>
  <text x="${left}" y="26"><tspan fill="${c.accent}">▸</tspan> <tspan fill="${c.text}">${total.toLocaleString("en-US")}</tspan> contributions in the last year</text>
  ${cells.join("\n  ")}
  <rect class="scan" x="${left - 2}" y="${top - 4}" width="3" height="${7 * (cell + gap) + 5}" rx="1.5" fill="${c.accent}"/>
  <text x="${firstBox - 6}" y="${legendY}" text-anchor="end">less</text>${legend}<text x="${boxesEnd + 6}" y="${legendY}">more</text>
</svg>
`;
}
