/* ui.js: laço de render, câmera, HUD, janelas e conexão ao vivo */
(() => {
'use strict';
const O = window.OFFICE, S = O.state, A = O.agents;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const stage = $('stage'), world = $('world');
const STATUS = { idle: 'Livre', working: 'Trabalhando', blocked: 'Com dúvida', approval: 'Aguardando o chefe', meeting: 'Em reunião' };
const SCOL = { idle: '#555b80', working: '#4ade80', blocked: '#ff5c6c', approval: '#fbbf24', meeting: '#7aa2ff' };
const isLocal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

/* ---------- câmera ---------- */
const cam = { s: 1, tx: 0, ty: 0, fit: 1 };
function applyCam() { world.style.transform = 'translate(' + cam.tx + 'px,' + cam.ty + 'px) scale(' + cam.s + ')'; }
function fitCam() {
  const w = stage.clientWidth, h = stage.clientHeight;
  cam.fit = Math.min(w / O.CW, h / O.CH) * .98; cam.s = cam.fit;
  cam.tx = (w - O.CW * cam.s) / 2; cam.ty = (h - O.CH * cam.s) / 2 - 6; applyCam();
}
function zoomAt(f, cx, cy) {
  const ns = Math.max(cam.fit * .6, Math.min(cam.fit * 5, cam.s * f)), k = ns / cam.s;
  cam.tx = cx - (cx - cam.tx) * k; cam.ty = cy - (cy - cam.ty) * k; cam.s = ns; applyCam();
}
addEventListener('resize', fitCam); fitCam();
stage.addEventListener('wheel', e => { e.preventDefault(); const r = stage.getBoundingClientRect(); zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
$('zIn').onclick = () => zoomAt(1.25, stage.clientWidth / 2, stage.clientHeight / 2);
$('zOut').onclick = () => zoomAt(.8, stage.clientWidth / 2, stage.clientHeight / 2);
$('zFit').onclick = fitCam;

/* ---------- ponteiro: arrastar, passar o mouse, clicar ---------- */
const tip = $('tip'); let drag = null;
function worldXY(e) { const r = world.getBoundingClientRect(), k = r.width / O.CW; return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; }
stage.addEventListener('pointerdown', e => { if (e.target.closest('.panel,.bar,#zoom,.modal')) return; drag = { x: e.clientX, y: e.clientY, tx: cam.tx, ty: cam.ty, moved: false }; stage.setPointerCapture(e.pointerId); });
stage.addEventListener('pointermove', e => {
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) { drag.moved = true; stage.classList.add('drag'); tip.style.display = 'none'; }
    if (drag.moved) { cam.tx = drag.tx + dx; cam.ty = drag.ty + dy; applyCam(); return; }
  }
  if (e.target.closest('.panel,.bar,#zoom,.modal')) { O.hover = null; tip.style.display = 'none'; return; }
  const [wx, wy] = worldXY(e), a = O.pick(wx, wy);
  O.hover = a;
  if (a) {
    const st = a.status || 'idle';
    tip.innerHTML = '<b>' + esc(a.name) + '</b> <span class="d">' + esc(a.role) + '</span><br><span class="d">' + esc(O.DEPTS[a.dept].name) + (a.isBoss ? '' : ' · ' + esc(a.engine)) + '</span>' +
      (a.isBoss ? '' : '<br><span class="dot" style="background:' + SCOL[st] + '"></span>' + STATUS[st] + (a.task ? '<br><span class="d">' + esc(a.task.title) + '</span>' : '') + '<br><span class="d">' + a.done + ' concluídas</span>');
    tip.style.display = 'block';
    const r = stage.getBoundingClientRect();
    tip.style.left = Math.min(e.clientX - r.left + 14, r.width - 240) + 'px'; tip.style.top = Math.min(e.clientY - r.top + 14, r.height - 110) + 'px';
  } else if (O.pickBoard(wx, wy)) {
    const on = ROUT.tasks.filter(t => t.enabled), run = on.filter(t => t.running).length;
    tip.innerHTML = '<b>Quadro de rotinas</b><br><span class="d">' + on.length + ' ligada' + (on.length === 1 ? '' : 's') + (run ? ' · ' + run + ' rodando agora' : '') + '</span><br><span class="d">Clique para ver</span>';
    tip.style.display = 'block'; const r = stage.getBoundingClientRect();
    tip.style.left = Math.min(e.clientX - r.left + 14, r.width - 240) + 'px'; tip.style.top = Math.min(e.clientY - r.top + 14, r.height - 110) + 'px';
  } else tip.style.display = 'none';
  stage.style.cursor = (a || O.pickBoard(wx, wy)) ? 'pointer' : '';
});
stage.addEventListener('pointerup', e => {
  const d = drag; drag = null; stage.classList.remove('drag');
  if (!d || d.moved) return;
  const [wx, wy] = worldXY(e), a = O.pick(wx, wy);
  if (a && !a.isBoss) { O.selected = a; agentCard(a); }
  else if (O.pickBoard(wx, wy)) { routOff = false; routinesModal(); }
});
stage.addEventListener('pointerleave', () => { O.hover = null; tip.style.display = 'none'; });

/* ---------- laço principal ---------- */
let last = performance.now(), acc = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min(.1, (t - last) / 1000); last = t; acc += dt;
  O.step(dt);
  if (acc >= 1 / 30) { O.render(t); acc = 0; }
}
requestAnimationFrame(frame);

/* ---------- HUD ---------- */
const hhmm = d => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
function renderFeed() {
  const l = $('feedList'), items = S.feed.slice(-7);
  l.innerHTML = items.map(f => '<li class="' + (f.kind === 'bad' || f.kind === 'good' ? f.kind : '') + '"><time>' + hhmm(f.t) + '</time>' + (f.who ? '<b style="color:' + hexc(f.who.color) + '">' + esc(f.who.name) + '</b>' : '<b style="color:#7aa2ff">Escritório</b>') + '<span>' + esc(f.text) + '</span></li>').join('');
}
function hexc(c) { return /^#[0-9a-f]{3,8}$/i.test(String(c)) ? c : '#8b90b0'; }
function avatar(a) { return '<span class="av" style="background:' + hexc(a.color) + '">' + esc(a.name[0]) + '</span>'; }
/* só troca o HTML quando muda, para não engolir o clique no meio da atualização */
function setHTML(el, html) { if (el._h === html) return false; el._h = html; el.innerHTML = html; return true; }
function renderDoubts() {
  const d = S.doubts, box = $('dList');
  $('dCount').textContent = d.length;
  if (!d.length) { setHTML(box, '<div class="empty">Nenhuma dúvida no momento.</div>'); return; }
  if (!setHTML(box, d.slice(0, 3).map(x => '<div class="row">' + avatar(x.agent) + '<div class="t open" role="button" tabindex="0" title="Clique para ler inteiro" data-d="' + x.id + '"><div class="clamp">' + esc(x.text) + '</div><div>' + esc(x.agent.name) + ' · ' + esc(x.agent.role) + '</div></div><button class="btn" data-d="' + x.id + '" type="button">' + (S.mode === 'live' ? 'Ver' : 'Responder') + '</button></div>').join('') + (d.length > 3 ? '<div class="more">e mais ' + (d.length - 3) + '</div>' : ''))) return;
  box.querySelectorAll('[data-d]').forEach(b => b.onclick = () => answerModal(S.doubts.find(x => x.id === +b.dataset.d)));
}
function renderChief() {
  const p = S.approvals, box = $('cList');
  $('cCount').textContent = p.length;
  if (!p.length) { setHTML(box, '<div class="empty">Nenhum pedido esperando decisão.</div>'); return; }
  if (!setHTML(box, p.map(x => '<div class="row">' + avatar(x.agent) + '<div class="t open" role="button" tabindex="0" title="Clique para ler inteiro" data-v="' + x.id + '"><div class="clamp">' + esc(x.text) + '</div><div>' + esc(x.agent.name) + (x.arrived ? ' · na sua mesa' : ' · a caminho') + '</div></div>' +
    (S.mode === 'live' ? '<button class="btn" data-ok="' + x.id + '" type="button">Dispensar</button>' : '<button class="btn ok" data-ok="' + x.id + '" type="button">Sim</button><button class="btn no" data-no="' + x.id + '" type="button">Não</button>') + '</div>').join(''))) return;
  box.querySelectorAll('[data-ok]').forEach(b => b.onclick = () => O.resolveApproval(S.approvals.find(x => x.id === +b.dataset.ok), true));
  box.querySelectorAll('[data-no]').forEach(b => b.onclick = () => O.resolveApproval(S.approvals.find(x => x.id === +b.dataset.no), false));
  box.querySelectorAll('[data-v]').forEach(b => { const go = () => chiefModal(S.approvals.find(x => x.id === +b.dataset.v)); b.onclick = go; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }; });
}
function chiefModal(x) {
  if (!x) return; const a = x.agent, live = S.mode === 'live';
  openModal(x.kind === 'question' ? 'Pergunta para você' : 'Pedido na sua mesa', '<div class="row" style="border:0;padding:0">' + avatar(a) + '<div class="t"><div class="full">' + esc(x.text) + '</div><div>' + esc(a.name) + ' · ' + esc(a.role) + '</div></div></div>' +
    (live ? '<p>Responda no app do Claude, na conversa onde a sessão está rodando. Quando você responder, o pedido sai daqui sozinho.</p><div class="acts"><button class="ghost" id="cmClose" type="button">Fechar</button><button class="go" id="cmOk" type="button">Dispensar</button></div>'
      : '<div class="acts"><button class="ghost" id="cmNo" type="button">Não</button><button class="go" id="cmOk" type="button">Sim</button></div>'), body => {
    const c = body.querySelector('#cmClose'); if (c) c.onclick = closeModal;
    body.querySelector('#cmOk').onclick = () => { O.resolveApproval(x, true); closeModal(); };
    const n = body.querySelector('#cmNo'); if (n) n.onclick = () => { O.resolveApproval(x, false); closeModal(); };
  });
}
function renderMetrics() {
  const m = O.metrics();
  $('mActive').textContent = m.active + '/' + m.total; $('mWork').textContent = m.work; $('mChief').textContent = m.chief;
  $('mDoubts').textContent = m.doubts; $('mDone').textContent = m.done; $('mMeet').textContent = m.meet;
}
function renderMode() {
  const live = S.mode === 'live';
  $('mode').classList.toggle('live', live);
  $('modeTxt').textContent = live ? 'Ao vivo · Claude Code' : (S.demoOn ? 'Demonstração' : 'Demonstração pausada');
  $('feedMode').textContent = live ? 'ao vivo' : 'demo';
}
let pend = false;
function refresh() { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; renderFeed(); renderDoubts(); renderChief(); renderMetrics(); renderMode(); }); }
O.on((t) => { refresh(); });
setInterval(refresh, 1000); refresh();

/* ---------- janelas ---------- */
const modal = $('modal'); let onClose = null;
function openModal(title, html, bind) {
  $('mTitle').textContent = title; $('mBody').innerHTML = html; modal.hidden = false;
  if (bind) bind($('mBody'));
  const f = $('mBody').querySelector('textarea,select,input') || $('mClose'); if (f) f.focus({ preventScroll: true });
}
function closeModal() { modal.hidden = true; $('mBody').innerHTML = ''; O.selected = null; stage.scrollTop = 0; stage.scrollLeft = 0; }
$('mClose').onclick = closeModal;
modal.addEventListener('pointerdown', e => { if (e.target === modal) closeModal(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });
function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; stage.appendChild(t); setTimeout(() => t.remove(), 2600); }

function answerModal(d) {
  if (!d) return; const a = d.agent, live = S.mode === 'live';
  openModal(live ? 'Dúvida do agente' : 'Responder dúvida', '<div class="row" style="border:0;padding:0">' + avatar(a) + '<div class="t"><div style="white-space:normal;font-size:12px">' + esc(d.text) + '</div><div>' + esc(a.name) + ' · ' + esc(a.role) + ' · ' + esc(O.DEPTS[a.dept].name) + '</div></div></div>' +
    (live ? '<p>Esta dúvida vem do Claude Code. Responda no terminal onde a sessão está rodando; aqui você só dispensa o aviso.</p><div class="acts"><button class="go" id="dlOk" type="button">Dispensar</button></div>'
      : '<label>Sua resposta<textarea id="dlText" placeholder="Escreva a orientação para o agente"></textarea></label><div class="chips">' + ['Sim, pode seguir', 'Não, ajuste e me mostre antes', 'Pergunte à diretoria'].map(c => '<button class="chip" type="button">' + c + '</button>').join('') + '</div><div class="acts"><button class="ghost" id="dlCancel" type="button">Cancelar</button><button class="go" id="dlGo" type="button">Responder</button></div>'), body => {
    if (live) { body.querySelector('#dlOk').onclick = () => { O.answerDoubt(d, ''); closeModal(); }; return; }
    body.querySelectorAll('.chip').forEach(c => c.onclick = () => body.querySelector('#dlText').value = c.textContent);
    body.querySelector('#dlCancel').onclick = closeModal;
    body.querySelector('#dlGo').onclick = () => { const v = body.querySelector('#dlText').value.trim(); if (!v) { body.querySelector('#dlText').focus(); return; } O.answerDoubt(d, v); closeModal(); };
  });
}
function doubtsModal() {
  const rows = S.doubts.map(x => '<div class="row">' + avatar(x.agent) + '<div class="t"><div style="white-space:normal">' + esc(x.text) + '</div><div>' + esc(x.agent.name) + ' · ' + esc(x.agent.role) + '</div></div><button class="btn" data-d="' + x.id + '" type="button">' + (S.mode === 'live' ? 'Ver' : 'Responder') + '</button></div>').join('') || '<div class="empty">Nenhuma dúvida no momento.</div>';
  openModal('Dúvidas da equipe (' + S.doubts.length + ')', rows, body => body.querySelectorAll('[data-d]').forEach(b => b.onclick = () => answerModal(S.doubts.find(x => x.id === +b.dataset.d))));
}
function agentCard(a) {
  openModal(a.name, '<div class="row" style="border:0;padding:0">' + avatar(a) + '<div class="t"><div style="font-size:12px">' + esc(a.role) + '</div><div>' + esc(O.DEPTS[a.dept].name) + ' · motor ' + esc(a.engine) + '</div></div></div>' +
    '<p><span class="dot" style="background:' + SCOL[a.status] + '"></span>' + STATUS[a.status] + '</p>' +
    (a.task && a.task.title && a.task.title !== 'trabalhando' ? '<div class="lbl2">Tarefa</div><div class="full box">' + esc(a.task.title) + '</div>' : '') +
    (a.status === 'working' && a.say && (!a.task || a.say !== a.task.title) ? '<div class="lbl2">Fazendo agora</div><div class="full box mono">' + esc(a.say) + '</div>' : '') +
    '<p>' + a.done + ' tarefas concluídas nesta sessão.</p>' +
    '<div class="acts"><button class="ghost" id="acClose" type="button">Fechar</button></div>', body => {
    body.querySelector('#acClose').onclick = closeModal;
  });
}
function orgModal() {
  const html = '<div class="tree">' + Object.entries(O.DEPTS).filter(([k]) => A.some(a => a.dept === k)).map(([k, v]) => {
    const m = A.filter(a => a.dept === k);
    return '<div class="dp" style="border-color:' + hexc(v.color) + '55"><h4 style="color:' + hexc(v.color) + '"><span>' + esc(v.name) + '</span><span>' + m.length + '</span></h4><div class="mem">' + m.map(a => '<button type="button" data-a="' + a.id + '"><span class="dot" style="background:' + SCOL[a.status] + '"></span>' + esc(a.name) + ' <span style="color:#7b81a8">' + esc(a.role) + '</span></button>').join('') + '</div></div>';
  }).join('') + '</div>';
  openModal('Organograma', html, body => body.querySelectorAll('[data-a]').forEach(b => b.onclick = () => agentCard(A[+b.dataset.a])));
}
function engModal() {
  const eng = { fable: ['Fable', '#c084fc', 'criação: design, vídeo e texto'], opus: ['Opus', '#ffb347', 'raciocínio pesado: diretoria, arquitetura e segurança'], sonnet: ['Sonnet', '#4fd1ff', 'trabalho do dia a dia'], haiku: ['Haiku', '#5fe08a', 'tarefas rápidas e de alto volume'] };
  const rows = Object.entries(eng).map(([k, v]) => { const n = A.filter(a => a.engine === k).length; return '<tr><td><b style="color:' + v[1] + '">' + v[0] + '</b><br><span style="color:#7b81a8">' + v[2] + '</span></td><td style="width:34%"><div class="bar2"><i style="width:' + (n / A.length * 100) + '%;background:' + v[1] + '"></i></div></td><td style="text-align:right">' + n + '</td></tr>'; }).join('');
  openModal('Motores', '<p>Modelo de cada agente. No Claude Code, cada subagente escolhe o seu no campo <code>model</code> do arquivo em <code>.claude/agents/</code>.</p><table><tr><th>Motor</th><th></th><th style="text-align:right">Agentes</th></tr>' + rows + '</table>');
}
const HOOK_EVENTS = ['SessionStart', 'UserPromptSubmit', 'PreToolUse', 'SubagentStart', 'SubagentStop', 'Stop', 'Notification'];
function hooksJSON() {
  const cmd = '{"type":"command","command":"node /CAMINHO/office/hook.js"}';
  const lines = HOOK_EVENTS.map(ev => '    "' + ev + '": [{ ' + (ev === 'PreToolUse' ? '"matcher": "*", ' : '') + '"hooks": [' + cmd + '] }]');
  return '{\n  "hooks": {\n' + lines.join(',\n') + '\n  }\n}';
}
function connModal() {
  const live = S.mode === 'live', json = hooksJSON();
  openModal('Conectar ao Claude Code',
    '<p>Status: <b style="color:' + (live ? '#4ade80' : '#fbbf24') + '">' + (live ? 'ao vivo' : 'demonstração') + '</b>. ' + (live ? 'Os agentes se mexem com o que o Claude Code faz de verdade.' : 'Estes agentes são fictícios. Para ver o seu Claude Code aqui, siga os três passos.') + '</p>' +
    '<p><b>1.</b> Na pasta <code>office</code>, rode <code>node server.js</code>.<br><b>2.</b> Cole o bloco abaixo em <code>~/.claude/settings.json</code> (ou em <code>.claude/settings.json</code> do projeto), trocando <code>/CAMINHO</code> pelo caminho real.<br><b>3.</b> Abra <code>http://localhost:4747</code> e use o Claude Code normalmente.</p>' +
    '<pre id="hk">' + esc(json) + '</pre>' +
    '<div class="acts">' + (!live ? '<button class="ghost" id="cnPause" type="button">' + (S.demoOn ? 'Pausar demonstração' : 'Retomar demonstração') + '</button>' : '') + '<button class="go" id="cnCopy" type="button">Copiar bloco</button></div>', body => {
    body.querySelector('#cnCopy').onclick = async () => { try { await navigator.clipboard.writeText(json); toast('Bloco copiado'); } catch (e) { const r = document.createRange(); r.selectNodeContents(body.querySelector('#hk')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast('Selecionado, copie com Ctrl+C'); } };
    const p = body.querySelector('#cnPause'); if (p) p.onclick = () => { O.setDemo(!S.demoOn); closeModal(); };
  });
}
$('bOrg').onclick = orgModal; $('bEng').onclick = engModal;

/* ---------- campainha: toca quando chega um pedido que depende de você ---------- */
let AC = null, soundOn = localStorage.getItem('office-som') !== '0', lastRing = 0, pend0 = 0;
function audio() { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (C) AC = new C(); } return AC; }
function sndLabel() { const b = $('bSnd'); if (!b) return; const c = audio(), ok = c && c.state === 'running'; b.textContent = !soundOn ? 'Som desligado' : ok ? 'Som ligado' : 'Ativar som'; b.title = soundOn && !ok ? 'O navegador só libera o som depois de um clique na página' : 'Campainha quando um pedido depende de você'; }
function ring(force) {
  const a = audio(); if (!soundOn || !a || a.state !== 'running') return;
  if (!force && Date.now() - lastRing < 1500) return; lastRing = Date.now();
  const t = a.currentTime;
  /* ding-dong: duas notas de sino, cada uma com dois harmônicos */
  [[659.25, 0], [523.25, .38]].forEach(([f, d]) => { for (const [m, v] of [[1, .42], [2, .12], [3, .05]]) {
    const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = f * m;
    g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(v, t + d + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d + 1.1);
    o.connect(g); g.connect(a.destination); o.start(t + d); o.stop(t + d + 1.2);
  } });
}
let wokeAt = 0;
function wake() { const a = audio(); if (a && a.state !== 'running') { wokeAt = Date.now(); a.resume().then(sndLabel, () => { }); } }
addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
if ($('bSnd')) $('bSnd').onclick = () => { const a = audio(); /* o primeiro clique só libera o som no navegador; não desliga */
  if (soundOn && a && (a.state !== 'running' || Date.now() - wokeAt < 800)) { a.resume().then(() => { sndLabel(); ring(true); }, () => { }); return; } soundOn = !soundOn; localStorage.setItem('office-som', soundOn ? '1' : '0'); sndLabel(); if (soundOn) ring(true); };
sndLabel();
O.on(() => { const n = S.approvals.filter(p => p.live).length + S.doubts.filter(q => q.live).length; if (S.mode === 'live' && n > pend0) ring(); pend0 = n; });

/* ---------- Rotinas (tarefas agendadas) ---------- */
let ROUT = { tasks: [] }, routOpen = null, routOff = false;
const DOW = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const p2 = n => String(n).padStart(2, '0');
function cronTxt(t) {
  if (t.oneTime) return 'Uma vez';
  const f = String(t.cron || '').split(/\s+/); if (f.length !== 5) return t.schedule || 'Manual';
  const [mi, h, dm, mo, dw] = f, at = /^\d+$/.test(mi) && /^\d+$/.test(h) ? ' às ' + p2(h) + ':' + p2(mi) : '';
  if (!at) return t.schedule;
  if (dm === '*' && mo === '*' && dw === '*') return 'Todo dia' + at;
  if (dm === '*' && mo === '*' && /^[\d,-]+$/.test(dw)) {
    if (dw === '1-5') return 'Dias úteis' + at;
    const ds = dw.split(',').map(x => DOW[+x % 7]); return 'Toda ' + (ds.length > 1 ? ds.slice(0, -1).join(', ') + ' e ' + ds[ds.length - 1] : ds[0]) + at;
  }
  if (/^\d+$/.test(dm) && mo === '*' && dw === '*') return 'Todo dia ' + dm + ' do mês' + at;
  return t.schedule;
}
function whenTxt(iso, past) {
  if (!iso) return '';
  const d = new Date(iso), n = new Date(), day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(d) - day(n)) / 864e5), hm = p2(d.getHours()) + ':' + p2(d.getMinutes());
  if (diff === 0) return 'hoje às ' + hm; if (diff === 1) return 'amanhã às ' + hm; if (diff === -1) return 'ontem às ' + hm;
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' às ' + hm;
}
function rtStatus(t) { return t.running ? ['Rodando agora', '#4ade80'] : t.enabled ? ['Ligada', '#7aa2ff'] : ['Desligada', '#6b7094']; }
function ownerAgent(t) { return A.find(a => a.name === t.owner) || A.find(a => a.isBoss === false && a.dept === 'dir') || A[0]; }
function routinesHTML() {
  const all = ROUT.tasks.slice().sort((a, b) => (b.running - a.running) || String(a.next || '9').localeCompare(String(b.next || '9')) || String(b.lastRunAt || '').localeCompare(String(a.lastRunAt || '')));
  const on = all.filter(t => t.enabled), off = all.filter(t => !t.enabled);
  const ts = routOff ? on.concat(off) : on;
  const more = off.length ? '<button class="ghost rtmore" id="rtOff" type="button">' + (routOff ? 'Esconder desligadas' : 'Ver desligadas (' + off.length + ')') + '</button>' : '';
  if (!ts.length) return '<div class="empty">' + (all.length ? 'Nenhuma rotina ligada agora.' : 'Nenhuma rotina ainda. Quando uma conversa criar ou listar rotinas, elas aparecem aqui.') + '</div>' + more;
  return ts.map(t => {
    const [st, sc] = rtStatus(t), ag = ownerAgent(t), open = routOpen === t.taskId, last = t.runs[0];
    return '<div class="rt' + (t.enabled ? '' : ' off') + '"><button class="rth" type="button" data-rt="' + esc(t.taskId) + '" aria-expanded="' + open + '">' + avatar(ag) +
      '<span class="rtt"><b>' + esc(t.title) + '</b><span>' + esc(cronTxt(t)) + ' · ' + esc(ag.name) + '</span></span>' +
      '<span class="rts"><span class="chipst" style="color:' + sc + ';border-color:' + sc + '55"><i style="background:' + sc + '"></i>' + st + '</span>' +
      '<span class="d">' + (t.running ? 'começou agora' : t.next ? 'próxima ' + whenTxt(t.next) : t.lastRunAt ? 'última ' + whenTxt(t.lastRunAt) : 'sem execução') + '</span></span></button>' +
      (open ? '<div class="rtb">' + (t.description ? '<p>' + esc(t.description) + '</p>' : '') +
        '<div class="lbl2">Últimas execuções</div>' + (t.runs.length ? t.runs.map(r => '<div class="rtr"><time>' + whenTxt(new Date(r.at).toISOString()) + '</time><span>' + esc(r.summary || (r.status === 'completed' ? 'concluída' : 'sem resumo')) + (r.needs ? '<em> Pede: ' + esc(r.needs) + '</em>' : '') + '</span></div>').join('') : '<div class="d">Ainda não rodou.</div>') +
        '<p class="d">Para ligar, desligar, mudar o horário ou rodar agora, peça numa conversa ou use a tela de tarefas agendadas do app.</p></div>' : '') + '</div>';
  }).join('') + more;
}
function routinesModal() {
  const on = ROUT.tasks.filter(t => t.enabled).length;
  openModal('Quadro de rotinas (' + on + ' ligada' + (on === 1 ? '' : 's') + ')', '<div id="rtList">' + routinesHTML() + '</div>', bindRoutines);
}
function bindRoutines(body) { const o = body.querySelector('#rtOff'); if (o) o.onclick = () => { routOff = !routOff; body.querySelector('#rtList').innerHTML = routinesHTML(); bindRoutines(body); }; body.querySelectorAll('[data-rt]').forEach(b => b.onclick = () => { routOpen = routOpen === b.dataset.rt ? null : b.dataset.rt; body.querySelector('#rtList').innerHTML = routinesHTML(); bindRoutines(body); }); }
function setRoutines(st) {
  if (!st || !Array.isArray(st.tasks)) return; ROUT = st;
  O.setBoard(st.tasks);
  const l = $('rtList'); if (l && !modal.hidden) { l.innerHTML = routinesHTML(); bindRoutines($('mBody')); }
}
fetch('/routines').then(r => r.ok ? r.json() : null).then(setRoutines).catch(() => { });

/* ---------- conexão ao vivo (só quando servido por localhost) ---------- */
if (isLocal) {
  try {
    const es = new EventSource('/events');
    es.onopen = () => O.enterLive();
    es.onmessage = m => { try { const e = JSON.parse(m.data); if (e.type === 'routines') setRoutines(e.state); else O.event(e); } catch (e) { } };
    es.onerror = () => { if (S.mode === 'live') $('modeTxt').textContent = 'Reconectando…'; };
  } catch (e) { }
}
window.office = { state: S, agents: A };
})();
