// 生成内置中文精选数据（开发用）：node tools/build-curated.mjs
// 1) 从 GitHub 搜索抓取一批热门仓库；2) 用免费模型把它们的标题+简介翻成中文；3) 写入 curated.js
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const QUERIES = [
  "stars:>30000",
  "topic:ai stars:>2000",
  "topic:developer-tools stars:>800",
  "topic:productivity stars:>500"
];
const PER_QUERY = 16;

const EXCLUDE = /(hack[\s-]*menu|wallhack|speedhack|aimbot|godmode|\bhack\b|\bcheat\b|\bcrack\b|\bkeygen\b|\bnsfw\b|\bporn\b|onlyfans|escort|casino|gambling|betting|airdrop|phishing|stealer|drainer)/i;

async function ghSearch(q) {
  const url = "https://api.github.com/search/repositories?q=" + encodeURIComponent(q) + "&sort=stars&order=desc&per_page=" + PER_QUERY;
  const res = await fetch(url, { headers: { Accept: "application/vnd.github+json", "User-Agent": "gitxingshen-curated" } });
  if (!res.ok) throw new Error("GitHub search failed " + res.status + " " + (await res.text()).slice(0, 120));
  const data = await res.json();
  return data.items || [];
}

async function pollTranslate(items) {
  const payload = items.map((r) => ({
    id: r.id,
    name: r.full_name,
    desc: (r.description || "").slice(0, 200),
    lang: r.language || "",
    stars: r.stargazers_count
  }));
  const prompt = [
    "你是中文科技编辑。下面是若干 GitHub 开源项目，请为每一个写：",
    "1) t：中文标题，6~16 个字，概括它是做什么的（例如「开源视频剪辑工具」「本地部署的 AI 助手」），不要只是音译项目名；",
    "2) d：中文简介，30~50 个字，说清楚它的核心功能或适用场景，不要编造原文没有的信息。",
    "只输出一个 JSON 对象，键是 id（字符串），值是 {\"t\":\"…\",\"d\":\"…\"}，不要输出解释或代码块。",
    JSON.stringify(payload)
  ].join("\n");
  for (let attempt = 0; attempt < 4; attempt++) {
    let res;
    try {
      res = await fetch("https://text.pollinations.ai/openai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "openai", messages: [{ role: "user", content: prompt }], temperature: 0.2, max_tokens: 4096, private: true })
      });
    } catch (e) { console.log("network error, retry..."); await sleep(15000); continue; }
    if (!res.ok) {
      const txt = await res.text();
      const m = txt.match(/Retry after (\d+)s/);
      const wait = m ? Number(m[1]) * 1000 + 2000 : 50000;
      console.log("http " + res.status + ", waiting " + Math.round(wait / 1000) + "s");
      await sleep(wait);
      continue;
    }
    const data = await res.json();
    const content = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    try {
      let s = String(content || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
      const start = s.indexOf("{");
      const end = s.lastIndexOf("}");
      const map = JSON.parse(s.slice(start, end + 1));
      const ok = items.filter((r) => map[String(r.id)] && map[String(r.id)].t && map[String(r.id)].d);
      if (ok.length >= Math.max(1, Math.ceil(items.length * 0.7))) {
        return map;
      }
      console.log("partial result (" + ok.length + "/" + items.length + "), retry...");
    } catch (e) {
      console.log("bad json, retry:", String(content).slice(0, 100));
    }
    await sleep(50000);
  }
  throw new Error("translation failed for batch");
}

async function main() {
  const all = [];
  const seen = new Set();
  for (const q of QUERIES) {
    const items = await ghSearch(q);
    for (const r of items) {
      if (!r || !r.description) continue;
      if (seen.has(r.id)) continue;
      if (EXCLUDE.test(r.full_name + " " + r.description)) continue;
      seen.add(r.id);
      all.push(r);
    }
    console.log("query done:", q, "collected:", all.length);
    await sleep(2500);
  }
  const picked = all.slice(0, 64);
  console.log("to translate:", picked.length);
  const cachePath = path.join(root, "tools", "curated-cache.json");
  let cache = {};
  try { cache = JSON.parse(await fs.readFile(cachePath, "utf8")); } catch (e) { /* none */ }
  const missing = picked.filter((r) => !(cache[String(r.id)] && cache[String(r.id)].t && cache[String(r.id)].d));
  const BATCH = 16;
  let first = true;
  for (let i = 0; i < missing.length; i += BATCH) {
    if (!first) { console.log("waiting 50s for free tier cooldown..."); await sleep(50000); }
    first = false;
    const batch = missing.slice(i, i + BATCH);
    const map = await pollTranslate(batch);
    for (const r of batch) {
      const v = map[String(r.id)];
      if (v && v.t && v.d) cache[String(r.id)] = { t: String(v.t).trim(), d: String(v.d).trim() };
    }
    await fs.writeFile(cachePath, JSON.stringify(cache, null, 2));
    console.log("translated batch through", Math.min(i + BATCH, missing.length));
  }
  const out = [];
  for (const r of picked) {
    const zh = cache[String(r.id)];
    if (!zh) continue;
    out.push({
      id: r.id,
      name: r.name,
      full_name: r.full_name,
      description: r.description || "",
      topics: Array.isArray(r.topics) ? r.topics.slice(0, 8) : [],
      stargazers_count: r.stargazers_count || 0,
      forks_count: r.forks_count || 0,
      language: r.language || "",
      html_url: r.html_url || ("https://github.com/" + r.full_name),
      owner: { login: (r.owner && r.owner.login) || "", avatar_url: (r.owner && r.owner.avatar_url) || "" },
      updated_at: r.updated_at || "",
      pushed_at: r.pushed_at || "",
      created_at: r.created_at || "",
      license: (r.license && r.license.spdx_id && r.license.spdx_id !== "NOASSERTION" && r.license.spdx_id !== "OTHER") ? r.license.spdx_id : "",
      homepage: r.homepage || "",
      titleZh: zh.t.slice(0, 24),
      descZh: zh.d.slice(0, 120)
    });
  }
  const js = "// 自动生成（tools/build-curated.mjs）：内置中文精选，打开即中文，不依赖翻译接口\nwindow.GXS_CURATED = " + JSON.stringify(out, null, 2) + ";\n";
  await fs.writeFile(path.join(root, "curated.js"), js);
  console.log("written curated.js with", out.length, "items");
}

main().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
