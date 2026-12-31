// Jalankan game bersama emulator Firebase di komputer ini: `npm run online`.
// Dengan argumen, perintah itu dijalankan selama emulator hidup: `node scripts/online.mjs "vitest run ..."`.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'

const major = (home) => { const r = spawnSync(home ? `${home}/bin/java` : 'java', ['-version'], { encoding: 'utf8' }), m = /version "(\d+)/.exec(r.stderr ?? ''); return m ? Number(m[1]) : 0 }
const homes = [process.env.JAVA_HOME, '/Applications/Android Studio.app/Contents/jbr/Contents/Home', '/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home', '/opt/homebrew/opt/openjdk/libexec/openjdk.jdk/Contents/Home'].filter((h) => h && existsSync(`${h}/bin/java`))
const home = major('') >= 21 ? null : homes.find((h) => major(h) >= 21)
if (home === undefined) { console.error('Emulator Firebase membutuhkan Java 21 atau lebih baru. Pasang dengan: brew install openjdk@21'); process.exit(1) }
const env = { ...process.env, ...(home ? { JAVA_HOME: home, PATH: `${home}/bin:${process.env.PATH}` } : {}) }
const run = process.argv.slice(2).join(' ') || 'npx vite --mode emulator --port 5201 --strictPort'
const child = spawn('firebase', ['emulators:exec', '--only', 'auth,database', '--project', 'demo-liga-senja', run], { stdio: 'inherit', env })
child.on('error', () => { console.error('Firebase CLI belum terpasang. Pasang dengan: npm install -g firebase-tools'); process.exit(1) })
child.on('exit', (c) => process.exit(c ?? 1))
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => child.kill('SIGINT'))
