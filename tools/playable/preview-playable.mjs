#!/usr/bin/env node
// 本地预览 Playable 单文件 HTML：
//   node tools/playable/preview-playable.mjs [--port 8123]
// 打开浏览器访问 http://127.0.0.1:8123/ 即可查看试玩效果。
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
let port = 8123;
for (let i = 2; i < process.argv.length; i++) {
  if (process.argv[i] === '--port') port = Number(process.argv[++i]) || 8123;
}
const htmlPath = path.join(ROOT, 'build/playable/index.html');
if (!fs.existsSync(htmlPath)) {
  console.error(`未找到 ${htmlPath}，请先运行 npm run playable:build 或点 Cocos 构建按钮`);
  process.exit(1);
}

const server = http.createServer((req, res) => {
  if (req.url === '/' || req.url === '/index.html' || req.url.indexOf('/index.html?') === 0) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(fs.readFileSync(htmlPath));
    return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not Found');
});
server.on('error', (e) => {
  console.error(`[preview-playable] 启动失败: ${e.message}`);
  process.exit(1);
});
server.listen(port, '127.0.0.1', () => {
  console.log(`[preview-playable] 已启动: http://127.0.0.1:${port}/`);
  console.log('  按 Ctrl+C 停止预览');
});
