// Writes skills/<name>/SKILL.md for every skill in src/playbooks.js, plus the webdata-tools
// routing skill. Hand-written skills (sales-signals, innovation-analyst) are left alone.
//   node scripts/build-skills.mjs          write
//   node scripts/build-skills.mjs --check  fail when a file is out of date (used by the tests)

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { GROUPS, PLAYBOOKS, RULES, SKILLS } from '../src/playbooks.js';
import { PROMPTS } from '../src/prompts.js';
import { TOOLS } from '../src/tools.js';

const PROMPTS_COUNT = () => PROMPTS.length;

const root = new URL('../skills/', import.meta.url);
const byName = Object.fromEntries(TOOLS.map((t) => [t.name, t]));
const TOOL_RE = /\b[a-z]+(?:_[a-z0-9]+)+\b/g;
const toolsIn = (text) => [...new Set(String(text).match(TOOL_RE) || [])].filter((n) => byName[n]);

const argLine = (name, schema) => `- \`${name}\`${schema.isOptional() ? ' (optional)' : ''}: ${schema.description || ''}`;

function playbookSection(p) {
  const placeholders = Object.fromEntries(Object.keys(p.args).map((k) => [k, `<${k}>`]));
  const steps = p.steps(placeholders).filter(Boolean);
  return `## ${p.title}

${p.description}

Inputs to get from the user:
${Object.entries(p.args).map(([k, v]) => argLine(k, v)).join('\n')}

Steps:
${steps.map((x, i) => `${i + 1}. ${x}`).join('\n')}
${(p.rules || []).map((r) => `\nRule: ${r}\n`).join('')}
Answer: ${p.answer}

Also available as the MCP prompt \`${p.name}\`.`;
}

function fallback(names) {
  const rows = names.map((n) => `| \`${n}\` | \`${byName[n].actor}\` |`);
  return `## Without the webdata-tools server

The same Actors work through Apify's own MCP server (\`https://mcp.apify.com\`) with \`call-actor\`. Fetch each Actor's input schema (\`fetch-actor-details\`) before the first call: field names are the Actor's own (camelCase), not the tool's.

| Tool | Apify Actor |
|---|---|
${rows.join('\n')}`;
}

export function skillText(skill) {
  const books = PLAYBOOKS.filter((p) => p.skill === skill.name);
  const used = [...new Set(books.flatMap((p) => toolsIn(p.steps(Object.fromEntries(Object.keys(p.args).map((k) => [k, `<${k}>`]))).join(' '))))];
  return `---
name: ${skill.name}
description: ${skill.intro} Uses the webdata-tools MCP server (or the Apify MCP server). Use when ${skill.when}.
---

# ${skill.title}

${skill.intro} Every fact comes from a public or official source with a link, so the user can check it.

Tools used: ${used.map((n) => `\`${n}\``).join(', ')}.

${books.map(playbookSection).join('\n\n')}

## ${RULES.split('\n')[0].replace(':', '')}

${RULES.split('\n').slice(1).join('\n')}

${fallback(used)}
`;
}

export function routingText() {
  return `---
name: webdata-tools
description: Picks the right webdata-tools MCP tool for a question about public web data (jobs, leads, companies, reviews, news, social media, government, tenders, research, health prices, shopping, property, markets, utilities, travel) and runs it at a small, known cost. Use when someone asks for live data from the web that one of these tools covers, or asks what data you can fetch.
---

# Web data tools

${TOOLS.length} tools run ready-made data collectors (Apify Actors) on the user's own Apify account and return clean JSON rows. Each tool states its price; every call has a spend cap.

## Which tool answers what

| Topic | Use for | Tools |
|---|---|---|
${GROUPS.map((g) => `| ${g.title} | ${g.when} | ${g.tools.map((t) => `\`${t}\``).join(', ')} |`).join('\n')}

## Workflows

For common jobs, follow the matching skill or MCP prompt instead of improvising:

| Job | Prompt | Skill |
|---|---|---|
${PLAYBOOKS.map((p) => `| ${p.title} | \`${p.name}\` | [${p.skill}](../${p.skill}/SKILL.md) |`).join('\n')}
| Find opportunities in a technology field | \`field-opportunity-analysis\` | [innovation-analyst](../innovation-analyst/SKILL.md) |
| Validate a product or research idea | \`idea-validation\` | [innovation-analyst](../innovation-analyst/SKILL.md) |
| Warm B2B leads from buying signals | | [sales-signals](../sales-signals/SKILL.md) |

## ${RULES.split('\n')[0].replace(':', '')}

${RULES.split('\n').slice(1).join('\n')}
`;
}

const files = [
  ...SKILLS.map((s) => [s.name, skillText(s)]),
  ['webdata-tools', routingText()],
];

const check = process.argv.includes('--check');
let stale = 0;
for (const [name, text] of files) {
  const url = new URL(`${name}/SKILL.md`, root);
  let old = '';
  try {
    old = readFileSync(url, 'utf8');
  } catch {}
  if (old === text) continue;
  if (check) {
    console.error(`skills/${name}/SKILL.md is out of date: run node scripts/build-skills.mjs`);
    stale++;
  } else {
    mkdirSync(new URL(`${name}/`, root), { recursive: true });
    writeFileSync(url, text);
  }
}

// README block between the workflows markers: skills and prompts tables.
const readmeUrl = new URL('../README.md', import.meta.url);
const readme = readFileSync(readmeUrl, 'utf8');
const hand = [
  ['sales-signals', 'Finds companies likely to buy now from public signals (hiring, funding, registrations, contracts won, imports, trade shows, news), scores them and adds contacts'],
  ['innovation-analyst', 'Analyses technology fields and validates ideas from research and patent data, then writes evidence-backed opportunities'],
];
const block = `<!-- workflows:start -->
The server sends every connected model a short guide to which tool answers what, so it picks the right one without help.

**Prompts.** ${PROMPTS_COUNT()} ready-made workflows, each chaining the right tools with a fixed answer shape, whichever model you use (Claude, GPT, Gemini, a local model). Pick one from your client's prompt menu (in Claude Desktop: the + button):

| Prompt | What it does |
|--------|--------------|
| \`field-opportunity-analysis\` | Runs \`analyze_field\` on your fields, then writes ranked opportunities: what to build, for whom, why now, capital needed, who to talk to |
| \`idea-validation\` | Runs \`validate_idea\`, then assesses novelty, closest prior work, timing, who is already there, capital, risks and next steps |
${PLAYBOOKS.map((p) => `| \`${p.name}\` | ${p.description} |`).join('\n')}

**Skills.** For agents that load skills (Claude Code, Codex, Cursor and others), copy skill folders into your skills folder. Start with [\`webdata-tools\`](skills/webdata-tools/SKILL.md), which routes any data question to the right tool.

| Skill | What it does |
|-------|--------------|
| [\`webdata-tools\`](skills/webdata-tools/SKILL.md) | Picks the right tool for a data question and lists every workflow |
${[...SKILLS.map((s) => [s.name, `${s.intro} Use when ${s.when}.`]), ...hand].map(([n, d]) => `| [\`${n}\`](skills/${n}/SKILL.md) | ${d} |`).join('\n')}
<!-- workflows:end -->`;
const next = readme.replace(/<!-- workflows:start -->[\s\S]*<!-- workflows:end -->/, block);
if (next !== readme) {
  if (check) {
    console.error('README workflows block is out of date: run node scripts/build-skills.mjs');
    process.exit(1);
  }
  writeFileSync(readmeUrl, next);
}

if (stale) process.exit(1);
console.log(`${check ? 'checked' : 'wrote'} ${files.length} skills and the README block`);
