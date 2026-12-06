/**
 * Enrich agent skills with a readable summary, use cases, category and
 * supported agent systems. Reads the public skills.sh page for each skill and
 * asks Groq (openai/gpt-oss-120b) to condense the SKILL.md content.
 *
 * Usage:
 *   node --env-file=.env.local scripts/enrich-skills.mjs
 *   node --env-file=.env.local scripts/enrich-skills.mjs --dry-run
 *   node --env-file=.env.local scripts/enrich-skills.mjs --limit=5
 */
import postgres from "postgres";

const DRY_RUN = process.argv.includes("--dry-run");
const ONLY_MISSING = process.argv.includes("--missing");
const LIMIT = Number(process.argv.find((arg) => arg.startsWith("--limit="))?.split("=")[1] ?? 0);
const CONCURRENCY = 3;
const MODEL = "openai/gpt-oss-120b";

const sql = postgres(process.env.DATABASE_URL, { max: 2, prepare: false, connect_timeout: 15 });
const groqKey = process.env.GROQ_API_KEY;
if (!groqKey) throw new Error("Missing GROQ_API_KEY");

function decodeEntities(html) {
  return html
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

function htmlToText(html) {
  return decodeEntities(html.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
}

function parseSkillPage(html) {
  const description = decodeEntities(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? "")
    .replace(/…$/, "")
    .trim();

  const summaryStart = html.indexOf(">Summary<");
  const skillStart = html.indexOf(">SKILL.md<", Math.max(0, summaryStart));
  const summarySegment =
    summaryStart >= 0 && skillStart > summaryStart ? html.slice(summaryStart, skillStart) : "";
  const headline = htmlToText(summarySegment.match(/<strong>([\s\S]*?)<\/strong>/)?.[1] ?? "");
  const bullets = [...summarySegment.matchAll(/<li>([\s\S]*?)<\/li>/g)]
    .map((match) => htmlToText(match[1]))
    .filter(Boolean);

  const relatedStart = html.indexOf("Related skills", Math.max(0, skillStart));
  const showMoreStart = html.indexOf("Show more", Math.max(0, skillStart));
  let skillText = "";
  if (skillStart >= 0) {
    const candidates = [relatedStart, showMoreStart].filter((index) => index > skillStart);
    const end = candidates.length ? Math.min(...candidates) : skillStart + 40_000;
    skillText = htmlToText(html.slice(skillStart, end));
  }
  if (skillText.length > 6_000) skillText = skillText.slice(0, 6_000);

  // Topic only from the "More in <topic>" related block, never from the footer.
  const moreIn = html.indexOf(">More in<");
  const topic =
    moreIn >= 0
      ? html.slice(moreIn, moreIn + 2_000).match(/href="\/topic\/([a-z0-9-]+)"/)?.[1] ?? null
      : null;

  return { description, headline, bullets, skillText, topic };
}

const SYSTEM_RULES = [
  ["claude", /\bclaude(?: code)?\b|anthropic/i],
  ["gemini", /\bgemini(?: |-)?cli\b/i],
  ["grok", /\bgrok(?: |-)?cli\b/i],
  ["opencode", /\bopencode\b/i],
  ["codex", /\bcodex\b/i],
  ["cursor", /\bcursor\b/i],
];

function detectSystems(text) {
  const systems = new Set(["claude"]); // SKILL.md is the Agent Skills format
  for (const [system, pattern] of SYSTEM_RULES) {
    if (pattern.test(text)) systems.add(system);
  }
  return [...systems];
}

const CATEGORY_RULES = [
  { label: "Anti-slop", pattern: /\bslop\b|anti-prose/ },
  { label: "SEO", pattern: /\bseo\b|search engine/ },
  { label: "Testing y QA", pattern: /\btest|tdd\b|\bqa\b|playwright|vitest|jest|coverage/ },
  { label: "Diseño y UI", pattern: /design|\bui\b|\bux\b|visual|typograph|\bcss\b|figma|mockup/ },
  { label: "Mobile", pattern: /mobile|\bios\b|android|react native/ },
  { label: "Vídeo y media", pattern: /video|image|avatar|media|music|photo|remotion|hyperframe/ },
  { label: "Datos y bases de datos", pattern: /database|\bsql\b|postgres|supabase/ },
  { label: "Seguridad", pattern: /security|auth|vulnerab|audit|secret/ },
  { label: "Escritura y contenido", pattern: /writing|prose|\bcopy\b|content|blog/ },
  { label: "Marketing y contenido", pattern: /marketing|twitter|reddit|growth|social/ },
  { label: "Frontend", pattern: /react|next\.?js|frontend|component|website|landing/ },
  { label: "Agentes y automatización", pattern: /agent|automation|workflow|\bmcp\b|browser/ },
];

function classifyCategory(name, description, summary, topic) {
  const sources = [
    { text: name.toLowerCase(), weight: 3 },
    { text: description.toLowerCase(), weight: 2 },
    { text: summary.toLowerCase(), weight: 1 },
  ];
  let best = { label: "Skills para agentes", score: 0 };
  for (const rule of CATEGORY_RULES) {
    const score = sources.reduce(
      (total, source) => total + (rule.pattern.test(source.text) ? source.weight : 0),
      0,
    );
    if (score > best.score) best = { label: rule.label, score };
  }
  const topicLabels = {
    design: "Diseño y UI",
    testing: "Testing y QA",
    marketing: "Marketing y contenido",
    databases: "Datos y bases de datos",
    mobile: "Mobile",
    security: "Seguridad",
    "agent-workflows": "Agentes y automatización",
  };
  return best.score > 0 ? best.label : topic && topicLabels[topic] ? topicLabels[topic] : best.label;
}

async function fetchPage(url) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": "Mozilla/5.0" },
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (error) {
      if (attempt === 2) throw error;
      await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)));
    }
  }
}

function cleanJson(content) {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("No JSON object");
  return JSON.parse(content.slice(start, end + 1));
}

async function askModel({ name, description, headline, bullets, skillText }) {
  const prompt = [
    `Skill: ${name}`,
    `Description: ${description || "(none)"}`,
    headline ? `skills.sh summary: ${headline}` : "",
    bullets.length ? `skills.sh bullets:\n- ${bullets.join("\n- ")}` : "",
    `SKILL.md excerpt:\n${skillText || "(no content available)"}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const body = {
    model: MODEL,
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "You summarize agent skills for a developer radar. Be factual and concise. " +
          "Return JSON with exactly three keys: summary (2-3 sentences in English), " +
          "why_it_matters (1-2 sentences in English), use_cases (3 short strings in English). " +
          "Only mention capabilities, tools, models or agents that appear in the source. " +
          "Do not use marketing language and do not invent benchmarks.",
      },
      { role: "user", content: prompt },
    ],
  };

  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${groqKey}`, "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(90_000),
    });
    if (res.status === 429) {
      await new Promise((resolve) => setTimeout(resolve, 15_000 * (attempt + 1)));
      continue;
    }
    if (!res.ok) throw new Error(`Groq HTTP ${res.status}`);
    const data = await res.json();
    const parsed = cleanJson(data.choices?.[0]?.message?.content ?? "");
    return {
      summary: String(parsed.summary ?? "").trim(),
      why: String(parsed.why_it_matters ?? "").trim(),
      useCases: Array.isArray(parsed.use_cases)
        ? parsed.use_cases.map((value) => String(value).trim()).filter(Boolean).slice(0, 4)
        : [],
    };
  }
  throw new Error("Groq rate limit");
}

const rows = await sql`
  select id, slug, name, url, install_url, installs
  from public.radar_items
  where type = 'skill'
  ${ONLY_MISSING ? sql`and (ai_summary is null or category is null)` : sql``}
  order by installs desc nulls last
  ${LIMIT > 0 ? sql`limit ${LIMIT}` : sql``}
`;

function slugify(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

// Newly collected skills arrive without a slug. Give them one before writing
// editorial content so that /skills/[slug] is reachable.
const existingSlugs = new Set(
  (await sql`select slug from public.radar_items where type = 'skill' and slug is not null`).map(
    (row) => row.slug,
  ),
);
function uniqueSlug(name) {
  const base = slugify(name) || "skill";
  let candidate = base;
  let suffix = 2;
  while (existingSlugs.has(candidate)) {
    candidate = `${base}-${suffix++}`;
  }
  existingSlugs.add(candidate);
  return candidate;
}
for (const row of rows) {
  if (!row.slug) {
    row.slug = uniqueSlug(row.name);
    if (!DRY_RUN) {
      await sql`update public.radar_items set slug = ${row.slug} where id = ${row.id}`;
    }
  }
}

const failures = [];
const results = [];
let cursor = 0;

async function worker() {
  while (cursor < rows.length) {
    const row = rows[cursor++];
    try {
      const html = await fetchPage(row.url);
      const parsed = parseSkillPage(html);
      const summarySeed = [parsed.headline, ...parsed.bullets].filter(Boolean).join(" ");
      const category = classifyCategory(row.name, parsed.description, summarySeed, parsed.topic);
      const systems = detectSystems(
        `${row.name} ${parsed.description} ${summarySeed} ${parsed.skillText}`,
      );
      const ai = await askModel({
        name: row.name,
        description: parsed.description,
        headline: parsed.headline,
        bullets: parsed.bullets,
        skillText: parsed.skillText,
      });
      const summary = ai.summary || summarySeed || parsed.description;
      const useCases = ai.useCases.length ? ai.useCases : parsed.bullets.slice(0, 4);

      results.push({
        slug: row.slug,
        name: row.name,
        category,
        systems,
        topic: parsed.topic,
        description: parsed.description,
        summary,
        why: ai.why || null,
        useCases,
      });

      if (!DRY_RUN) {
        await sql`
          update public.radar_items
          set description = ${parsed.description || null},
              ai_summary = ${summary || null},
              why_it_matters = ${ai.why || null},
              main_use_cases = ${sql.json(useCases)},
              category = ${category},
              skill_topic = ${parsed.topic},
              skill_systems = ${systems},
              analyzed_at = now(),
              content_updated_at = now(),
              analysis_status = 'complete'
          where id = ${row.id} and type = 'skill'
        `;
      }
      process.stdout.write(".");
    } catch (error) {
      failures.push({ slug: row.slug, error: String(error?.message ?? error) });
      process.stdout.write("x");
    }
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, worker));
process.stdout.write("\n");

console.log(DRY_RUN ? "DRY RUN" : "UPDATED", results.length, "FAILED", failures.length);
if (results.length) {
  console.table(results.slice(0, 10).map(({ slug, category, systems, topic }) => ({ slug, category, systems: systems.join(","), topic })));
}
if (failures.length) console.log(failures);

await sql.end();
