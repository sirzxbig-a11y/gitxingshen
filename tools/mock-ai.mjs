// 开发 / 演示用的 Mock AI 接口（兼容 OpenAI Chat Completions）。
// 启动：node tools/mock-ai.mjs   →  http://127.0.0.1:5180/chat/completions
// 在网页「我的 → AI 助手」的高级设置里把接口地址填成 http://127.0.0.1:5180，Key 随便填一个即可，
// 用来在没花真实 API 额度的情况下检查「AI 找项目 / AI 解读」的完整流程。
import http from "node:http";

const PORT = Number(process.env.MOCK_AI_PORT) || 5180;
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Max-Age": "600"
};

function reply(res, content) {
  res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", ...CORS });
  res.end(JSON.stringify({
    id: "chatcmpl-mock",
    object: "chat.completion",
    model: "mock-ai",
    choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }],
    usage: { prompt_tokens: 100, completion_tokens: 100, total_tokens: 200 }
  }));
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, CORS);
    res.end();
    return;
  }
  if (req.method !== "POST" || !req.url.startsWith("/chat/completions")) {
    res.writeHead(404, { "Content-Type": "application/json", ...CORS });
    res.end(JSON.stringify({ error: { message: "not found" } }));
    return;
  }
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 500000) { res.writeHead(413, CORS); res.end(); return; }
  }
  let body = {};
  try { body = JSON.parse(raw); } catch (e) { res.writeHead(400, CORS); res.end(); return; }
  const messages = Array.isArray(body.messages) ? body.messages : [];
  const system = messages.filter((m) => m.role === "system").map((m) => m.content || "").join("\n");
  const user = messages.filter((m) => m.role === "user").map((m) => m.content || "").join("\n");

  await new Promise((r) => setTimeout(r, 450));

  if (system.indexOf("技术文档翻译") >= 0) {
    console.log("[mock-ai] 翻译项目说明");
    return reply(res, "# 项目说明（Mock 中文翻译）\n\n这是该项目的说明文档，下面用中文示例展示翻译效果。真实使用时，会由你配置的 AI 或免费模型逐段翻译整篇项目说明。\n\n- 功能：把英文说明翻译成中文\n- 保留原有的标题、列表、链接和代码块\n- 结果会缓存在本机，下次打开不用重新翻译");
  }

  if (system.indexOf("英译中翻译") >= 0) {
    console.log("[mock-ai] 翻译项目简介");
    let items = [];
    try { items = JSON.parse(user); } catch (e) { items = []; }
    if (!Array.isArray(items)) items = [];
    const map = {};
    items.forEach((it) => {
      if (it && it.id != null) map[String(it.id)] = "（Mock 中文翻译）" + String(it.text || "").slice(0, 60) + "……";
    });
    return reply(res, JSON.stringify(map));
  }

  if (system.indexOf("GitHub 开源项目搜索助手") >= 0) {
    console.log("[mock-ai] 1/3 生成搜索查询");
    return reply(res, JSON.stringify({
      understanding: "想找能自己部署的笔记 / 知识库工具，界面好看，最好带 AI 功能",
      queries: ["topic:note-taking stars:>100", "topic:knowledge-base stars:>100"],
      keywords: ["note", "notes", "knowledge", "ai", "笔记", "知识库", "自托管"]
    }));
  }

  if (system.indexOf("帮用户挑选 GitHub 开源项目") >= 0) {
    console.log("[mock-ai] 2/3 挑选候选并写推荐理由");
    const names = [];
    const re = /"full_name"\s*:\s*"([^"]+)"/g;
    let m;
    while ((m = re.exec(user)) && names.length < 5) {
      if (names.indexOf(m[1]) < 0) names.push(m[1]);
    }
    const reasons = [
      "适合自托管的知识库，界面清爽，支持 AI 辅助整理（Mock 推荐理由）。",
      "老牌笔记工具，插件生态丰富，上手成本低（Mock 推荐理由）。",
      "开源笔记应用，支持本地优先与多端同步（Mock 推荐理由）。",
      "轻量知识库，适合个人与小团队长期使用（Mock 推荐理由）。",
      "支持白板与文档，界面好看，社区活跃（Mock 推荐理由）。"
    ];
    const zh = {
      "AppFlowy-IO/AppFlowy": { name: "AppFlowy 团队笔记", desc: "开源、可自托管的团队工作区与笔记工具，支持 AI 协作。", tags: ["开源笔记", "知识库", "自托管"] },
      "usememos/memos": { name: "Memos 轻量笔记", desc: "一条条短笔记的轻量记录工具，适合个人快速记下想法。", tags: ["轻量笔记", "自托管", "隐私"] },
      "laurent22/joplin": { name: "Joplin 加密笔记", desc: "注重隐私的跨平台笔记应用，支持多端同步与离线使用。", tags: ["笔记应用", "端到端加密", "多平台"] },
      "siyuan-note/siyuan": { name: "思源笔记", desc: "本地优先的个人知识库，支持块引用、双向链接和思源强大的编辑体验。", tags: ["知识管理", "双向链接", "本地优先"] },
      "logseq/logseq": { name: "Logseq 大纲笔记", desc: "以大纲和双向链接为核心的知识管理工具，适合搭建个人知识网络。", tags: ["大纲笔记", "知识网络", "开源"] },
      "toeverything/AFFiNE": { name: "AFFiNE 全能工作区", desc: "把文档、白板和数据库放在一起的开源工作区，支持 AI 辅助。", tags: ["工作区", "白板", "开源"] },
      "TriliumNext/Trilium": { name: "Trilium 层次笔记", desc: "面向个人知识库的层次化笔记应用，适合长期整理海量资料。", tags: ["知识库", "层次笔记", "自托管"] }
    };
    return reply(res, JSON.stringify({
      picks: names.map((name, i) => {
        const z = zh[name] || { name: "开源项目 " + name.split("/")[1], desc: "一个值得关注的开源项目（Mock 中文简介）。", tags: ["开源", "工具", "推荐"] };
        return { full_name: name, name_zh: z.name, desc_zh: z.desc, reason: reasons[i % reasons.length], tags_zh: z.tags };
      })
    }));
  }

  if (system.indexOf("读懂 GitHub 开源项目") >= 0) {
    console.log("[mock-ai] 3/3 生成 AI 解读");
    return reply(res, [
      "**它是做什么的**：这是一个用来演示 AI 解读流程的开源项目，具体能力请以仓库 README 为准。",
      "",
      "**亮点**：",
      "- 自动读取仓库简介和 README 并总结成中文",
      "- 按「是什么 / 亮点 / 适合谁 / 上手提示」的结构输出",
      "- 结果会缓存在本机浏览器，重复查看不再消耗额度",
      "",
      "**适合谁**：想快速判断一个开源项目值不值得深入看的用户。",
      "",
      "**上手提示**：安装和使用方式请以项目 README 为准。"
    ].join("\n"));
  }

  return reply(res, JSON.stringify({ ok: true, note: "mock-ai fallback" }));
});

server.listen(PORT, "127.0.0.1", () => {
  console.log("Mock AI server: http://127.0.0.1:" + PORT);
});
