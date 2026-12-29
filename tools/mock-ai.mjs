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
    return reply(res, JSON.stringify({
      picks: names.map((name, i) => ({ full_name: name, reason: reasons[i % reasons.length] }))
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
