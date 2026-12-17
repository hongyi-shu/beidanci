import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 安装时就要离线可用的素材：程序本身和四套主打外观。其余外观在空闲时补齐。
const CORE = /campus-whale|lake-|Fraunces-|charis/;
/** 构建时生成 sw.js，写入本次的文件清单，供离线使用 */
const offline = () => ({
  name: 'offline',
  apply: 'build',
  generateBundle(_, bundle) {
    const built = Object.keys(bundle).filter((f) => f !== 'index.html');
    const core = (f) => /\.(js|css)$/.test(f) || CORE.test(f);
    const files = ['./', ...built.filter(core), 'manifest.webmanifest', 'icon-192.png', 'dict/index.json'];
    const extra = [...built.filter((f) => !core(f)), 'plates/index.json'];
    const source = readFileSync('src/sw.js', 'utf8');
    const version = createHash('sha256').update(source + files.join() + extra.join() + Object.values(bundle).map((b) => b.code ?? b.source).join('')).digest('hex').slice(0, 10);
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: source.replace('__VERSION__', version).replace('["__FILES__"]', JSON.stringify(files)).replace('["__EXTRA__"]', JSON.stringify(extra)) });
  },
});

// 浏览器按“协议+域名+端口”隔离数据。端口一变，学习记录就看不到了，所以固定端口。
const server = { port: 5273, strictPort: true };
export default defineConfig({ base: './', plugins: [react(), offline()], server, preview: server });
