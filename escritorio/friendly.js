/* Traduz o uso de ferramentas do Claude Code em frases curtas e humanas para o balão. */
const path = require('path');
const short = (s, n) => { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const base = p => path.basename(String(p || '').replace(/["']/g, ''));
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };

/* descrição em inglês? (o Claude costuma escrever "Find ...", "Read the ...") */
const EN_VERB = /^(read|find|check|list|add|create|start|kill|confirm|back|get|move|run|update|delete|remove|install|build|test|restart|show|commit|push|fetch|deploy|apply|copy|write|edit|open|download|render|compare|verify|look|search|count|wait|stop|set|make|generate|print|inspect|grep|scan|query|send|upload|replace|patch|fix|clean|save|load|extract|convert|resize|sample|downsample|capture|take|view|measure|calculate|compute|call|stage|switch|merge|rebase|reset|tail|watch|ensure|validate|preview|lint|type)\b/i;
const isEnglish = s => EN_VERB.test(s) || /\b(the|and|for|with|from|into|of)\b/i.test(s);

function fromCommand(cmd) {
  let c = String(cmd || '').trim();
  /* tira prefixos que não dizem nada: cd x &&, variáveis, sudo, time */
  c = c.replace(/^(cd\s+\S+\s*(&&|;)\s*)+/, '').replace(/^(\w+=\S+\s+)+/, '').replace(/^(sudo|time|nohup)\s+/, '');
  const first = c.split(/\s*(\|\||&&|;|\|)\s*/)[0];
  const w = first.split(/\s+/), bin = base(w[0]);
  const fileArg = () => { const f = w.slice(1).filter(x => !x.startsWith('-') && /[./]/.test(x) && !/^\d/.test(x)).pop(); return f ? base(f) : ''; };
  if (/supabase$/.test(bin) && /functions deploy/.test(first)) return 'publicando a função ' + (w[w.indexOf('deploy') + 1] || '');
  if (bin === 'git') {
    const s = w[1] === '-C' ? w[3] : w[1];
    return ({ status: 'olhando o que mudou no código', diff: 'olhando o que mudou no código', log: 'olhando o histórico do git', show: 'olhando um commit antigo', commit: 'fazendo o commit', push: 'enviando o código para o GitHub', add: 'separando arquivos para o commit', pull: 'puxando a versão mais nova', checkout: 'trocando de branch', switch: 'trocando de branch', branch: 'olhando as branches', stash: 'guardando mudanças de lado', merge: 'juntando branches', fetch: 'buscando novidades do GitHub' })[s] || 'mexendo no git';
  }
  if (/^(npm|pnpm|yarn|npx)$/.test(bin)) {
    if (/typecheck|tsc/.test(first)) return 'conferindo se o código está sem erro de tipo';
    if (/\blint\b|eslint/.test(first)) return 'conferindo o padrão do código';
    if (/\bbuild\b/.test(first)) return 'montando a versão de produção';
    if (/remotion/.test(first)) return 'renderizando o vídeo';
    if (/playwright/.test(first)) return 'tirando print das telas';
    if (/\b(install|i|add)\b/.test(w[1] || '')) return 'instalando dependências';
    if (/\bdev\b|preview/.test(first)) return 'subindo o servidor';
    return 'rodando um script do projeto';
  }
  if (bin === 'tsc') return 'conferindo se o código está sem erro de tipo';
  if (bin === 'deno') return /check/.test(first) ? 'conferindo as edge functions' : 'rodando código Deno';
  if (/^(grep|rg|ag|egrep)$/.test(bin)) return 'procurando no código';
  if (/^(cat|head|tail|less|bat|wc)$/.test(bin)) { const f = fileArg(); return f ? 'lendo ' + f : 'lendo um arquivo'; }
  if (bin === 'sed' || bin === 'awk' || bin === 'perl') { const f = fileArg(); return /\s-i\b/.test(first) ? 'editando ' + (f || 'um arquivo') : 'lendo ' + (f || 'um arquivo'); }
  if (/^(ls|find|tree|du|stat|file)$/.test(bin)) return 'olhando as pastas';
  if (/^(cp|mv|mkdir|rm|ln|touch|chmod|unzip|zip|tar)$/.test(bin)) return 'organizando arquivos';
  if (/^(curl|wget|http)$/.test(bin)) { const u = w.find(x => /^https?:/.test(x.replace(/["']/g, ''))); const h = u && host(u.replace(/["']/g, '')); return h ? 'chamando ' + h : 'chamando um endereço da internet'; }
  if (/^(node|python3?|bun|tsx|ts-node)$/.test(bin)) { const f = fileArg(); if (/^-e$|^-c$/.test(w[1] || '')) return 'rodando um teste rápido'; return f ? 'rodando o script ' + f : 'rodando um script'; }
  if (/^(pkill|kill|killall)$/.test(bin)) return 'encerrando um processo';
  if (/^(ps|lsof|pgrep|top)$/.test(bin)) return 'olhando o que está rodando';
  if (/^(ffmpeg|ffprobe)$/.test(bin)) return 'processando vídeo ou áudio';
  if (/^(sips|convert|magick|pngquant|cwebp)$/.test(bin)) return 'ajustando uma imagem';
  if (bin === 'k6') return 'rodando teste de carga';
  if (bin === 'gh') return /\bpr\b/.test(first) ? 'mexendo no pull request' : 'consultando o GitHub';
  if (bin === 'open') return 'abrindo um arquivo';
  if (bin === 'echo' || bin === 'printf') return 'anotando um resultado';
  if (bin === 'date') return 'conferindo a data';
  return '';
}

const BROWSER = { navigate: u => 'abrindo ' + (host(u.url) || 'uma página'), preview_start: u => 'abrindo ' + (host(u.url) || 'o app') + ' no navegador', read_page: () => 'lendo a página', get_page_text: () => 'lendo a página', find: u => 'procurando "' + short(u.query, 40) + '" na página', form_input: () => 'preenchendo um campo', javascript_tool: () => 'conferindo a página por dentro', read_console_messages: () => 'olhando erros da página', read_network_requests: () => 'olhando as chamadas da página', resize_window: () => 'mudando o tamanho da tela', tabs_create: () => 'abrindo uma aba', tabs_create_mcp: () => 'abrindo uma aba', tabs_context: () => 'olhando as abas abertas', tabs_context_mcp: () => 'olhando as abas abertas', browser_batch: () => 'mexendo na página', gif_creator: () => 'gravando um gif',
  computer: u => ({ screenshot: 'tirando print da tela', zoom: 'olhando de perto', scroll: 'rolando a página', scroll_to: 'rolando a página', type: 'digitando', key: 'apertando uma tecla', hover: 'passando o mouse', wait: 'esperando a página' })[u.action] || 'clicando na página' };

function friendly(tool, inp) {
  inp = inp || {};
  const t = String(tool || '');
  switch (t) {
    case 'Bash': {
      const d = String(inp.description || '').trim();
      if (d && !isEnglish(d)) return short(d.charAt(0).toLowerCase() + d.slice(1), 140);
      return fromCommand(inp.command) || (d ? short(d, 140) : 'rodando um comando');
    }
    case 'Read': return 'lendo ' + base(inp.file_path || inp.notebook_path);
    case 'Edit': case 'MultiEdit': case 'NotebookEdit': return 'editando ' + base(inp.file_path || inp.notebook_path);
    case 'Write': return 'escrevendo ' + base(inp.file_path);
    case 'Grep': { const p = String(inp.pattern || ''); return /^[\wÀ-ú .-]{2,40}$/.test(p) ? 'procurando "' + p + '" no código' : 'procurando no código'; }
    case 'Glob': return 'procurando arquivos';
    case 'WebFetch': return 'lendo ' + (host(inp.url) || 'uma página');
    case 'WebSearch': return 'pesquisando: ' + short(inp.query, 80);
    case 'Skill': return 'usando a skill ' + (inp.skill || '');
    case 'ToolSearch': return 'pegando as ferramentas que vai usar';
    case 'AskUserQuestion': return 'preparando uma pergunta para você';
    case 'SendUserFile': return 'enviando um arquivo para você';
    case 'Artifact': return inp.action === 'read' ? 'lendo uma página publicada' : 'publicando uma página';
    case 'Monitor': case 'ScheduleWakeup': return 'esperando algo terminar';
    case 'SendMessage': return 'mandando recado para outro agente';
  }
  if (/update_plan$/.test(t)) {
    const cur = (inp.items || []).find(i => i.status === 'in_progress');
    return cur ? 'agora: ' + short(cur.content, 100) : 'avançando para a próxima etapa';
  }
  if (/^mcp__/.test(t)) {
    const parts = t.split('__'), name = parts.pop(), server = parts.slice(1).join('__');
    if (/Browser|chrome/i.test(server) && BROWSER[name]) return BROWSER[name](inp);
    if (/Browser|chrome/i.test(server)) return 'mexendo no navegador';
    if (/supabase/i.test(server)) {
      if (name === 'execute_sql') return 'consultando o banco';
      if (name === 'apply_migration') return 'aplicando mudança no banco' + (inp.name ? ' (' + inp.name + ')' : '');
      if (/deploy/.test(name)) return 'publicando uma edge function';
      if (/logs/.test(name)) return 'lendo os logs do servidor';
      if (/advisors/.test(name)) return 'checando avisos do banco';
      return 'olhando o banco';
    }
    if (/scheduled-tasks/.test(server)) return 'mexendo nas rotinas';
    if (/magnific/i.test(server)) {
      if (/^images?_/.test(name)) return 'gerando imagem';
      if (/^video_/.test(name)) return 'gerando vídeo';
      if (/^audio_/.test(name)) return 'gerando áudio';
      if (/^stock_/.test(name)) return 'buscando foto no banco de imagens';
      return 'usando o Magnific';
    }
    if (/figma/i.test(server)) return 'mexendo no Figma';
    if (/computer-use/.test(server)) return 'mexendo num aplicativo do Mac';
    if (/ccd_session|ccd_view|ccd_window|ccd_sidebar/.test(server)) return 'organizando as conversas';
    if (/terminal/.test(server)) return 'olhando o terminal';
    if (/visualize/.test(server)) return 'desenhando um gráfico';
    return 'usando ' + name.replace(/_/g, ' ');
  }
  return 'usando ' + t;
}
module.exports = { friendly };
