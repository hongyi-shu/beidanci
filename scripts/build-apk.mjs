// 打安卓安装包：npm run apk
// 安卓构建工具不支持中文路径，所以先复制到纯英文的临时目录再构建。
import { execSync } from 'node:child_process';
import { cpSync, copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve('.');
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const work = process.env.BEIDANCI_WORK ?? join(realpathSync.native(tmpdir()), 'beidanci-apk');
// Windows 上 Java 有时不能在系统临时目录里建本地套接字，换到用户的 .gradle 目录
const sockets = join(homedir(), '.gradle', 'tmp');
mkdirSync(sockets, { recursive: true });
const run = (cmd, cwd = root) => execSync(cmd, { cwd, stdio: 'inherit', env: { ...process.env, JAVA_TOOL_OPTIONS: `-Djdk.net.unixdomain.tmpdir=${sockets}`, BEIDANCI_SIGNING: join(root, 'android-signing', 'signing.properties') } });

run('npm run build');
run('npx cap sync android');
for (const d of ['android/app/src', 'node_modules']) rmSync(join(work, d), { recursive: true, force: true });
mkdirSync(join(work, 'node_modules'), { recursive: true });
cpSync('android', join(work, 'android'), { recursive: true, filter: (p) => !/[\\/](build|\.gradle)$/.test(p) });
for (const d of ['@capacitor', '@capacitor-community']) cpSync(join('node_modules', d), join(work, 'node_modules', d), { recursive: true });
copyFileSync('package.json', join(work, 'package.json'));
run(process.platform === 'win32' ? '.\\gradlew.bat assembleRelease --console=plain' : 'sh ./gradlew assembleRelease', join(work, 'android'));
const out = join(work, 'android/app/build/outputs/apk/release');
const apk = ['app-release.apk', 'app-release-unsigned.apk'].map((f) => join(out, f)).find(existsSync);
copyFileSync(apk, `背单词-${version}.apk`);
console.log(`完成：背单词-${version}.apk${apk.includes('unsigned') ? '（未签名，不能安装）' : ''}`);
