#!/usr/bin/env node
/* Hook do Claude Code: lê o JSON do evento no stdin e entrega ao servidor local. Nunca bloqueia nem falha.
   Com --global (ganchos em ~/.claude/settings.json): repassa conversas de qualquer projeto, menos as que estão
   numa pasta que já tem os ganchos do projeto (o projeto principal e as cópias que o app cria). Assim não duplica. */
const http = require('http'), fs = require('fs'), path = require('path');
const GLOBAL = process.argv.includes('--global');
function projectHasHook(dir) {
  for (let d = dir, i = 0; d && i < 12; d = path.dirname(d), i++) {
    try { if (fs.readFileSync(path.join(d, '.claude', 'settings.json'), 'utf8').includes(path.basename(__dirname) + '/hook.js')) return true; } catch (e) { }
    if (fs.existsSync(path.join(d, '.git'))) return false;   /* raiz do repositório ou da cópia: para aqui */
    if (d === path.dirname(d)) return false;
  }
  return false;
}
let d = '';
process.stdin.on('data', c => { d += c; });
process.stdin.on('end', () => {
  if (!d.trim()) process.exit(0);
  if (GLOBAL) {
    let p; try { p = JSON.parse(d); } catch (e) { process.exit(0); }
    const cwd = String(p.cwd || '');
    if (!cwd || projectHasHook(cwd)) process.exit(0);
  }
  const req = http.request({ host: '127.0.0.1', port: +process.env.OFFICE_PORT || 4747, path: '/hook', method: 'POST', headers: { 'content-type': 'application/json' }, timeout: 400 }, r => { r.resume(); r.on('end', () => process.exit(0)); });
  req.on('error', () => process.exit(0));
  req.on('timeout', () => { req.destroy(); process.exit(0); });
  req.end(d);
});
