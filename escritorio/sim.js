/* sim.js: estado dos agentes, modo demo e entrada de eventos reais */
(() => {
'use strict';
const O = window.OFFICE, A = O.agents, boss = O.boss;
const S = O.state = { mode: 'demo', demoOn: true, doubts: [], approvals: [], feed: [], done: 0, meetings: 0, meeting: null, nextMeeting: 0, keyMap: new Map(), seq: 1 };
const subs = [];
O.on = fn => subs.push(fn);
const emit = (t, p) => { for (const f of subs) f(t, p); };
const now = () => performance.now();
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const NORM = s => (s || '').toString().normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const JARVIS = A.find(a => a.dept === 'dir' && !a.slot);
const short = (s, n) => { s = (s || '').toString().replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const isFree = a => !a.slot && a.status === 'idle' && !a.away && !a.path.length;

const TASKS = {
  dir: ['Preparar briefing do dia', 'Revisar metas do trimestre', 'Alinhar prioridades da semana', 'Aprovar orçamento de campanhas'],
  mkt: ['Escrever roteiro de Reels', 'Revisar criativos da campanha', 'Planejar calendário editorial', 'Otimizar anúncios do Meta', 'Publicar artigo no blog', 'Analisar métricas do Instagram', 'Montar newsletter do mês', 'Pesquisar palavras-chave'],
  com: ['Qualificar novos leads', 'Preparar proposta comercial', 'Fazer follow-up de negociações', 'Atualizar funil no CRM', 'Agendar demos da semana', 'Revisar contrato com parceiro'],
  tec: ['Criar endpoint de pedidos', 'Corrigir bug no checkout', 'Escrever testes de integração', 'Revisar políticas de RLS', 'Migrar tabela de clientes', 'Configurar deploy de staging', 'Refatorar autenticação', 'Rodar advisors de segurança'],
  fin: ['Conciliar fatura do cartão', 'Emitir notas fiscais', 'Atualizar fluxo de caixa', 'Revisar contas a pagar', 'Enviar cobranças pendentes'],
  ops: ['Responder fila de suporte', 'Mapear onboarding de clientes', 'Revisar contrato de fornecedor', 'Atualizar base de conhecimento', 'Organizar escala da equipe']
};
const DOUBTS = {
  dir: ['Qual prioridade vem primeiro neste trimestre?', 'Posso liberar verba extra para a campanha?'],
  mkt: ['Posso publicar sem revisão jurídica?', 'Qual tom usar no anúncio de Natal?', 'Mantenho o desconto de 20% na copy?'],
  com: ['Qual o limite de desconto para este cliente?', 'Cliente pediu prazo maior, aceito?', 'Posso enviar a proposta sem o aval da diretoria?'],
  tec: ['Mantenho a coluna legada ou removo?', 'Posso rodar a migração em produção agora?', 'Qual política de RLS vale para o perfil admin?'],
  fin: ['Esta nota entra no mês atual ou no próximo?', 'Cobro o cliente em atraso por e-mail ou ligação?'],
  ops: ['Quais as condições dos 30 dias de garantia?', 'Como o membro pede reembolso?', 'Qual nível de acesso cada produto libera?']
};
const TOOLS_TEC = [['Read', 'src/api/orders.ts'], ['Edit', 'src/lib/auth.ts'], ['Bash', 'npm test'], ['Grep', 'policy'], ['Write', 'supabase/migrations/0042.sql'], ['Bash', 'supabase db lint']];
const CHAT = { dir: 'consultou o painel de metas', mkt: 'redigiu um rascunho', com: 'atualizou o CRM', fin: 'abriu a planilha de lançamentos', ops: 'consultou a base de conhecimento' };

{ const GT = ['Organizar as tarefas da semana', 'Revisar a entrega de ontem', 'Preparar um resumo para a diretoria', 'Pesquisar referências', 'Escrever o rascunho', 'Conferir os números do mês', 'Atualizar a documentação'], GD = ['Posso seguir sem a sua revisão?', 'Qual destas duas opções você prefere?', 'O prazo continua o mesmo?'];
  for (const k of Object.keys(O.DEPTS)) if (k !== 'dir') { TASKS[k] = GT; DOUBTS[k] = GD; CHAT[k] = 'avançou na tarefa'; } }
/* ---------- log ---------- */
function log(a, text, kind) {
  S.feed.push({ t: new Date(), who: a ? { name: a.name, color: a.isBoss ? '#ffffff' : a.color } : null, text, kind: kind || '' });
  if (S.feed.length > 80) S.feed.shift();
  emit('log');
}
O.log = log;

/* ---------- task lifecycle ---------- */
function startTask(a, title, opts = {}) {
  if (a.lounge) { a.lounge.taken = null; a.lounge = null; if (a.away) O.goHome(a); }
  a.task = { title, t0: now(), dur: opts.dur || (9000 + Math.random() * 16000), live: !!opts.live, last: now() };
  a.status = 'working';
  if (title && title !== 'trabalhando') a.say = title;
  if (!opts.silent) log(a, 'começou: ' + title);
  emit('change');
}
/* fala do balão: o que o agente está fazendo agora, em português */
function toolSay(tool, text) {
  const t = String(tool || ''), f = text ? ' ' + text : '';
  if (/supabase/i.test(t)) return 'consultando o banco';
  if (/browser|chrome/i.test(t)) return 'conferindo no navegador';
  if (/^mcp__/.test(t)) return 'usando ' + t.split('__').pop().replace(/_/g, ' ');
  const V = { Read: 'lendo', Edit: 'editando', MultiEdit: 'editando', Write: 'escrevendo', NotebookEdit: 'editando', Grep: 'procurando', Glob: 'procurando arquivos', Bash: 'rodando', WebFetch: 'lendo a página', WebSearch: 'pesquisando', Agent: 'delegando', Task: 'delegando', Skill: 'usando a skill' };
  if (V[t]) return V[t] + (t === 'Glob' || t === 'WebFetch' ? '' : f);
  return 'usando ' + t + f;
}
function completeTask(a, silent) {
  const title = a.task && a.task.title;
  a.status = 'idle'; a.task = null; a.done++; S.done++;
  if (!silent) log(a, 'concluiu: ' + (title || 'tarefa'), 'good');
  emit('change');
}
function raiseDoubt(a, text, live) {
  const d = { id: S.seq++, agent: a, text, t: new Date(), live: !!live };
  S.doubts.push(d); a.status = 'blocked';
  log(a, 'tem uma dúvida: ' + text);
  emit('change'); return d;
}
O.answerDoubt = function (d, reply) {
  const i = S.doubts.indexOf(d); if (i < 0) return;
  S.doubts.splice(i, 1);
  const a = d.agent;
  if (reply) log(boss, 'respondeu a ' + a.name + ': ' + reply);
  if (a.status === 'blocked') { a.status = 'working'; if (a.task) { a.task.t0 = now() - a.task.dur + 2500; a.task.last = now(); } else a.status = 'idle'; }
  emit('change');
};
function freeSpot() { return S.seq; }   /* sem sala do chefe: o pedido fica na mesa do agente, sem limite de vagas */
function askApproval(a, text, live) {
  const spot = freeSpot(); if (spot < 0) return null;
  /* pede a decisão da própria mesa, sem levantar */
  const p = { id: S.seq++, agent: a, text, spot, t: new Date(), live: !!live, arrived: true };
  S.approvals.push(p); a.status = 'approval';
  log(a, 'pediu decisão: ' + text);
  emit('change'); return p;
}
O.resolveApproval = function (p, ok) {
  const i = S.approvals.indexOf(p); if (i < 0) return;
  S.approvals.splice(i, 1);
  const a = p.agent;
  log(boss, (ok ? 'aprovou' : 'recusou') + ': ' + p.text, ok ? 'good' : 'bad');
  O.goHome(a, () => { if (ok && a.task) { a.status = 'working'; a.task.t0 = now() - a.task.dur + 3000; a.task.last = now(); } else { a.status = 'idle'; a.task = null; } emit('change'); });
  a.status = ok && a.task ? 'working' : 'idle'; emit('change');
};

/* ---------- meetings ---------- */
function convene(list, topic) {
  if (S.meeting) return false;
  list = list.filter(a => a.status !== 'approval' && a.status !== 'blocked' && a.status !== 'meeting').slice(0, O.seats.length);
  if (list.length < 2) return false;
  const M = S.meeting = { agents: list, arrived: 0, topic, start: now(), end: 0 };
  S.meetings++;
  log(null, 'Reunião convocada: ' + topic + ' (' + list.length + ' pessoas)');
  list.forEach((a, i) => {
    a.prevStatus = a.status; a.status = 'meeting';
    const s = O.seats[i];
    O.walk(a, { x: s.x, y: s.y, tx: s.tx, ty: s.ty, face: s.face, pose: 'sit' }, () => { M.arrived++; if (M.arrived === list.length) M.end = now() + 10000 + Math.random() * 6000; });
  });
  emit('change'); return true;
}
O.convene = function (topic) {
  const byDept = {}; for (const a of A) if (!a.slot && a.status !== 'blocked' && a.status !== 'approval') (byDept[a.dept] = byDept[a.dept] || []).push(a);
  const ds = Object.keys(byDept).sort(() => Math.random() - .5).slice(0, 2);
  const list = [];
  for (const d of ds) list.push(...byDept[d].sort(() => Math.random() - .5).slice(0, 4));
  const names = ds.map(d => O.DEPTS[d].name).join(' + ');
  return convene(list, topic || names);
};
function endMeeting() {
  const M = S.meeting; S.meeting = null;
  log(null, 'Reunião encerrada: ' + M.topic);
  for (const a of M.agents) O.goHome(a, () => { a.status = (a.task && a.prevStatus === 'working') ? 'working' : 'idle'; if (a.status === 'idle') a.task = null; emit('change'); });
  emit('change');
}

/* ---------- demo ---------- */
function resolveTask(a) {
  const r = Math.random();
  if (r < .16 && S.doubts.length < 8) raiseDoubt(a, pick(DOUBTS[a.dept]));
  else if (r < .24 && S.approvals.length < 3 && freeSpot() >= 0) askApproval(a, 'aprovar: ' + a.task.title.toLowerCase());
  else completeTask(a);
}
function chatter(a) {
  log(a, CHAT[a.dept]);
}
function demoTick() {
  if (S.mode !== 'demo' || !S.demoOn) return;
  const t = now();
  const working = A.filter(a => a.status === 'working').length;
  if (working < 15 && Math.random() < .8) { const a = pick(A.filter(isFree)); if (a) startTask(a, pick(TASKS[a.dept])); }
  for (const a of A) if (a.status === 'working' && a.task && !a.away && t - a.task.t0 > a.task.dur) resolveTask(a);
  if (Math.random() < .45) { const w = A.filter(a => a.status === 'working' && !a.away); if (w.length) chatter(pick(w)); }
  /* sem reunião automática: ninguém sai da mesa sozinho */
}
function resetAll() {
  for (const sp of O.loungeSpots) sp.taken = null; for (const a of A) a.lounge = null;
  for (const a of DIRS) if (a.sid) freeDirector(a);
  for (const a of A) { a.path = []; a.cb = null; a.x = a.seat.x; a.y = a.seat.y; a.face = a.seat.face || 'ne'; a.pose = 'sit'; a.away = false; a.status = 'idle'; a.task = null; }
  S.doubts = []; S.approvals = []; S.meeting = null; S.feed = []; S.done = 0; S.meetings = 0;
}
function seedDemo() {
  resetAll();
  const t = now(), pool = A.filter(a => !a.slot).sort(() => Math.random() - .5);
  const nWork = Math.max(1, pool.length - 3);
  for (let i = 0; i < nWork; i++) { const a = pool[i]; startTask(a, pick(TASKS[a.dept]), { silent: true }); a.task.t0 = t - Math.random() * a.task.dur * .7; }
  if (pool[nWork]) { const a = pool[nWork]; startTask(a, pick(TASKS[a.dept]), { silent: true }); raiseDoubt(a, pick(DOUBTS[a.dept])); }
  if (pool[nWork + 1]) { const ap = pool[nWork + 1]; startTask(ap, 'Revisar plano da entrega', { silent: true }); askApproval(ap, 'aprovar: plano da entrega'); }
  S.feed = [];
  log(JARVIS, 'Briefing do dia preparado e pronto para tocar no HUD');
  log(pool[0], 'começou: ' + pool[0].task.title);
  if (pool[1] && pool[1].task) log(pool[1], 'começou: ' + pool[1].task.title);
  emit('change');
}
/* área de descompressão desligada: quem está livre fica sentado na própria mesa */
O.enterDemo = function () { S.mode = 'demo'; S.demoOn = true; seedDemo(); emit('mode'); };
O.setDemo = function (on) { S.demoOn = on; emit('mode'); };
O.enterLive = function () { if (S.mode === 'live') return; S.mode = 'live'; resetAll(); log(null, 'Conectado ao Claude Code. Aguardando eventos.', 'good'); emit('mode'); emit('change'); };

/* ---------- tarefas criadas pela interface (demo) ---------- */
O.assignTask = function (text, deptId, agentId) {
  let a = null;
  if (agentId != null) a = A.find(x => x.id === +agentId);
  if (!a) { const pool = A.filter(x => (!deptId || x.dept === deptId)); a = pick(pool.filter(isFree)) || pick(pool); }
  if (!a) return null;
  if (a.status === 'blocked' || a.status === 'approval' || a.status === 'meeting') { log(null, a.name + ' está ocupado(a) agora. Tente outro agente.', 'bad'); return null; }
  startTask(a, text, { dur: 12000 + Math.random() * 8000 });
  return a;
};

/* ---------- eventos reais (hooks do Claude Code) ---------- */
/* um boneco por subagente de .claude/agents */
/* cada conversa principal do Claude ganha um diretor próprio: o diretor e mais três mesas na Diretoria */
const DIRS = A.filter(a => a.dept === 'dir');
const SID = new Map();
const titleOf = e => short(e.title || '', 40);
function bindDirector(a, e) { a.sid = e.sid; a.seen = now(); if (e.title) { a.title = titleOf(e); a.role = 'Diretor · ' + short(e.title, 60); } }
function freeDirector(a) { SID.delete(a.sid); a.sid = null; a.title = null; a.role = 'Diretor'; if (a.status === 'working') completeTask(a, true); }
function director(e) {
  let a = SID.get(e.sid);
  if (!a) {
    a = DIRS.find(x => !x.sid);
    if (!a) { a = DIRS.slice().sort((p, q) => (p.status === 'idle') - (q.status === 'idle') || p.seen - q.seen).pop(); freeDirector(a); }
    SID.set(e.sid, a); a.status = 'idle'; a.task = null;
    bindDirector(a, e); log(a, 'entrou na conversa ' + (a.title ? '"' + a.title + '"' : 'nova')); return a;
  }
  bindDirector(a, e); return a;
}
O.directors = DIRS;
function resolveAgent(e) {
  if (e.sid && !e.agent && NORM(e.key || 'main') === 'main') return director(e);
  if (e.agent) { const n = NORM(e.agent), a = A.find(x => NORM(x.name) === n); if (a) return a; }
  const key = NORM(e.key || 'main');
  if (S.keyMap.has(key)) return S.keyMap.get(key);
  let a = null;
  if (key === 'main' || key === '') a = JARVIS;
  /* o tipo do subagente (nome do arquivo em .claude/agents) decide a mesa; tipo desconhecido aparece no diretor */
  if (!a) a = A.find(x => x.type && NORM(x.type) === key) || null;
  if (!a && e.dept) { const taken = new Set(S.keyMap.values()), pool = A.filter(x => x.dept === e.dept); a = pool.find(x => !taken.has(x) && x.status === 'idle') || pool[0] || null; }
  if (!a) a = JARVIS;
  S.keyMap.set(key, a);
  return a;
}
O.event = function (e) {
  if (!e || !e.type) return;
  if (S.mode !== 'live') O.enterLive();
  const t = now();
  /* o Claude voltou a se mexer: o pedido de permissão já foi respondido no aplicativo */
  if (e.type === 'tool' || e.type === 'task_start' || e.type === 'task_done' || e.type === 'tool_error') {
    const done = S.approvals.filter(p => p.live && p.kind !== 'question');
    if (done.length) {
      S.approvals = S.approvals.filter(p => !done.includes(p));
      for (const p of done) if (p.agent.status === 'approval') p.agent.status = p.agent.task ? 'working' : 'idle';
    }
  }
  switch (e.type) {
    case 'log': log(null, short(e.text, 120), e.kind); break;
    case 'inbox': log(null, 'Tarefa na fila: ' + short(e.text, 100)); break;
    case 'meeting': { const names = (e.agents || []).map(n => A.find(x => NORM(x.name) === NORM(n))).filter(Boolean); if (names.length > 1) convene(names, e.text || 'alinhamento'); break; }
    case 'task_start': {
      const a = resolveAgent(e);
      /* tarefa nova = a pergunta pendente já foi respondida no Claude Code: tira da Mesa do chefe e das dúvidas */
      if (e.key === 'main' || a.status === 'blocked' || a.status === 'approval') {
        const had = S.approvals.some(p => p.agent === a && p.live) || S.doubts.some(d => d.agent === a && d.live);
        S.approvals = S.approvals.filter(p => !(p.agent === a && p.live));
        S.doubts = S.doubts.filter(d => !(d.agent === a && d.live));
        if (had) { a.status = 'idle'; a.task = null; }
      }
      if (a.status === 'blocked' || a.status === 'approval') break; startTask(a, short(e.text, 600) || 'trabalhando', { live: true }); break; }
    case 'tool': {
      const a = resolveAgent(e);
      if (a.status === 'blocked' || a.status === 'approval') break;
      if (a.status !== 'working') startTask(a, 'trabalhando', { live: true, silent: true });
      a.task.last = t; a.say = e.say || toolSay(e.tool, short(e.text, 400)); log(a, e.say ? short(e.say, 90) : 'usou ' + (e.tool || 'ferramenta') + (e.text ? ' · ' + short(e.text, 60) : '')); break;
    }
    case 'tool_error': { const a = resolveAgent(e); log(a, 'erro em ' + (e.tool || 'ferramenta') + (e.text ? ' · ' + short(e.text, 60) : ''), 'bad'); break; }
    case 'task_done': { const a = resolveAgent(e); if (a.status === 'working') completeTask(a); else if (a.status === 'idle') { a.done++; S.done++; log(a, 'concluiu', 'good'); emit('change'); } break; }
    case 'doubt': { const a = resolveAgent(e); if (a.status !== 'blocked') { if (!a.task) startTask(a, 'aguardando resposta', { live: true, silent: true }); raiseDoubt(a, short(e.text, 1500) || 'preciso de uma orientação', true); } break; }
    case 'approval': { const a = resolveAgent(e); if (a.status !== 'approval') { if (!a.task) startTask(a, 'aguardando decisão', { live: true, silent: true }); const p = askApproval(a, short(e.text, 1500) || 'preciso de uma decisão', true); if (p) p.kind = e.kind || 'perm'; else raiseDoubt(a, short(e.text, 1500), true); } break; }
  }
  emit('change');
};

/* ---------- timers ---------- */
setInterval(demoTick, 1000);
setInterval(() => {
  const t = now();
  const M = S.meeting;
  if (M && ((M.end && t > M.end) || t - M.start > 50000)) endMeeting();
  if (S.mode === 'live') for (const a of A) if (a.status === 'working' && a.task && a.task.live && t - a.task.last > 120000) completeTask(a, true);
  /* conversa parada há 10 minutos: o diretor extra vai embora e a mesa fica livre */
  if (S.mode === 'live') for (const a of DIRS) if (a.sid && a.status === 'idle' && t - a.seen > 600000) { log(a, 'saiu da conversa' + (a.title ? ' "' + a.title + '"' : '')); freeDirector(a); emit('change'); }
  if (S.mode === 'demo') for (const a of A) if (a.status === 'working' && a.task && !a.away && !S.demoOn) a.task.t0 += 300;   // pausa congela o relógio das tarefas
}, 300);

O.metrics = () => ({ total: A.filter(a => !a.slot || a.sid).length, active: A.filter(a => a.status !== 'idle' && (!a.slot || a.sid)).length, work: A.filter(a => a.status === 'working').length, chief: S.approvals.length, doubts: S.doubts.length, done: S.done, meet: S.meetings });
O.enterDemo();
})();
