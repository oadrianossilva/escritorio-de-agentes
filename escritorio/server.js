#!/usr/bin/env node
/* Servidor local do Escritório de Agentes.
   Recebe os hooks do Claude Code em POST /hook e repassa para a página por SSE (/events).
   Uso: node server.js   (PORT=4747 por padrão)
   Escuta só em 127.0.0.1. Não executa nada: apenas mostra o que o Claude Code avisa. */
const http = require('http'), fs = require('fs'), path = require('path');
const PORT = +process.env.PORT || 4747, ROOT = __dirname;
const HOSTS = new Set(['localhost:' + PORT, '127.0.0.1:' + PORT]);
const clients = new Set();
const FILES = { '/': 'index.html', '/index.html': 'index.html', '/scene.js': 'scene.js', '/sim.js': 'sim.js', '/ui.js': 'ui.js', '/time.js': 'time.js' };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };

function broadcast(ev) { const s = 'data: ' + JSON.stringify(ev) + '\n\n'; for (const c of clients) c.write(s); }
const { friendly } = require('./friendly');
const short = (s, n) => { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const base = p => path.basename(String(p || ''));
function summarize(tool, inp) {
  inp = inp || {};
  switch (tool) {
    case 'Bash': return short(inp.command, 400);
    case 'Read': case 'Edit': case 'Write': case 'MultiEdit': case 'NotebookEdit': return base(inp.file_path || inp.notebook_path);
    case 'Grep': case 'Glob': return short(inp.pattern, 200);
    case 'WebFetch': return short(inp.url, 300);
    case 'WebSearch': return short(inp.query, 300);
    default: return short(JSON.stringify(inp), 300);
  }
}
/* Converte o JSON de um hook do Claude Code em evento para a página. */
function mapHook(p) {
  const ev = p.hook_event_name, sub = p.agent_type || null;
  const key = sub || 'main';
  switch (ev) {
    case 'SessionStart': return { type: 'log', text: 'Sessão iniciada em ' + base(p.cwd) };
    case 'UserPromptSubmit': {
      /* mensagens automáticas (relatório de subagente, aviso de outra conversa, tarefa em segundo plano) viram frase curta */
      const pr = String(p.prompt || '').trim();
      if (/^<agent-message|Subagent hand-back/i.test(pr)) return { type: 'task_start', key: 'main', text: 'lendo o relatório do time' };
      if (/^<task-notification/i.test(pr)) return { type: 'task_start', key: 'main', text: 'vendo o resultado de uma tarefa' };
      if (/^<side-sessions-event|^<ci-monitor-event/i.test(pr)) return { type: 'task_start', key: 'main', text: 'vendo o aviso de outra conversa' };
      if (/^<[a-z-]+[ >]/i.test(pr)) return { type: 'task_start', key: 'main', text: 'recebendo um aviso do app' };
      return { type: 'task_start', key: 'main', text: pr };
    }
    case 'PreToolUse': {
      const t = p.tool_name, inp = p.tool_input || {};
      if (t === 'Task' || t === 'Agent') return { type: 'task_start', key: inp.subagent_type || inp.agent_type || 'general-purpose', text: inp.description || inp.prompt };
      return { type: 'tool', key, tool: t, text: summarize(t, inp), say: friendly(t, inp) };
    }
    case 'PostToolUseFailure': return { type: 'tool_error', key, tool: p.tool_name, text: short(p.error, 60), say: 'deu um erro, tentando de novo' };
    case 'SubagentStart': return null;   /* a descrição já chegou no PreToolUse do Agent */
    case 'SubagentStop': return { type: 'task_done', key: sub || 'general-purpose' };
    case 'Stop': return { type: 'task_done', key: 'main' };
    case 'Notification': {
      const kind = p.notification_type, msg = String(p.message || '');
      if (kind === 'permission_prompt') { const m = msg.match(/permission to use (.+)$/i); return { type: 'approval', key: 'main', kind: 'perm', text: m ? 'Pedindo permissão para usar ' + m[1] : 'Pedindo sua permissão' }; }
      if (kind === 'idle_prompt' || /waiting for your input/i.test(msg)) return null;   /* fim normal de resposta: já tratado no Stop */
      return { type: 'doubt', key: 'main', text: msg };
    }
    default: return null;
  }
}
/* Lê o fim da transcrição e devolve a última linha da resposta do Claude, se ela for uma pergunta. */
function lastQuestion(file, cb) {
  const f = path.resolve(String(file || ''));
  if (!/\.jsonl$/.test(f) || !f.startsWith(path.join(require('os').homedir(), '.claude') + path.sep)) return cb(null);
  fs.stat(f, (e, st) => {
    if (e) return cb(null);
    const len = Math.min(st.size, 600000), buf = Buffer.alloc(len);
    fs.open(f, 'r', (e2, fd) => {
      if (e2) return cb(null);
      fs.read(fd, buf, 0, len, st.size - len, () => {
        fs.close(fd, () => { });
        const lines = buf.toString('utf8').split('\n');
        for (let i = lines.length - 1; i >= 0; i--) {
          let o; try { o = JSON.parse(lines[i]); } catch (x) { continue; }
          if (o.type === 'user' && o.message && Array.isArray(o.message.content) && o.message.content.some(c => c.type === 'text')) return cb(null);
          if (o.type !== 'assistant' || !o.message || !Array.isArray(o.message.content)) continue;
          const txt = o.message.content.filter(c => c.type === 'text').map(c => c.text).join('\n').trim();
          if (!txt) continue;
          const last = txt.split('\n').map(s => s.replace(/[*_`#>]/g, '').trim()).filter(Boolean).pop() || '';
          return cb(/\?\s*$/.test(last) ? short(last, 1500) : null);
        }
        cb(null);
      });
    });
  });
}
/* título da conversa (o mesmo da barra lateral do app), lido do fim da transcrição; guarda por 30 s */
const TITLES = new Map();
function titleOf(file) {
  const f = path.resolve(String(file || '')); if (!/\.jsonl$/.test(f) || !f.startsWith(path.join(require('os').homedir(), '.claude') + path.sep)) return '';
  const c = TITLES.get(f); if (c && Date.now() - c.t < 30000) return c.v;
  let v = c ? c.v : '';
  try {
    const st = fs.statSync(f), len = Math.min(st.size, 1500000), buf = Buffer.alloc(len), fd = fs.openSync(f, 'r');
    fs.readSync(fd, buf, 0, len, st.size - len); fs.closeSync(fd);
    const txt = buf.toString('utf8'); let m, last = null;
    const rx = /"(?:customTitle|aiTitle)":"((?:[^"\\]|\\.)*)"/g; while ((m = rx.exec(txt))) last = m[1];
    if (last) { try { v = JSON.parse('"' + last + '"'); } catch (x) { v = last; } }
  } catch (e) { }
  TITLES.set(f, { v, t: Date.now() }); return v;
}
/* evento da conversa principal leva o id e o título da conversa: cada uma vira um diretor na página */
function tag(ev, p) {
  if (ev && ev.key === 'main' && !ev.agent && p.session_id) { ev.sid = String(p.session_id); const t = titleOf(p.transcript_path); if (t) ev.title = t; }
  return ev;
}
function localOk(req) {
  if (!HOSTS.has(req.headers.host || '')) return false;                       // barra DNS rebinding
  const o = req.headers.origin; return !o || o === 'http://localhost:' + PORT || o === 'http://127.0.0.1:' + PORT;
}
function body(req, cb) {
  let d = ''; req.on('data', c => { d += c; if (d.length > 262144) req.destroy(); }); req.on('end', () => { try { cb(JSON.parse(d || '{}')); } catch (e) { cb(null); } });
}
/* ---------- Rotinas (tarefas agendadas do app) ----------
   Lista: vem dos hooks PostToolUse das ferramentas mcp__scheduled-tasks__* e fica em rotinas.json.
   Execuções: lidas (só leitura) dos registros de sessão do app, campo scheduledTaskId. */
const os = require('os');
const ROT_FILE = path.join(ROOT, 'rotinas.json');
const SESS_DIR = path.join(os.homedir(), 'Library', 'Application Support', 'Claude', 'claude-code-sessions');
let ROT = { tasks: [], updatedAt: null };
try { ROT = JSON.parse(fs.readFileSync(ROT_FILE, 'utf8')); } catch (e) { }
const okTask = t => t && typeof t === 'object' && typeof t.taskId === 'string';
if (!ROT || typeof ROT !== 'object' || !Array.isArray(ROT.tasks)) ROT = { tasks: [], updatedAt: null };
ROT.tasks = ROT.tasks.filter(okTask);
let RUNS = {}, CLI2TASK = new Map(), RUNNING = new Map();   /* RUNNING: cliSessionId -> taskId */
const OWNER_RX = [];
function ownerOf(t) { if (t.agent) return t.agent; const s = (t.taskId || '') + ' ' + (t.title || '') + ' ' + (t.description || ''); for (const [rx, n] of OWNER_RX) if (rx.test(s)) return n; return ''; }
function saveRot() { ROT.updatedAt = new Date().toISOString(); fs.writeFile(ROT_FILE, JSON.stringify(ROT, null, 2), () => { }); }
function scanRuns(cb) {
  const runs = {}, map = new Map();
  let dirs = [];
  try { for (const a of fs.readdirSync(SESS_DIR)) for (const b of fs.readdirSync(path.join(SESS_DIR, a))) dirs.push(path.join(SESS_DIR, a, b)); } catch (e) { }
  for (const d of dirs) {
    let files = []; try { files = fs.readdirSync(d).filter(f => /^local_.*\.json$/.test(f)); } catch (e) { }
    for (const f of files) {
      let s; try { s = fs.readFileSync(path.join(d, f), 'utf8'); } catch (e) { continue; }
      if (!s.includes('"scheduledTaskId"')) continue;
      let o; try { o = JSON.parse(s); } catch (e) { continue; }
      if (!o.scheduledTaskId) continue;
      const w = o.turnWrapUp && o.turnWrapUp.description, p = o.postTurnSummary || {};
      (runs[o.scheduledTaskId] = runs[o.scheduledTaskId] || []).push({ at: o.createdAt, end: o.lastTurnEdgeAt || o.lastActivityAt, summary: short(w || p.status_detail || '', 300), status: p.status_category || null, needs: p.needs_action || '', session: o.sessionId });
      if (o.cliSessionId) map.set(o.cliSessionId, o.scheduledTaskId);
    }
  }
  for (const k in runs) runs[k].sort((a, b) => b.at - a.at);
  RUNS = runs; CLI2TASK = map; if (cb) cb();
}
/* próxima execução a partir do cron (min hora dia mês diaSemana, horário local) */
function cronNext(expr, from) {
  const f = String(expr || '').trim().split(/\s+/); if (f.length !== 5) return null;
  const lim = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 6]];
  const parse = (s, [lo, hi]) => { const set = new Set(); for (const part of s.split(',')) { let [r, st] = part.split('/'); st = +st || 1; let a = lo, b = hi; if (r !== '*') { const m = r.split('-'); a = +m[0]; b = m.length > 1 ? +m[1] : (part.includes('/') ? hi : a); } for (let v = a; v <= b; v += st) set.add(v === 7 && hi === 6 ? 0 : v); } return set; };
  const S = f.map((x, i) => parse(x, lim[i])); const d = new Date(from); d.setSeconds(0, 0); d.setMinutes(d.getMinutes() + 1);
  for (let i = 0; i < 60 * 24 * 370; i++) {
    if (S[3].has(d.getMonth() + 1) && S[2].has(d.getDate()) && S[4].has(d.getDay()) && S[1].has(d.getHours()) && S[0].has(d.getMinutes())) return d.toISOString();
    d.setMinutes(d.getMinutes() + 1);
  }
  return null;
}
const RUN_T = new Map();
function routinesState() {
  for (const [k, t0] of RUN_T) if (Date.now() - t0 > 3 * 3600e3) { RUN_T.delete(k); RUNNING.delete(k); }   /* execução sem Stop: some depois de 3 h */
  const now = Date.now(), running = new Set(RUNNING.values());
  return {
    updatedAt: ROT.updatedAt, tasks: ROT.tasks.map(t => {
      const runs = (RUNS[t.taskId] || []).slice(0, 6);
      let next = null;
      if (t.enabled !== false) { if (t.cronExpression) next = (t.nextRunAt && Date.parse(t.nextRunAt) > now) ? t.nextRunAt : cronNext(t.cronExpression, now); else if (t.fireAt && Date.parse(t.fireAt) > now) next = t.fireAt; }
      return { taskId: t.taskId, title: t.title || t.taskId, description: t.description || '', schedule: t.schedule || (t.fireAt ? 'Uma vez' : t.cronExpression || 'Manual'), cron: t.cronExpression || null, oneTime: !t.cronExpression && !!t.fireAt, enabled: t.enabled !== false, next, running: running.has(t.taskId), owner: ownerOf(t), runs, lastRunAt: runs[0] ? new Date(runs[0].at).toISOString() : (t.lastRunAt || null) };
    })
  };
}
const pushRoutines = () => broadcast({ type: 'routines', state: routinesState() });
function toolJSON(r) {
  if (r == null) return null; if (typeof r === 'object' && !Array.isArray(r) && !r.content) return r;
  let txt = r; if (Array.isArray(r)) txt = r.map(c => c && c.text || '').join(''); else if (r.content) txt = Array.isArray(r.content) ? r.content.map(c => c && c.text || '').join('') : r.content;
  if (typeof txt !== 'string') return null; try { return JSON.parse(txt); } catch (e) { const m = txt.match(/\[[\s\S]*\]|\{[\s\S]*\}/); if (m) try { return JSON.parse(m[0]); } catch (e2) { } } return null;
}
/* devolve o nome do agente que deve aparecer para este evento (sessão de rotina), ou null */
function routinesHook(p) {
  const tn = String(p.tool_name || '');
  if (p.hook_event_name === 'PostToolUse' && tn.startsWith('mcp__scheduled-tasks__')) {
    const op = tn.slice('mcp__scheduled-tasks__'.length), inp = p.tool_input || {};
    if (op === 'list_scheduled_tasks') { const raw = toolJSON(p.tool_response), list = Array.isArray(raw) ? raw.filter(okTask) : null; if (list) { const old = new Map(ROT.tasks.map(t => [t.taskId, t])); ROT.tasks = list.map(t => Object.assign({}, t, old.get(t.taskId) && old.get(t.taskId).agent ? { agent: old.get(t.taskId).agent } : {})); saveRot(); } }
    else if (inp.taskId) {
      let t = ROT.tasks.find(x => x.taskId === inp.taskId);
      if (op.startsWith('delete')) ROT.tasks = ROT.tasks.filter(x => x.taskId !== inp.taskId);
      else if (op.startsWith('create') || op.startsWith('update')) {
        if (!t) { t = { taskId: inp.taskId, enabled: true }; ROT.tasks.push(t); }
        for (const k of ['title', 'description', 'cronExpression', 'fireAt', 'enabled']) if (inp[k] !== undefined) t[k] = inp[k];
        if (inp.cronExpression) { delete t.fireAt; delete t.schedule; delete t.nextRunAt; } if (inp.fireAt) { delete t.cronExpression; t.enabled = true; t.schedule = 'Uma vez'; }
      }
      saveRot();
    }
    pushRoutines(); return null;
  }
  const sid = p.session_id; if (!sid) return null;
  const ev = p.hook_event_name;
  if ((ev === 'SessionStart' || ev === 'UserPromptSubmit') && !RUNNING.has(sid)) {
    if (!CLI2TASK.has(sid)) scanRuns();
    const tid = CLI2TASK.get(sid); if (tid) { RUNNING.set(sid, tid); RUN_T.set(sid, Date.now()); pushRoutines(); }
  }
  const tid = RUNNING.get(sid); if (!tid) return null;
  const t = ROT.tasks.find(x => x.taskId === tid) || { taskId: tid };
  if (ev === 'Stop' || ev === 'SessionEnd') { RUNNING.delete(sid); setTimeout(() => scanRuns(pushRoutines), 1500); }
  return ownerOf(t);
}
scanRuns(); setInterval(() => scanRuns(pushRoutines), 60000);

const handler = (req, res) => {
  const url0 = req.url.split('?')[0];
  res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('x-frame-options', 'DENY'); res.setHeader('cross-origin-resource-policy', 'same-origin'); res.setHeader('referrer-policy', 'no-referrer');
  res.setHeader('content-security-policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  /* só a própria página fala com o servidor: outro site aberto no navegador não lê nem envia nada */
  if (!localOk(req) || req.headers['sec-fetch-site'] === 'cross-site') { res.writeHead(403); return res.end(); }
  const url = url0;
  if (req.method === 'GET' && FILES[url]) {
    const f = path.join(ROOT, FILES[url]);
    return fs.readFile(f, (e, buf) => { if (e && url === '/time.js') { res.writeHead(200, { 'content-type': TYPES['.js'], 'cache-control': 'no-store' }); return res.end('/* sem time montado: rode /montar-time */'); } if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': TYPES[path.extname(f)], 'cache-control': 'no-store' }); res.end(buf); });
  }
  if (url === '/favicon.ico') { res.writeHead(204); return res.end(); }
  if (req.method === 'GET' && url === '/events') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
    res.write('retry: 3000\n\n'); clients.add(res); req.on('close', () => clients.delete(res)); return;
  }
  if (req.method === 'GET' && url === '/routines') { res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); return res.end(JSON.stringify(routinesState())); }
  if (req.method === 'POST' && url === '/hook') {
    return body(req, p => {
      res.writeHead(204); res.end(); if (!p || typeof p !== 'object' || Array.isArray(p)) return;
      try {
      /* rotinas: lista vinda das ferramentas de agendamento; sessão de rotina aparece no boneco responsável */
      const who = routinesHook(p);
      if (p.hook_event_name === 'PostToolUse') return;
      if (who) { const ev = mapHook(p); if (ev) { if (ev.key === 'main') ev.agent = who; broadcast(ev); } return; }
      /* resposta que termina em pergunta vira pedido na Mesa do chefe */
      if (p.hook_event_name === 'Stop' && p.transcript_path) {
        return lastQuestion(p.transcript_path, q => broadcast(tag(q ? { type: 'approval', key: 'main', kind: 'question', text: q } : mapHook(p), p)));
      }
      const ev = tag(mapHook(p), p); if (ev) broadcast(ev);
      } catch (e) { /* evento fora do formato: ignora, o servidor continua de pé */ }
    });
  }
  res.writeHead(404); res.end();
};
const server = http.createServer(handler);
setInterval(() => { for (const c of clients) c.write(': ping\n\n'); }, 20000);
server.listen(PORT, '127.0.0.1', () => {
  console.log('Escritório de Agentes em http://localhost:' + PORT);
});
