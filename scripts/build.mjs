// Fetches the contribution calendar and writes the README images.
// Runs daily in GitHub Actions with the workflow's GITHUB_TOKEN.
import { mkdirSync, writeFileSync } from "node:fs";
import { gridSvg, terminalSvg } from "./render.mjs";

const LOGIN = "DanielMomo";
const token = process.env.GITHUB_TOKEN;
if (!token) throw new Error("GITHUB_TOKEN is required");

const query = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date weekday contributionCount contributionLevel } }
      }
    }
  }
}`;

const res = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "profile-readme" },
  body: JSON.stringify({ query, variables: { login: LOGIN } }),
});
if (!res.ok) throw new Error(`GitHub API answered ${res.status}`);
const body = await res.json();
if (body.errors) throw new Error(body.errors.map((e) => e.message).join("; "));
const calendar = body.data.user.contributionsCollection.contributionCalendar;

mkdirSync("assets", { recursive: true });
for (const theme of ["dark", "light"]) {
  writeFileSync(`assets/terminal-${theme}.svg`, terminalSvg(theme).svg);
  writeFileSync(`assets/contributions-${theme}.svg`, gridSvg(theme, calendar));
}
console.log(`${calendar.totalContributions} contributions rendered`);
