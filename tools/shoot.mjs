// 生成 README 用的预览截图。只在开发时使用，不影响网页本身。
// 用法：node tools/shoot.mjs [desktop|mobile|detail|detail-mobile|ai|ai-mobile]
// 需要本机有 Chrome / Chromium，可用环境变量 CHROME 指定路径。
// ai 模式需要先启动 tools/mock-ai.mjs（或者用 MOCK_AI_URL 指向兼容的 Mock 接口）。
import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mode = process.argv[2] || "desktop";
const APP_URL = process.env.APP_URL || "http://127.0.0.1:5179/";
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9300 + Math.floor(Math.random() * 400);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter", "--disable-breakpad",
  "--hide-scrollbars", "--no-first-run", "--no-default-browser-check", "--disable-dev-shm-usage",
  "--remote-debugging-port=" + PORT, "--user-data-dir=/tmp/gxs-shot-" + process.pid, "about:blank"
], { stdio: "ignore" });

async function waitForTarget() {
  for (let i = 0; i < 100; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === "page");
      if (page) return page;
    } catch (e) { /* retry */ }
    await sleep(200);
  }
  throw new Error("Chrome 没有启动起来");
}

let ws;
try {
  const target = await waitForTarget();
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  let nextId = 0;
  const pending = new Map();
  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
  });
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error("page error: " + JSON.stringify(r.exceptionDetails).slice(0, 300));
    return r.result && r.result.value;
  };
  const waitFor = async (expression, timeout = 40000) => {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      if (await evaluate(expression)) return;
      await sleep(250);
    }
    throw new Error("等待页面状态超时: " + expression);
  };

  await send("Page.enable");
  const isMobile = mode === "mobile" || mode === "detail-mobile" || mode === "ai-mobile";
  const viewport = mode === "desktop" || mode === "detail" || mode === "ai"
    ? { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false }
    : { width: 390, height: 844, deviceScaleFactor: 2, mobile: true };
  await send("Emulation.setDeviceMetricsOverride", viewport);
  const mock = process.env.MOCK_AI_URL || "http://127.0.0.1:5180";
  if (mode === "ai" || mode === "ai-mobile") {
    await send("Page.addScriptToEvaluateOnNewDocument", {
      source: `try { localStorage.setItem("gxs.aiCfg", JSON.stringify({ key: "sk-demo", model: "mock-ai", base: ${JSON.stringify(mock)} })); } catch (e) {}`
    });
  }
  await send("Page.navigate", { url: APP_URL });
  await waitFor(`document.querySelectorAll(".card").length > 0 && !document.querySelector(".sk-card")`, 45000);
  if (mode === "desktop" || mode === "mobile") {
    // 等简介自动翻成中文（没有密钥时走免费翻译，可能要十几秒）
    await waitFor(`(() => { const d = [...document.querySelectorAll(".card-title")]; return d.length >= 8 && !document.querySelector(".zh-progress") && d.filter((e) => /[\\u4e00-\\u9fa5]/.test(e.innerText)).length >= Math.min(d.length, 8); })()`, 120000).catch(() => {});
    await sleep(800);
  }

  let outFile;
  if (mode === "desktop") {
    outFile = path.join(root, "preview-desktop.png");
  } else if (mode === "mobile") {
    outFile = path.join(root, "preview-mobile.png");
  } else if (mode === "detail" || mode === "detail-mobile") {
    // 打开一个 README 比较完整的项目，截详情页
    await evaluate(`(() => {
      document.querySelector(".search-trigger").click();
      const input = document.querySelector("#search-input");
      input.value = "system-design-primer";
      document.querySelector("#search-form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    })()`);
    await waitFor(`document.querySelectorAll(".card").length > 0 && !document.querySelector(".sk-card")`, 30000);
    await waitFor(`!!document.querySelector(".card")`, 5000);
    await waitFor(`(() => { const el = document.querySelector(".card .card-title"); return el && /[\\u4e00-\\u9fa5]/.test(el.innerText); })()`, 90000).catch(() => {});
    await evaluate(`document.querySelector(".card").click()`);
    await waitFor(`(() => { const el = document.querySelector("#readme-zh"); return el && !el.querySelector(".readme-loading"); })()`, 60000);
    await waitFor(`(() => { const n = document.querySelector("#readme-zh-note"); const z = document.querySelector("#readme-zh"); return n && !n.querySelector(".spin") && z && /[\\u4e00-\\u9fa5]/.test(z.innerText) && (n.innerText.indexOf("已完成") >= 0 || n.innerText.indexOf("已翻译") >= 0); })()`, 170000).catch(() => {});
    await evaluate(`(() => { const m = document.querySelector(".modal"); if (m) m.scrollTop = 0; })()`);
    await sleep(1500);
    outFile = path.join(root, isMobile ? "preview-detail-mobile.png" : "preview-detail.png");
  } else if (mode === "ai" || mode === "ai-mobile") {
    await evaluate(`document.querySelector('.tabs .tab[data-nav="ai"]').click()`);
    await waitFor(`!!document.querySelector("#ai-input")`, 10000);
    await evaluate(`(() => {
      const ta = document.querySelector("#ai-input");
      ta.value = "想找能自己部署的笔记软件，界面好看，最好带 AI 功能";
      document.querySelector("#ai-explore-form").dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    })()`);
    await waitFor(`!document.querySelector(".ai-loading") && (document.querySelectorAll(".ai-reason").length > 0 || !!document.querySelector(".ai-error"))`, 90000);
    if (await evaluate(`!!document.querySelector(".ai-error")`)) throw new Error("AI 演示失败: " + await evaluate(`document.querySelector(".ai-error").innerText`));
    if (isMobile) await evaluate(`(() => { const el = document.querySelector(".ai-result-head"); if (el) el.scrollIntoView({ block: "start" }); })()`);
    await sleep(1200);
    outFile = path.join(root, isMobile ? "preview-ai-mobile.png" : "preview-ai.png");
  } else {
    throw new Error("unknown mode: " + mode);
  }
  await sleep(1200);
  const shot = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
  await fs.writeFile(outFile, Buffer.from(shot.data, "base64"));
  console.log("saved", outFile);
} finally {
  try { if (ws) ws.close(); } catch (e) { /* ignore */ }
  chrome.kill();
  await sleep(300);
  await fs.rm("/tmp/gxs-shot-" + process.pid, { recursive: true, force: true }).catch(() => {});
}
