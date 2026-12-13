---
name: montar-time
description: Monta um time de agentes do Claude Code sob medida para a empresa da pessoa (áreas, agentes, modelos, regras do diretor) e liga o Escritório de Agentes, a tela em pixel art que mostra o time trabalhando. Use quando pedirem "montar time", "criar meus agentes", "instalar o escritório de agentes", "mudar meu time de agentes" ou digitarem /montar-time.
---

# Montar o time de agentes

O kit está em `{{KIT}}`. Você conduz uma entrevista curta, grava o arquivo do time e roda o instalador. Quem cria os arquivos é o instalador: não escreva agentes à mão.

Fale em português simples. A pessoa pode não ser técnica: nada de jargão, nada de mostrar JSON a não ser que ela peça.

## 1. Antes de perguntar

1. Confirme a pasta do projeto (a pasta atual). Se for a pasta pessoal do usuário ou a própria pasta do kit, pergunte em qual projeto o time vai trabalhar.
2. Veja o que já existe, sem alterar nada: `.claude/agents/`, `.claude/time.json`, `CLAUDE.md`.
   - Se existir `.claude/time.json`, a pessoa já tem um time: mostre o time atual e pergunte o que ela quer mudar, em vez de recomeçar.
   - Se existirem agentes que não vieram do kit, avise que eles serão mantidos como estão.
3. Rode `node "{{KIT}}/instalar.js" catalogo` para ver o cardápio de agentes prontos.
4. Dê uma olhada rápida no projeto (README, CLAUDE.md, pastas principais) para sugerir um time que faça sentido. Não leia o projeto inteiro.

## 2. Entrevista

Faça as perguntas em blocos, com AskUserQuestion quando houver opções claras. Sempre ofereça uma sugestão sua primeiro, baseada no que você viu do projeto e no que a pessoa contou.

1. **Empresa e diretor.** Nome da empresa (aparece na placa da parede do escritório) e nome do diretor, que é o personagem que representa a conversa principal do Claude. Sugira algo como o nome da pessoa com "IA" no meio, mas é ela quem escolhe.
2. **O que a empresa faz e o que a pessoa mais quer delegar.** Uma ou duas frases bastam. Use isso para sugerir as áreas.
3. **Áreas.** Quantas a pessoa quiser, de 1 a 10, além da Diretoria. A planta do escritório se monta sozinha conforme o time: poucas áreas dão um escritório pequeno, muitas áreas fazem ele crescer em fileiras. Áreas comuns: Tecnologia, Marketing, Comercial, Financeiro, Atendimento. A pessoa pode inventar outras (Jurídico, Conteúdo, Operações).
4. **Agentes de cada área.** Mostre os do cardápio que servem para a área, com uma linha cada, e recomende um time enxuto: 3 a 6 agentes por área costuma bastar. A pessoa pode tirar, renomear ou pedir um agente que não existe no cardápio. Para agente novo, pergunte o que ele faz, quando deve ser chamado e o que ele nunca pode fazer.
5. **Modelos.** O kit tem uma recomendação, e a pessoa decide. Explique em poucas palavras:
   - **Quem planeja** (requisitos, plano técnico, estratégia, desenho de tela): `opus` ou `fable`.
   - **Quem cuida de segurança**: `opus` ou `fable`.
   - **Quem confere o trabalho dos outros ou cuida de produção** (QA, revisão de código, DevOps): `opus`.
   - **Quem opera** segue a senioridade do papel: `opus` para sênior (o complexo e o sensível), `sonnet` para pleno (o dia a dia que segue padrão), `haiku` para júnior (o pequeno e mecânico).

   O motivo da recomendação: um plano ruim, uma falha de segurança ou um erro que passa pela conferência custa mais do que a economia no modelo. O cardápio já vem assim (a coluna do meio em `catalogo` mostra o tipo de papel de cada agente).

   É recomendação, não trava. Se a pessoa quiser um modelo menor em qualquer agente, para economizar ou por outro motivo, diga em uma frase o que ela abre mão e faça como ela pediu. O instalador só mostra um aviso.

   Para agente fora do cardápio, classifique você mesmo pelo que ele faz e informe `nivel` no arquivo do time: `planeja`, `seguranca`, `confere` ou `opera`. Em caso de dúvida, pergunte à pessoa se o agente decide o que será feito (planeja), verifica o que os outros fizeram (confere) ou executa o que já foi decidido (opera).
6. **Salas de apoio.** O escritório pode ter sala de reunião, sala de jogos e cabines. As três vêm ligadas; pergunte se a pessoa quer tirar alguma. É só visual, não muda o time.
7. **Trava do diretor (opcional).** Pergunte se ela quer que o diretor seja impedido de editar direto certas pastas, para que toda mudança ali passe por um agente. Só faz sentido em projeto de código. Se sim, quais pastas (por exemplo `src`).
8. **Onde ligar o escritório.** Duas opções:
   - só neste projeto (recomendado para começar);
   - em todas as conversas do Claude Code nesta máquina. Avise que isso altera `~/.claude/settings.json` e que o instalador guarda uma cópia antes.

Antes de instalar, mostre o resumo do time em uma tabela (área, agente, nome do personagem, modelo) e peça o OK. Não instale sem esse OK.

## 3. Gravar o time e instalar

Grave o time num arquivo temporário (fora do projeto, por exemplo na pasta temporária da sessão), neste formato:

```json
{
  "empresa": "Padaria Bom Dia",
  "diretor": "MarIA",
  "salas": { "reuniao": true, "jogos": false, "cabines": true },
  "areas": [
    {
      "nome": "Marketing",
      "cor": "#e8718d",
      "agentes": [
        { "tipo": "redator", "nome": "Thiago" },
        { "tipo": "designer", "modelo": "haiku" },
        {
          "tipo": "cardapista",
          "papel": "Redatora de cardápio",
          "modelo": "sonnet",
          "nivel": "opera",
          "descricao": "Escreve e revisa descrições de produtos do cardápio. Não altera preços.",
          "instrucoes": "- Leia o cardápio atual antes de escrever.\n- Frases curtas, sem exagero.",
          "ferramentas": "Read, Edit, Write, Grep, Glob"
        }
      ]
    }
  ]
}
```

Regras do arquivo:
- `tipo` é o nome do agente no Claude Code: minúsculas, números e hífen. Se for um tipo do cardápio, o instalador usa o modelo pronto e só `tipo` é obrigatório.
- Agente fora do cardápio precisa de `descricao` (quando chamar, em uma frase) e deve ter `instrucoes` (como trabalhar) e `papel`.
- `nome` é o nome do personagem no escritório. Sem ele, o instalador sorteia um.
- `modelo`: `haiku`, `sonnet`, `opus` ou `fable`.
- `nivel` (só para agente fora do cardápio): `planeja`, `seguranca`, `confere` ou `opera`. Sem ele, o agente conta como `opera`. Serve para escolher o modelo recomendado quando `modelo` não vem, e para o aviso do instalador.
- `instrucoes` num agente do cardápio vira a seção "Regras desta empresa" dele. Use para o que a pessoa contou de específico (tom de voz, ferramentas, o que é proibido).
- `cor` é opcional (hexadecimal de 6 dígitos).
- `salas` é opcional: o que não for informado fica ligado.
- Área com mais de 16 agentes aparece dividida em duas salas no escritório. Isso não muda os agentes.

Depois rode, trocando os caminhos:

```bash
node "{{KIT}}/instalar.js" aplicar --projeto "<pasta do projeto>" --time "<arquivo do time>" --ganchos projeto
```

- `--ganchos global` para todas as conversas da máquina, `--ganchos nao` para não ligar nada.
- `--trava "src,api"` se a pessoa pediu a trava.
- `--sobrescrever` só se a pessoa pediu para recriar agentes que já existiam. Sem isso, arquivos existentes são mantidos.

Leia a saída do instalador. Se vier erro ou aviso, explique à pessoa em português simples e resolva com ela.

## 4. Ligar e conferir

1. Veja se o escritório já está no ar: `curl -s -o /dev/null -w "%{http_code}" http://localhost:4747`. Se não estiver, ligue em segundo plano: `node "{{KIT}}/escritorio/server.js"`.
2. Abra http://localhost:4747 (ou peça para a pessoa abrir) e confira que a placa mostra o nome da empresa e que as salas e mesas batem com o time. Se sobrar espaço na planta, ele vira uma sala de descanso.
3. Explique o que acontece agora, em poucas linhas:
   - os ganchos passam a valer na próxima conversa do Claude Code: é preciso abrir uma conversa nova neste projeto;
   - o personagem do diretor é a conversa principal, e cada agente chamado acende na própria mesa;
   - para mudar o time, é só rodar `/montar-time` de novo;
   - para desligar, `node "{{KIT}}/instalar.js" remover-ganchos --projeto "<pasta>"`.

## Cuidados

- Não crie agentes que publicam, enviam mensagens, apagam dados ou movimentam dinheiro por conta própria. Esses passos ficam com a pessoa, e os agentes param antes deles.
- Não apague nem reescreva agentes, `CLAUDE.md` ou configurações que já existiam sem a pessoa pedir. O instalador guarda cópias com o final `.antes-do-escritorio` do que ele altera.
- O escritório roda só na máquina da pessoa (127.0.0.1) e não envia nada para fora.
- Uma máquina tem um escritório e um time por vez. Se a pessoa rodar a skill em outro projeto, o escritório passa a mostrar o time mais recente.
