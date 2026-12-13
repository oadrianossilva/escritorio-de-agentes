# Escritório de Agentes

Um escritório em pixel art que mostra, ao vivo, o seu time de agentes do Claude Code trabalhando. Cada agente tem uma mesa, cada área tem uma sala, e quando alguém começa uma tarefa você vê o boneco acender e um balão dizendo o que ele está fazendo.

Um projeto de Adriano Silveira, da [Flap Studio](https://flap.studio/?utm_source=github&utm_medium=referral&utm_campaign=escritorio-de-agentes&utm_content=topo), criado para a [Wevichat](https://wevi.chat/?utm_source=github&utm_medium=referral&utm_campaign=escritorio-de-agentes&utm_content=topo), plataforma de agentes de IA para atendimento no WhatsApp e no chat do site.

![Escritório de Agentes durante o dia, com os agentes trabalhando](docs/escritorio-dia.png)

## O que é

Quem usa o Claude Code com vários agentes sabe como é: você pede uma coisa, o agente principal distribui o trabalho para outros, e tudo acontece em texto corrido no terminal. Funciona, mas é difícil enxergar quem está fazendo o quê.

Este projeto nasceu dentro da Wevichat, onde um time de agentes cuida de código, marketing e conteúdo. Com tantos agentes trabalhando ao mesmo tempo, o escritório virou um jeito simples de olhar para a tela e entender o que está acontecendo.

São duas partes:

- **O time.** Uma skill do Claude Code, `/montar-time`, entrevista você e cria os agentes no seu projeto: quais áreas, quais agentes, qual modelo cada um usa e as regras de quem delega para quem. Essa parte é trabalho de verdade e funciona mesmo que você nunca abra o escritório.
- **O escritório.** Uma página no navegador que desenha esse time e acompanha o que o Claude Code está fazendo.

## Um jeito de começar a trabalhar com vários agentes

O uso mais comum do Claude Code é um agente só que faz tudo, com uma conversa por assunto. Com o tempo, todas as regras vão parar no mesmo `CLAUDE.md`: como escrever um post, como publicar o site, como mexer no banco. O arquivo cresce, é lido inteiro em toda conversa, e quem está escrevendo um texto de marketing carrega junto as instruções de deploy.

Com um time de agentes, cada papel fica no seu lugar:

- **Cada agente tem as próprias instruções.** As regras do redator ficam no arquivo do redator e só entram em cena quando ele é chamado. O `CLAUDE.md` volta a ser curto, só com o que vale para todo mundo.
- **Cada agente trabalha com a atenção limpa.** Ele recebe a tarefa e lê o que precisa para ela, sem o histórico inteiro da conversa. Com menos instrução misturada, ele segue melhor as regras e erra menos.
- **A conversa principal dura mais.** O agente lê os arquivos, faz o trabalho e devolve só o resumo. A leitura pesada fica com ele.
- **Tarefa simples vai para modelo barato.** Trocar um texto não precisa do modelo mais caro. Cada agente usa o modelo que dá conta do papel dele.
- **Um agente confere o trabalho do outro.** Um revisor que não escreveu o código olha para ele sem o vício de quem escreveu.

Vale saber o outro lado. Um time de agentes costuma gastar mais tokens no total, porque cada agente começa do zero e relê o que precisa. O ganho está na qualidade, na organização e em usar modelo caro só onde ele faz diferença. E o agente chamado não vê a sua conversa: tudo o que ele precisa saber tem que estar no pedido. É por isso que o time tem um diretor, e as regras dele vão prontas no seu `CLAUDE.md`.

A skill `/montar-time` monta essa estrutura para você em alguns minutos. O escritório vem junto para você ver a delegação acontecendo.

## O kit é a estrutura. O conteúdo é seu

O que este kit entrega é a infraestrutura: os agentes criados, a divisão de papéis, as regras de delegação e o escritório para acompanhar. Isso coloca o time de pé em alguns minutos.

A qualidade do trabalho continua dependendo de você:

- **Os agentes do cardápio são um ponto de partida.** Eles vêm com instruções genéricas, que servem para qualquer empresa. Um redator só escreve com a sua voz depois que você conta qual é a sua voz.
- **As regras do seu negócio precisam ser escritas.** Tom de voz, o que é proibido, como o código é organizado, quem aprova o quê. A skill pergunta o básico na entrevista, e o resto você ajusta nos arquivos em `.claude/agents/` e no `CLAUDE.md`.
- **Os papéis precisam fazer sentido para o seu trabalho.** Um time com dez agentes mal definidos rende menos do que três bem definidos. Comece pequeno e acrescente quando sentir falta.
- **Agente bom se constrói com uso.** Quando um agente errar, corrija a instrução dele, e o erro deixa de se repetir. É esse ajuste contínuo que faz o time melhorar.

## O que o escritório faz e o que ele não faz

O escritório é uma representação visual. Ele só assiste.

- Ele lê os avisos que o Claude Code emite enquanto trabalha (começou uma tarefa, chamou um agente, usou uma ferramenta, pediu uma permissão) e transforma isso em bonecos, balões e uma lista de atividade.
- Ele também lê, só no seu computador, o fim do registro da conversa (para pegar o título e saber se o Claude terminou com uma pergunta) e a lista de tarefas agendadas do aplicativo do Claude, que aparece no quadro "Rotinas" da parede.
- Ele não dá ordens aos agentes, não executa tarefas e não toma decisões.
- Ele não gasta tokens.
- Ele roda só no seu computador. Nada do que aparece ali sai da sua máquina.

Se você fechar a página, o seu time continua trabalhando igual. O escritório existe para dar visibilidade e deixar o trabalho com agentes mais agradável de acompanhar.

## Para que você usaria

- **Deixar aberto num segundo monitor ou numa TV ligada ao seu computador.** Você trabalha numa tela e acompanha o time na outra, como quem olha pela porta da sala.
- **Explicar o que é um time de agentes.** Para sócio, cliente ou equipe, ver o diretor passando a tarefa para o dev e depois para o QA ensina mais do que qualquer diagrama.
- **Usar em aula, live ou apresentação.** O terminal assusta quem não é técnico. O escritório mostra a mesma coisa de um jeito que qualquer pessoa entende.
- **Perceber quando algo parou.** Quando o Claude Code espera uma permissão sua, ou termina a resposta com uma pergunta, toca uma campainha, aparece um balão amarelo de alerta em cima do diretor e o pedido entra no painel "Mesa do chefe". Dá para notar de longe, mesmo sem olhar para a tela.
- **Acompanhar várias conversas ao mesmo tempo.** Cada conversa aberta ganha um diretor próprio na sala da Diretoria. Quando a conversa tem título, ele aparece no balão.
- **Gravar a tela para conteúdo.** Um pedido de verdade passando pelo time rende um bom vídeo.

A luz do escritório acompanha a hora do seu computador: sol pela manhã, tudo dourado no fim da tarde e lâmpadas acesas à noite.

![O mesmo escritório à noite, com as luzes acesas](docs/escritorio-noite.png)

## O time é seu

Você escolhe as áreas (Tecnologia, Marketing, Comercial, Financeiro, Atendimento ou as que inventar), os agentes de cada uma e o modelo que cada agente usa. A planta se adapta: com duas áreas o escritório fica pequeno, com oito ele cresce. A placa da parede leva o nome da sua empresa.

## O que você precisa

- [Claude Code](https://claude.com/claude-code) instalado
- [Node.js](https://nodejs.org) 18 ou mais novo
- Git

## Instalar

No terminal:

```bash
git clone https://github.com/oadrianossilva/escritorio-de-agentes ~/escritorio-de-agentes
```

```bash
node ~/escritorio-de-agentes/instalar.js skill
```

Depois abra o Claude Code na pasta do seu projeto e digite:

```
/montar-time
```

O Claude faz algumas perguntas, mostra o time proposto e só instala depois do seu OK. No fim, o escritório abre em http://localhost:4747.

## O que a skill pergunta

1. Nome da empresa e nome do diretor (o personagem que representa a sua conversa com o Claude).
2. O que a empresa faz e o que você mais quer delegar.
3. Quais áreas o time vai ter, de 1 a 10 além da Diretoria.
4. Quais agentes em cada área, a partir de um cardápio pronto que você pode cortar, renomear ou aumentar.
5. Qual modelo cada agente usa, seguindo a regra abaixo.
6. Se o escritório terá sala de reunião, sala de jogos e cabines.
7. Se o diretor deve ser impedido de editar certas pastas, para tudo ali passar por um agente.
8. Se o escritório liga só neste projeto ou em todas as suas conversas.

## Qual modelo cada agente usa

O kit recomenda um modelo para cada papel, parecido com a senioridade de um time de verdade:

| Papel do agente | Modelo recomendado |
|---|---|
| Planeja o trabalho (requisitos, plano técnico, estratégia, desenho de tela) | opus ou fable |
| Cuida de segurança | opus ou fable |
| Confere o trabalho dos outros ou cuida de produção (QA, revisão de código, DevOps) | opus |
| Opera, nível sênior (o complexo e o sensível) | opus |
| Opera, nível pleno (o dia a dia que segue padrão) | sonnet |
| Opera, nível júnior (o pequeno e mecânico) | haiku |

O motivo: um plano ruim, uma falha de segurança ou um erro que passa pela conferência custa mais do que a economia no modelo. Mas é só uma recomendação. Você pode trocar o modelo de qualquer agente na entrevista ou depois, direto no arquivo dele.

## O cardápio

| Área | Agentes prontos |
|---|---|
| Tecnologia | PM e requisitos, Tech Lead, Dev Júnior, Dev Pleno, Dev Sênior, UX e interface, QA, Revisor de código, Segurança, DevOps |
| Marketing | Estrategista, Redator, Designer, Analista de dados, SEO e blog, Revisor de marca |
| Comercial | Pesquisador de leads, Redator de propostas, Analista de CRM |
| Financeiro | Analista financeiro, Conciliador |
| Atendimento | Atendente de suporte, Base de conhecimento |

Para ver a lista com detalhes: `node ~/escritorio-de-agentes/instalar.js catalogo`

Não achou o agente que precisa? Peça na entrevista: a skill cria um agente novo com o que você descrever.

## O que o instalador altera

- `.claude/agents/` do seu projeto: um arquivo por agente. Agente que já existia é mantido.
- `CLAUDE.md` do seu projeto: um bloco "Time de agentes", entre marcadores. O resto do arquivo não muda.
- `.claude/settings.json` do projeto (ou `~/.claude/settings.json`, se você escolher ligar em todas as conversas): os ganchos que avisam o escritório.
- `.claude/time.json`: o time escolhido, para você ajustar depois.

Antes de alterar um arquivo que já existia, o instalador guarda uma cópia ao lado com o final `.antes-do-escritorio`.

Duas coisas para saber:

- Os ganchos e o bloco do `CLAUDE.md` guardam o caminho da pasta do kit no seu computador. Se o projeto é compartilhado com outras pessoas, cada uma precisa rodar `/montar-time` na própria máquina, ou você pode deixar esses arquivos fora do repositório.
- A trava do diretor é uma regra de processo para manter a delegação. Ela bloqueia a edição direta pelas ferramentas de arquivo e nada além disso, então não conte com ela como proteção de segurança.

## Como funciona

### O que são os ganchos

Gancho (em inglês, hook) é um aviso automático do Claude Code. Na configuração dele você pode dizer "quando acontecer isto, rode este comando", e o próprio Claude Code dispara esse comando sempre que o momento chega: quando você envia um pedido, quando ele vai usar uma ferramenta, quando um agente é chamado ou termina, quando ele pede uma permissão.

O instalador liga um gancho em cada um desses momentos. Todos rodam o mesmo comando pequeno, que só repassa o aviso para o escritório. É como o sensor da porta de uma loja: ele toca o sininho quando alguém entra, e nada mais. O escritório é quem ouve o sininho e mexe o boneco.

A trava do diretor também é um gancho, de outro tipo: ela dispara antes de o Claude editar um arquivo e pode responder que aquela edição não é permitida.

Os ganchos ficam no arquivo de configuração do Claude Code, o do projeto ou o geral da sua máquina, conforme você escolher na entrevista.

### O caminho de um aviso

Os ganchos do Claude Code avisam um servidor pequeno que roda só na sua máquina (127.0.0.1, porta 4747). Nada sai do seu computador: a página não carrega fontes, imagens nem scripts de fora, e outros sites abertos no navegador não conseguem ler o que passa por ele.

Um aviso: o que aparece na tela inclui os seus pedidos, nomes de arquivos e comandos. Se você espelhar o escritório numa TV ou gravar a tela, isso fica visível para quem estiver olhando.

| O que acontece no Claude Code | O que você vê no escritório |
|---|---|
| Você manda um pedido | O diretor pega a tarefa |
| O diretor chama um agente | O agente acende na própria mesa e mostra o que está fazendo |
| O agente termina | Ele volta a ficar livre e a tarefa soma em "Concluídas" |
| O Claude pede uma permissão | Toca a campainha, um alerta amarelo aparece em cima do diretor e o pedido entra no painel "Mesa do chefe" |
| O Claude termina a resposta com uma pergunta para você | Toca a campainha e a pergunta entra no painel "Mesa do chefe" |
| O Claude Code emite outro tipo de aviso | O aviso entra no painel "Dúvidas da equipe". É raro acontecer |

Cada conversa aberta ganha um diretor próprio na sala da Diretoria, até quatro ao mesmo tempo.

## Dia a dia

- Ligar o escritório: `node ~/escritorio-de-agentes/escritorio/server.js`
- Mudar o time: rode `/montar-time` de novo.
- Ver outro horário do dia: `http://localhost:4747/?hora=21`
- Ligar ou desligar a campainha: botão "Som" no canto da tela. Alguns navegadores só liberam o som depois do primeiro clique na página; nesse caso o botão mostra "Ativar som".
- Desligar os ganchos: `node ~/escritorio-de-agentes/instalar.js remover-ganchos --projeto <pasta do projeto>`
- Atualizar o kit: `git -C ~/escritorio-de-agentes pull` e depois `node ~/escritorio-de-agentes/instalar.js skill`

## Limites desta versão

- Um escritório e um time por máquina. Se você montar o time em outro projeto, o escritório passa a mostrar o mais recente.
- Até 10 áreas além da Diretoria. Área com mais de 16 agentes aparece dividida em duas salas.
- Testado no macOS.

## Créditos

Criado por Adriano Silveira, da [Flap Studio](https://flap.studio/?utm_source=github&utm_medium=referral&utm_campaign=escritorio-de-agentes&utm_content=rodape), para o projeto da [Wevichat](https://wevi.chat/?utm_source=github&utm_medium=referral&utm_campaign=escritorio-de-agentes&utm_content=rodape), plataforma de agentes de IA para atendimento no WhatsApp e no chat do site.
