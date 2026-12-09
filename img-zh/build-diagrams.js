"use strict";

// Chinese labels were translated and positioned manually after inspecting all five
// original Chrome screenshots. This script only composes vector artwork; it does
// not translate text or alter original paths, nodes, connections, or arrowheads.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const assert = require("assert");
const { spawnSync } = require("child_process");
const ROOT = __dirname;
const SOURCE = path.resolve(ROOT, "../upstream/static/img");
const GOLD = "#FFE8A4";
const CREAM = "#FFF4D2";
const WHITE = "#FFFFFF";
const INK = "#33313B";
const FONT = "Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif";
const xml = (value) => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\"/g, "&quot;");

function label(box, fill, text, x, y, size = 20, weight = 650) {
  return { box, fill, lines: [{ text, x, y, size, weight }] };
}
function multiline(box, fill, lines, x, ys, size = 20) {
  return { box, fill, lines: lines.map((text, i) => ({ text, x, y: ys[i], size, weight: 650 })) };
}

const diagrams = [
  {
    file: "how-it-works-k3s-revised.svg",
    title: "K3s服务器与代理的工作原理",
    description: "K3s服务器与代理节点中的进程和组件连接示意。保留源图的节点、端口、连接线及全部箭头。Pod、Kine、Kubelet、containerd、Flannel、Kube Proxy与Supervisor等组件名称保持原样。",
    labels: [
      label([418, 123, 124, 30], CREAM, "K3s服务器", 479, 145, 21),
      label([985, 123, 119, 30], CREAM, "K3s代理", 1044, 145, 21),
      label([429, 213, 101, 29], CREAM, "进程", 479, 234, 21),
      label([993, 213, 102, 29], CREAM, "进程", 1044, 234, 21),
      multiline([276, 373, 77, 44], GOLD, ["API", "服务器"], 314, [393, 414], 20),
      multiline([839, 373, 83, 44], GOLD, ["隧道", "代理"], 881, [393, 414], 20),
      // The original Proxy y descender sits beside the incoming arrow tip.
      // Cover only its final pixels; extending the whole mask would hide the tip.
      { box: [895, 417, 9, 3], fill: GOLD, lines: [] },
      label([91, 530, 117, 32], GOLD, "调度器", 149, 554, 21),
      label([251, 524, 125, 49], GOLD, "控制器管理器", 313, 554, 18)
    ]
  },
  {
    file: "k3s-architecture-single-server.svg",
    title: "K3s单服务器架构",
    description: "单个K3s服务器内嵌SQLite数据库，并连接三个代理节点。外部流量经负载均衡器进入源图所示的代理节点。所有连接范围与箭头方向保留源图。",
    labels: [
      label([43, 439, 131, 30], WHITE, "K3s用户", 111, 463, 22),
      label([242, 228, 145, 32], WHITE, "K3s服务器", 312, 252, 22),
      label([587, 102, 177, 32], WHITE, "K3s代理节点", 674, 128, 22),
      label([573, 134, 204, 25], WHITE, "也称为工作节点", 674, 152, 15, 400),
      multiline([242, 359, 141, 82], CREAM, ["嵌入式", "SQLite", "数据库"], 312, [384, 410, 435], 22),
      label([228, 496, 167, 28], GOLD, "服务器节点", 312, 518, 22),
      label([591, 204, 162, 39], GOLD, "代理节点", 672, 231, 23),
      label([591, 367, 162, 39], GOLD, "代理节点", 672, 394, 23),
      label([591, 528, 162, 39], GOLD, "代理节点", 672, 555, 23),
      label([960, 277, 141, 59], GOLD, "负载均衡器", 1028, 317, 22),
      label([1159, 341, 121, 56], WHITE, "外部流量", 1218, 375, 22),
      multiline([659, 727, 391, 62], WHITE, ["运行应用和服务的", "节点配置示例"], 856, [752, 780], 22)
    ]
  },
  {
    file: "k3s-architecture-ha-embedded.svg",
    title: "使用嵌入式etcd的K3s高可用架构",
    description: "三台K3s服务器分别内嵌etcd数据库。保留服务器之间的双向同步箭头、每台服务器到全部代理节点的连接、代理节点间箭头、两侧负载均衡器及外部流量路径。",
    labels: [
      label([479, 167, 143, 29], WHITE, "K3s服务器", 550, 189, 19),
      label([742, 167, 141, 29], WHITE, "K3s代理节点", 811, 189, 19),
      label([33, 439, 123, 28], WHITE, "K3s用户", 92, 461, 18),
      label([197, 373, 114, 51], GOLD, "负载均衡器", 254, 407, 19),
      multiline([481, 231, 134, 68], CREAM, ["嵌入式", "etcd", "数据库"], 548, [251, 272, 293], 18),
      multiline([481, 373, 134, 68], CREAM, ["嵌入式", "etcd", "数据库"], 548, [393, 414, 435], 18),
      multiline([481, 516, 134, 68], CREAM, ["嵌入式", "etcd", "数据库"], 548, [536, 557, 578], 18),
      label([479, 310, 139, 30], GOLD, "服务器节点", 548, 333, 18),
      label([479, 452, 139, 30], GOLD, "服务器节点", 548, 475, 18),
      label([479, 595, 139, 30], GOLD, "服务器节点", 548, 618, 18),
      label([747, 249, 131, 32], GOLD, "代理节点", 812, 274, 19),
      label([747, 383, 131, 32], GOLD, "代理节点", 812, 408, 19),
      label([747, 517, 131, 32], GOLD, "代理节点", 812, 542, 19),
      label([1033, 306, 127, 50], GOLD, "负载均衡器", 1097, 340, 19),
      label([1208, 374, 116, 53], WHITE, "外部流量", 1266, 408, 19),
      multiline([803, 674, 333, 55], WHITE, ["运行应用和服务的", "节点配置示例"], 968, [696, 720], 19)
    ]
  },
  {
    file: "k3s-architecture-ha-external.svg",
    title: "使用外部数据库的K3s高可用架构",
    description: "三台K3s服务器使用外部数据库。保留每台服务器到全部代理节点的连接、代理节点间箭头、两侧负载均衡器以及服务器池到外部数据库的连接。",
    labels: [
      label([479, 167, 143, 29], WHITE, "K3s服务器", 550, 189, 19),
      label([742, 167, 141, 29], WHITE, "K3s代理节点", 811, 189, 19),
      label([33, 439, 123, 28], WHITE, "K3s用户", 92, 461, 18),
      label([197, 373, 114, 51], GOLD, "负载均衡器", 254, 407, 19),
      label([486, 249, 126, 33], GOLD, "服务器节点", 548, 274, 19),
      label([486, 383, 126, 33], GOLD, "服务器节点", 548, 408, 19),
      label([486, 517, 126, 33], GOLD, "服务器节点", 548, 542, 19),
      label([747, 249, 131, 32], GOLD, "代理节点", 812, 274, 19),
      label([747, 383, 131, 32], GOLD, "代理节点", 812, 408, 19),
      label([747, 517, 131, 32], GOLD, "代理节点", 812, 542, 19),
      label([1033, 306, 127, 50], GOLD, "负载均衡器", 1097, 340, 19),
      label([1208, 374, 116, 53], WHITE, "外部流量", 1266, 408, 19),
      label([483, 635, 132, 45], GOLD, "外部数据库", 549, 664, 19),
      multiline([803, 674, 333, 55], WHITE, ["运行应用和服务的", "节点配置示例"], 968, [696, 720], 19)
    ]
  },
  {
    file: "k3s-production-setup.svg",
    title: "K3s生产环境部署示意",
    description: "代理节点池通过固定注册地址注册，该地址连接服务器节点池。服务器节点连接外部数据库。所有虚线直连关系、注册路径和箭头方向均保留源图。",
    labels: [
      label([492, 126, 129, 31], CREAM, "节点池", 555, 150, 21),
      label([353, 183, 111, 35], GOLD, "代理1", 408, 209, 21),
      label([500, 183, 111, 35], GOLD, "代理2", 555, 209, 21),
      label([646, 183, 111, 35], GOLD, "代理N", 702, 209, 21),
      label([839, 268, 107, 33], WHITE, "注册", 892, 292, 21),
      multiline([890, 356, 132, 79], GOLD, ["固定注册", "地址"], 956, [387, 417], 23),
      label([351, 491, 116, 33], GOLD, "服务器1", 408, 515, 20),
      label([498, 491, 116, 33], GOLD, "服务器2", 555, 515, 20),
      label([644, 491, 116, 33], GOLD, "服务器N", 702, 515, 20),
      // Split masks preserve the vertical database connection between the words.
      { box: [486, 630, 59, 29], fill: CREAM, lines: [] },
      label([565, 630, 51, 29], CREAM, "节点池", 486, 651, 21),
      label([596, 730, 240, 30], WHITE, "外部数据库", 695, 753, 22),
      label([596, 758, 245, 23], WHITE, "MySQL、PostgreSQL或etcd", 699, 775, 13.5, 400)
    ]
  }
];

function build(diagram) {
  const sourcePath = path.join(SOURCE, diagram.file);
  const source = fs.readFileSync(sourcePath, "utf8");
  const rootTag = source.match(/<svg\b[\s\S]*?>/)[0];
  const viewBox = rootTag.match(/\bviewBox="([^"]+)"/)[1].trim().split(/\s+/).map(Number);
  assert.equal(viewBox.length, 4);
  const [minX, minY, width, height] = viewBox;
  // The reference screenshots use a 1350 x 900 SVG viewport with xMidYMid meet.
  // Convert screenshot positions back into source viewBox coordinates exactly.
  const scale = Math.min(1350 / width, 900 / height);
  const offsetX = (1350 - width * scale) / 2;
  const offsetY = (900 - height * scale) / 2;
  const translateX = minX - offsetX / scale;
  const translateY = minY - offsetY / scale;
  const cleanedRoot = rootTag.replace(/\s(?:width|height|x|y|preserveAspectRatio|role|aria-labelledby)="[^"]*"/g, "");
  const accessibleRoot = cleanedRoot.replace(/>$/, ` width="1350" height="${1350 * height / width}" preserveAspectRatio="xMidYMid meet" role="img" aria-labelledby="zh-title zh-description">`);
  const hash = crypto.createHash("sha256").update(source).digest("hex");
  const overlay = diagram.labels.map((entry, i) => {
    const [x, y, w, h] = entry.box;
    const texts = entry.lines.map((line) => `<text x="${line.x}" y="${line.y}" font-size="${line.size}" font-weight="${line.weight}" text-anchor="middle" fill="${INK}">${xml(line.text)}</text>`).join("\n");
    return `<g id="zh-label-${i + 1}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${entry.fill}" aria-hidden="true"/>\n${texts}</g>`;
  }).join("\n");
  const additions = `\n<title id="zh-title">${xml(diagram.title)}</title>\n<desc id="zh-description">${xml(diagram.description)}</desc>\n<metadata>Manually translated Chinese label overlay. Original source SHA-256: ${hash}. Source geometry and viewBox preserved.</metadata>\n<g id="zh-label-overlay" transform="translate(${translateX} ${translateY}) scale(${1 / scale})" font-family="${FONT}" style="font-style:normal;font-variant:normal;letter-spacing:0">\n${overlay}\n</g>\n`;
  let result = source.replace(rootTag, accessibleRoot);
  const end = result.lastIndexOf("</svg>");
  assert(end > 0);
  result = result.slice(0, end) + additions + result.slice(end);
  for (const tag of ["path", "line", "polyline", "polygon", "circle", "ellipse"]) {
    const pattern = new RegExp(`<${tag}\\b`, "g");
    assert.equal((source.match(pattern) || []).length, (result.match(pattern) || []).length, `${diagram.file}: ${tag} geometry changed`);
  }
  assert(!/<(?:image|script|foreignObject)\b/i.test(result), `${diagram.file}: unexpected external or executable element`);
  fs.writeFileSync(path.join(ROOT, diagram.file), result, "utf8");
  return { file: diagram.file, translatedLabels: diagram.labels.filter((item) => item.lines.length).length, textLines: diagram.labels.reduce((n, item) => n + item.lines.length, 0), sourceSha256: hash, paths: (source.match(/<path\b/g) || []).length };
}

function render() {
  const chrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
  const profile = fs.mkdtempSync(path.join(ROOT, ".chrome-render-"));
  try {
    for (const diagram of diagrams) {
      const url = new URL(`file:///${path.join(ROOT, "preview.html").replace(/\\/g, "/")}`);
      url.searchParams.set("diagram", diagram.file);
      const screenshot = path.join(ROOT, diagram.file + ".png");
      const run = spawnSync(chrome, ["--headless=new", "--disable-gpu", "--disable-breakpad", "--disable-crash-reporter", "--disable-crashpad", "--no-first-run", "--no-default-browser-check", "--allow-file-access-from-files", "--hide-scrollbars", "--user-data-dir=" + profile, "--window-size=1440,1000", "--virtual-time-budget=1500", "--screenshot=" + screenshot, url.href], { timeout: 30000, encoding: "utf8" });
      if (run.error) throw run.error;
      if (run.status !== 0 || !fs.existsSync(screenshot)) throw new Error(`Chrome render failed for ${diagram.file}: ${run.stderr}`);
      console.log(`Chrome preview: ${diagram.file}.png`);
    }
  } finally {
    const resolved = path.resolve(profile);
    assert(resolved.startsWith(path.resolve(ROOT) + path.sep) && path.basename(resolved).startsWith(".chrome-render-"));
    try { fs.rmSync(resolved, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }); }
    catch (error) { console.warn(`Chrome scratch profile cleanup: ${error.message}`); }
  }
}

console.log(JSON.stringify({ diagrams: diagrams.map(build) }, null, 2));
if (process.argv.includes("--render")) render();
