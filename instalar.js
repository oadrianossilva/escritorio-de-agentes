#!/usr/bin/env node
/* Escritório de Agentes: instalador. Só Node, sem dependências.
   node instalar.js skill                       instala a skill /montar-time no seu Claude Code
   node instalar.js catalogo                    lista os agentes prontos do cardápio
   node instalar.js aplicar --projeto <pasta> --time <time.json> [--ganchos projeto|global|nao] [--trava "src,api"] [--sobrescrever]
   node instalar.js remover-ganchos [--projeto <pasta>]   tira os ganchos do escritório das configurações */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const KIT = __dirname, OFFICE = path.join(KIT, 'escritorio'), CAT_DIR = path.join(KIT, 'agentes');
const HOOK = path.join(OFFICE, 'hook.js');
const args = process.argv.slice(2), cmd = args[0];
const opt = n => { const i = args.indexOf('--' + n); return i < 0 ? null : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const die = m => { console.error('Erro: ' + m); process.exit(1); };
const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { if (d !== undefined && e.code === 'ENOENT') return d; die('não consegui ler ' + f + ' (' + e.message + ')'); } };
const backup = f => { if (fs.existsSync(f)) { const b = f + '.antes-do-escritorio'; if (!fs.existsSync(b)) fs.copyFileSync(f, b); return b; } return null; };

const CATALOG = readJSON(path.join(CAT_DIR, 'catalogo.json'));
const NAMES = ['Helena', 'Caio', 'Júlia', 'Lucas', 'Mariana', 'Gabriel', 'Laura', 'Vinícius', 'Patrícia', 'Eduardo', 'Rafael', 'Camila', 'Thiago', 'Larissa', 'Diego', 'Natália', 'Clara', 'Bruno', 'Sofia', 'Felipe', 'Renan', 'Fernanda', 'Pedro', 'Beatriz', 'André', 'Isabela', 'Marcos', 'Lívia', 'Otávio', 'Aline', 'Gustavo', 'Carolina', 'Henrique', 'Yasmin', 'Rodrigo', 'Tatiane', 'Leandro', 'Priscila', 'Samuel', 'Vitória'];
const COLORS = ['#4f8fe8', '#e8718d', '#3fb487', '#e0a93b', '#3fb6c4', '#f08a4b', '#9a7be0', '#c9b037', '#d9577a', '#5aa0c8'];
const MODELS = ['haiku', 'sonnet', 'opus', 'fable'];
/* recomendação: quem planeja, confere ou cuida de segurança usa opus ou fable; quem opera usa haiku (júnior), sonnet (pleno) ou opus (sênior).
   É só recomendação: a pessoa escolhe o modelo que quiser, e o instalador apenas avisa. */
const FORTES = ['opus', 'fable'];

function parseFront(txt) {
  const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(txt); if (!m) return null;
  const fm = {}; for (const l of m[1].split('\n')) { const k = /^([\w-]+):\s*(.*)$/.exec(l); if (k) fm[k[1]] = k[2]; }
  return { fm, body: m[2] };
}
/* texto de uma linha só, sem nada que vire marcação ou código: tudo o que vem do time.json passa por aqui */
const one = (v, max = 200) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/<!--|-->|[<>`|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const yq = v => JSON.stringify(one(String(v).replace(/^"(.*)"$/, '$1'), 400));
const front = fm => '---\n' + Object.entries(fm).map(([k, v]) => k + ': ' + (k === 'description' ? yq(v) : v)).join('\n') + '\n---\n';

function normalize(team) {
  if (!team || typeof team !== 'object') die('o arquivo de time está vazio');
  const out = { empresa: one(team.empresa, 40) || 'Minha Empresa', diretor: one(team.diretor, 30) || 'Diretor', areas: [], avisos: [] };
  if (!Array.isArray(team.areas) || !team.areas.length) die('o time precisa de pelo menos uma área');
  if (team.areas.length > 10) die('o escritório comporta até 10 áreas além da Diretoria (você enviou ' + team.areas.length + ')');
  const sl = team.salas || {}; out.salas = { reuniao: sl.reuniao !== false, jogos: sl.jogos !== false, cabines: sl.cabines !== false };
  const used = new Set(), types = new Set(); let ni = 0;
  team.areas.forEach((a, i) => {
    const area = { nome: one(a.nome, 40), cor: /^#[0-9a-f]{6}$/i.test(a.cor || '') ? a.cor : COLORS[i % COLORS.length], agentes: [] };
    if (!area.nome) die('a área ' + (i + 1) + ' está sem nome');
    for (const g of a.agentes || []) {
      const tipo = String(g.tipo || '').trim().toLowerCase();
      if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(tipo)) die('tipo de agente inválido: "' + g.tipo + '" (use letras minúsculas, números e hífen)');
      if (types.has(tipo)) die('o agente "' + tipo + '" aparece duas vezes');
      types.add(tipo);
      const cat = CATALOG.find(c => c.tipo === tipo);
      if (!cat && !one(g.descricao)) die('o agente "' + tipo + '" não está no cardápio: informe "descricao" (quando chamar) e, se quiser, "instrucoes"');
      let nome = one(g.nome, 30);
      if (!nome) { while (used.has(NAMES[ni % NAMES.length]) && ni < 200) ni++; nome = NAMES[ni % NAMES.length]; ni++; }
      used.add(nome);
      const nivel = ['planeja', 'seguranca', 'confere', 'opera'].includes(g.nivel) ? g.nivel : (cat ? cat.nivel : 'opera');
      if (g.modelo && !MODELS.includes(g.modelo)) die('modelo inválido no agente "' + tipo + '": use haiku, sonnet, opus ou fable');
      const modelo = g.modelo || (cat ? cat.modelo : (nivel === 'opera' ? 'sonnet' : 'opus'));
      if (nivel !== 'opera' && !FORTES.includes(modelo)) out.avisos.push('Aviso: o agente "' + tipo + '" ' + ({ planeja: 'planeja o trabalho', seguranca: 'cuida de segurança', confere: 'confere o trabalho dos outros ou cuida de produção' })[nivel] + '. O recomendado é opus ou fable; ficou em ' + modelo + ', como você escolheu.');
      const ferramentas = one(g.ferramentas, 300);
      if (ferramentas && !/^[\w*(): ,.-]+$/.test(ferramentas)) die('lista de ferramentas inválida no agente "' + tipo + '"');
      /* instruções: várias linhas são permitidas, mas nunca uma linha que feche o cabeçalho do arquivo ou o bloco do CLAUDE.md */
      const instrucoes = String(g.instrucoes || '').replace(/\r/g, '').split('\n').filter(l => !/^\s*---\s*$/.test(l)).join('\n').replace(/<!--|-->/g, '').trim().slice(0, 4000);
      area.agentes.push({ tipo, nome, papel: one(g.papel || (cat && cat.papel) || tipo, 60), modelo, descricao: one(g.descricao, 400), instrucoes, ferramentas });
    }
    out.areas.push(area);
  });
  return out;
}

function agentFile(g) {
  const tpl = path.join(CAT_DIR, g.tipo + '.md');
  if (fs.existsSync(tpl)) {
    const p = parseFront(fs.readFileSync(tpl, 'utf8')); if (!p) die('modelo de agente quebrado: ' + tpl);
    p.fm.model = g.modelo; if (g.descricao) p.fm.description = g.descricao;
    return front(p.fm) + p.body + (g.instrucoes ? '\n## Regras desta empresa\n\n' + g.instrucoes + '\n' : '');
  }
  return front({ name: g.tipo, description: g.descricao, tools: g.ferramentas || 'Read, Edit, Write, Grep, Glob', model: g.modelo }) +
    '\nVocê é ' + g.papel + ' do time. Antes de começar, leia o CLAUDE.md do projeto e siga as regras da casa.\n\n' +
    (g.instrucoes ? '## Como trabalhar\n\n' + g.instrucoes + '\n\n' : '') +
    '## Limites\n\n- Faça só o que foi pedido, sem aumentar o escopo.\n- Você não chama outros agentes: devolva o resultado para o diretor.\n- Não publique, não envie e não apague nada sem que o pedido diga isso com todas as letras.\n\n' +
    '## O que devolver\n\nUm relatório curto: o que você fez, os arquivos que tocou, o que ficou faltando e qualquer risco que viu.\n';
}

const MARK_A = '<!-- escritorio-de-agentes:inicio -->', MARK_B = '<!-- escritorio-de-agentes:fim -->';
function claudeBlock(team, trava) {
  const L = [MARK_A, '## Time de agentes', '',
    'Nesta pasta você trabalha como **' + team.diretor + '**, o diretor do time de agentes (empresa: ' + team.empresa + '). Você entende o pedido, escolhe quem faz, escreve o pedido para o agente, lê o que voltou e confere antes de mostrar à pessoa.', '',
    '- Subagentes não chamam outros subagentes: quem dispara cada passo é você.',
    '- Escolha sempre o agente mais barato que dá conta da tarefa.',
    '- No pedido ao subagente, passe as palavras da pessoa, o resultado das etapas anteriores e as regras que valem para a tarefa. Ele não vê esta conversa.',
    '- Antes de mostrar o resultado, leia o que o agente fez: escopo inventado e trabalho duplicado passam fácil.',
    '- Publicar, enviar, apagar ou gastar dinheiro é decisão da pessoa. Peça o OK antes.'];
  if (trava.length) L.push('- Você não edita arquivos em ' + trava.map(t => '`' + t + '/`').join(', ') + '. Toda mudança ali vai para um subagente, mesmo de uma linha. Um gancho bloqueia a edição direta; se bloquear, delegue, nunca contorne pelo terminal.');
  for (const a of team.areas) {
    L.push('', '### ' + a.nome, '', '| Agente | Quem é | Modelo | Quando chamar |', '|---|---|---|---|');
    for (const g of a.agentes) { const c = CATALOG.find(x => x.tipo === g.tipo); L.push('| `' + g.tipo + '` | ' + g.nome + ', ' + g.papel + ' | ' + g.modelo + ' | ' + (g.descricao || (c && c.quando) || '').replace(/\|/g, '/') + ' |'); }
  }
  L.push('', 'O escritório do time abre em http://localhost:4747 (para ligar: `node ' + path.join(OFFICE, 'server.js') + '`).', MARK_B);
  return L.join('\n');
}

const EVENTS = [['SessionStart'], ['UserPromptSubmit'], ['SubagentStart'], ['SubagentStop'], ['Stop'], ['Notification'], ['PreToolUse', '*'], ['PostToolUse', 'mcp__scheduled-tasks__.*']];
const isOurs = h => (h.hooks || []).some(x => String(x.command || '').includes(HOOK));
function addHooks(file, global, travaCmd) {
  const cfg = readJSON(file, {}); const b = backup(file);
  cfg.hooks = cfg.hooks || {};
  const command = 'node ' + JSON.stringify(HOOK) + (global ? ' --global' : '');
  for (const [ev, matcher] of EVENTS) {
    const list = (cfg.hooks[ev] = (cfg.hooks[ev] || []).filter(h => !isOurs(h)));
    const e = { hooks: [{ type: 'command', command }] }; if (matcher) e.matcher = matcher; list.push(e);
  }
  if (travaCmd) {
    const list = (cfg.hooks.PreToolUse = cfg.hooks.PreToolUse.filter(h => !(h.hooks || []).some(x => String(x.command || '').includes('travar-edicao-direta.cjs'))));
    list.push({ matcher: 'Edit|Write|MultiEdit|NotebookEdit', hooks: [{ type: 'command', command: travaCmd }] });
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(cfg, null, 2) + '\n');
  return b;
}
function removeHooks(file) {
  if (!fs.existsSync(file)) return false;
  const cfg = readJSON(file); if (!cfg.hooks) return false; let n = 0;
  for (const ev of Object.keys(cfg.hooks)) { const before = cfg.hooks[ev].length; cfg.hooks[ev] = cfg.hooks[ev].filter(h => !isOurs(h) && !(h.hooks || []).some(x => String(x.command || '').includes('travar-edicao-direta.cjs'))); n += before - cfg.hooks[ev].length; if (!cfg.hooks[ev].length) delete cfg.hooks[ev]; }
  if (!Object.keys(cfg.hooks).length) delete cfg.hooks;
  if (n) fs.writeFileSync(file, JSON.stringify(cfg, null, 2) + '\n');
  return n > 0;
}

const TRAVA_SRC = folders => `#!/usr/bin/env node
// Escritório de Agentes: o diretor (conversa principal) não edita direto estas pastas. Subagentes passam.
const path = require('path');
const PASTAS = ${JSON.stringify(folders)}, RAIZ = path.resolve(__dirname, '..', '..');
let raw = '';
process.stdin.on('data', c => (raw += c));
process.stdin.on('end', () => {
  let input; try { input = JSON.parse(raw); } catch { process.exit(0); }
  if (input.agent_id) process.exit(0);
  const ti = input.tool_input || {}, file = ti.file_path || ti.notebook_path; if (!file) process.exit(0);
  const rel = path.relative(RAIZ, path.resolve(input.cwd || RAIZ, file)).split(path.sep).join('/'), low = rel.toLowerCase();
  if (rel.startsWith('..') || !PASTAS.some(p => low === p.toLowerCase() || low.startsWith(p.toLowerCase() + '/'))) process.exit(0);
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny',
    permissionDecisionReason: 'Regra do time (CLAUDE.md): o diretor não edita ' + rel + '. Delegue a um subagente e depois leia o que ele fez. Não contorne pelo terminal.' } }));
});
`;

if (cmd === 'skill') {
  const dst = path.join(os.homedir(), '.claude', 'skills', 'montar-time');
  fs.mkdirSync(dst, { recursive: true });
  fs.writeFileSync(path.join(dst, 'SKILL.md'), fs.readFileSync(path.join(KIT, 'skill', 'SKILL.md'), 'utf8').split('{{KIT}}').join(KIT));
  console.log('Skill instalada em ' + dst + '\nAbra o Claude Code na pasta do seu projeto e digite: /montar-time');
} else if (cmd === 'catalogo') {
  const by = {}; for (const c of CATALOG) (by[c.area] = by[c.area] || []).push(c);
  for (const [a, l] of Object.entries(by)) { console.log('\n' + a); for (const c of l) console.log('  ' + c.tipo.padEnd(24) + c.modelo.padEnd(8) + c.nivel.padEnd(11) + c.papel + ': ' + c.quando); }
  console.log('\nA planta se monta conforme o time: até 10 áreas além da Diretoria. Área com mais de 16 agentes se divide em duas salas.\nSalas de apoio opcionais: reunião, jogos e cabines.');
} else if (cmd === 'aplicar') {
  const proj = opt('projeto') && path.resolve(String(opt('projeto'))), tf = opt('time');
  if (!proj || proj === 'true' || !fs.existsSync(proj)) die('informe --projeto com a pasta do projeto');
  if (!tf || tf === true) die('informe --time com o arquivo time.json');
  const team = normalize(readJSON(path.resolve(String(tf))));
  for (const p of [KIT, proj]) if (/[$`"\\\n]/.test(p)) die('o caminho "' + p + '" tem um caractere que quebra os ganchos ($, crase, aspas ou barra invertida). Mova a pasta para um caminho simples.');
  const ganchos = opt('ganchos') || 'projeto'; if (!['projeto', 'global', 'nao'].includes(ganchos)) die('--ganchos aceita projeto, global ou nao');
  const trava = opt('trava') && opt('trava') !== true ? String(opt('trava')).split(',').map(s => s.trim().replace(/^\.?\/+|\/+$/g, '')).filter(Boolean) : [];
  const over = !!opt('sobrescrever'), rep = team.avisos.slice();
  for (const t of trava) if (!/^[\w .@/-]+$/.test(t) || t.split('/').includes('..')) die('pasta inválida na trava: "' + t + '"');
  /* confere as configurações antes de gravar qualquer coisa, para não deixar a instalação pela metade */
  readJSON(path.join(proj, '.claude', 'settings.json'), {}); if (ganchos === 'global') readJSON(path.join(os.homedir(), '.claude', 'settings.json'), {});
  /* 1. agentes */
  const ad = path.join(proj, '.claude', 'agents'); fs.mkdirSync(ad, { recursive: true });
  for (const a of team.areas) for (const g of a.agentes) {
    const f = path.join(ad, g.tipo + '.md');
    if (fs.existsSync(f) && !over) { rep.push('Mantido (já existia): .claude/agents/' + g.tipo + '.md'); continue; }
    backup(f); fs.writeFileSync(f, agentFile(g)); rep.push('Agente criado: .claude/agents/' + g.tipo + '.md (' + g.nome + ', ' + g.modelo + ')');
  }
  /* 2. escritório */
  const pub = { empresa: team.empresa, diretor: team.diretor, salas: team.salas, areas: team.areas.map(a => ({ nome: a.nome, cor: a.cor, agentes: a.agentes.map(g => ({ tipo: g.tipo, nome: g.nome, papel: g.papel, modelo: g.modelo })) })) };
  fs.writeFileSync(path.join(OFFICE, 'time.js'), '/* gerado por instalar.js; para mudar o time, rode /montar-time de novo */\nwindow.OFFICE_TEAM = ' + JSON.stringify(pub, null, 2) + ';\n');
  fs.writeFileSync(path.join(proj, '.claude', 'time.json'), JSON.stringify(pub, null, 2) + '\n');
  rep.push('Escritório montado com ' + team.areas.length + ' área(s) e ' + team.areas.reduce((n, a) => n + a.agentes.length, 0) + ' agente(s). O time ficou salvo em .claude/time.json');
  /* 3. CLAUDE.md */
  const cm = path.join(proj, 'CLAUDE.md'); let txt = fs.existsSync(cm) ? fs.readFileSync(cm, 'utf8') : ''; backup(cm);
  const block = claudeBlock(team, trava), ia = txt.indexOf(MARK_A), ib = txt.indexOf(MARK_B);
  txt = ia >= 0 && ib > ia ? txt.slice(0, ia) + block + txt.slice(ib + MARK_B.length) : (txt.trim() ? txt.replace(/\s*$/, '\n\n') : '# CLAUDE.md\n\n') + block + '\n';
  fs.writeFileSync(cm, txt); rep.push('Regras do diretor gravadas no CLAUDE.md');
  /* 4. trava e ganchos */
  let travaCmd = null;
  if (trava.length) { const hf = path.join(proj, '.claude', 'hooks', 'travar-edicao-direta.cjs'); fs.mkdirSync(path.dirname(hf), { recursive: true }); fs.writeFileSync(hf, TRAVA_SRC(trava)); travaCmd = 'node ' + JSON.stringify(hf); rep.push('Trava criada: o diretor não edita ' + trava.join(', ')); }
  if (ganchos !== 'nao' || travaCmd) {
    if (ganchos === 'global') { addHooks(path.join(os.homedir(), '.claude', 'settings.json'), true, null); rep.push('Ganchos ligados em ~/.claude/settings.json (todas as suas conversas aparecem no escritório)'); if (travaCmd) { addHooksTravaOnly(path.join(proj, '.claude', 'settings.json'), travaCmd); } }
    else if (ganchos === 'projeto') { addHooks(path.join(proj, '.claude', 'settings.json'), false, travaCmd); rep.push('Ganchos ligados em .claude/settings.json deste projeto'); }
    else addHooksTravaOnly(path.join(proj, '.claude', 'settings.json'), travaCmd);
  }
  console.log(rep.join('\n') + '\n\nPara abrir o escritório: node ' + JSON.stringify(path.join(OFFICE, 'server.js')) + '  e depois http://localhost:4747\nOs ganchos passam a valer na próxima conversa do Claude Code.');
} else if (cmd === 'remover-ganchos') {
  const files = [path.join(os.homedir(), '.claude', 'settings.json')]; if (opt('projeto') && opt('projeto') !== true) files.push(path.join(path.resolve(String(opt('projeto'))), '.claude', 'settings.json'));
  for (const f of files) console.log((removeHooks(f) ? 'Ganchos removidos de ' : 'Nada para remover em ') + f);
} else {
  console.log('Uso:\n  node instalar.js skill\n  node instalar.js catalogo\n  node instalar.js aplicar --projeto <pasta> --time <time.json> [--ganchos projeto|global|nao] [--trava "src,api"] [--sobrescrever]\n  node instalar.js remover-ganchos [--projeto <pasta>]');
}
function addHooksTravaOnly(file, travaCmd) {
  const cfg = readJSON(file, {}); backup(file); cfg.hooks = cfg.hooks || {};
  const list = (cfg.hooks.PreToolUse = (cfg.hooks.PreToolUse || []).filter(h => !(h.hooks || []).some(x => String(x.command || '').includes('travar-edicao-direta.cjs'))));
  list.push({ matcher: 'Edit|Write|MultiEdit|NotebookEdit', hooks: [{ type: 'command', command: travaCmd }] });
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(cfg, null, 2) + '\n');
}
