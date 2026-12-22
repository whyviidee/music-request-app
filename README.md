# REMEMBER 90vs00 | Discos Pedidos

Aplicação web da branch codex/remember-live, baseada na remember-v12. O código activo está em index.html, live/, api/, domain.js, catalog.js e server.mjs. A pasta src e a documentação antiga de InstantDB pertencem à versão anterior.

## Operar uma festa com iPad e TV

Usa o servidor Node em instância única. A gestão de várias festas depende deste servidor. O modo Vercel antigo só suporta o evento único. O endereço principal / continua a apontar para o evento único de compatibilidade.

1. Abre /admin e entra com o código da equipa. Em ensaio local, basta carregar em Entrar. Cria a edição com nome, local e data. Duplicar reaproveita catálogo e identidade e deixa os pedidos, votos e histórico em branco. Cada nova edição começa fechada.
2. Guarda o QR em SVG ou escolhe a cena QR na cabine. A câmara do público abre /f/CÓDIGO. O QR identifica a edição, não é uma prova de presença física. Quem tiver a ligação pode participar enquanto os pedidos estiverem abertos.
3. No computador do DJ usa o ambiente de trabalho expandido. Mantém o software de mistura no primeiro monitor. Abre /tv/CÓDIGO no segundo monitor e ativa o ecrã inteiro. Para LED usa o sinal de vídeo indicado pela produção. A prévia da cabine assume 16:9.
4. Abre /dj/CÓDIGO no iPad, entra e toca em Controlar TV. As cenas mudam imediatamente. Para enquadrar, escolhe Emissão, reduz o tamanho com o canto ou a barra e arrasta. Para ajustar o código, escolhe uma cena com QR e Posição do QR. Aplica na TV quando estiveres satisfeito. Repor também requer aplicação. O vídeo local tem de ser escolhido na máquina que emite e não é transmitido ao iPad.
5. Se o áudio vier da mesa para o computador, abre outra janela da cabine nesse computador e ativa o reconhecimento apenas aí. Testa a entrada de linha ou a interface USB antes da abertura. O iPad pode acompanhar e operar a mesma edição. Não há integração direta com os programas de DJ.
6. Abre os pedidos na gestão. Fechar pedidos suspende também votos da ronda, mas o relógio continua. No fim, exporta o relatório e escolhe Terminar festa em /admin. A decisão é definitiva. A TV e o público deixam de apresentar o QR e a aplicação rejeita novos pedidos.

### Ensaio e isolamento

O comando npm run ensaio dá acesso a /studio com a opção Simular pista. A simulação gera até 120 votos por arranque, um a cada 1,2 segundos. Repor ensaio volta à seleção inicial. Para ensaiar uma edição própria usa /admin e depois Três ecrãs. Os pedidos aí são dessa edição. O simulador só funciona no estúdio de treino sem código.

As edições ficam em .remember-events.local ou na diretoria privada REMEMBER_DATA_DIR, uma por ficheiro. O ensaio usa .remember-training.local. Nunca publicar esses dados nem partilhar a diretoria entre processos. Guarda cópias de segurança fora da pasta pública. O PIN de administração é da instalação; a gestão de cada festa pode emitir um código DJ exclusivo para essa edição, válido por 24 horas. Para usar equipamentos diferentes são precisos HTTPS e um domínio acessível pelos dispositivos. Localhost só funciona no computador onde corre o servidor.

O teste python event-test.py valida edição, QR, permissões, isolamento, cabine tátil, composição da TV, persistência e encerramento com sessões independentes e ficheiros temporários.

## Ensaio no computador

Usa Node 22. Na pasta do projecto, executa `npm ci` se ainda não tiveres dependências e `npm start`.

• [Pista](http://127.0.0.1:8765/)
• [Cabine](http://127.0.0.1:8765/?v=dj)
• [TV](http://127.0.0.1:8765/?v=tv)

Em modo local o servidor só escuta em loopback. A entrada na cabine é directa e o QR aponta para o próprio computador. Para simular participantes diferentes usa perfis de navegador separados. O estado sobrevive a reinícios em .remember-ensaio.local. Nunca publicar os ficheiros .local.

## Operação

1. Na cabine, abre Gestão, confirma o nome da noite e escolhe REMEMBER ou Ericeira. A segunda opção inclui o cartaz de 31/12/26. Usa-a apenas nessa edição.
2. Em Gestão importa a selecção CSV do Library DJ. O browser selecciona Title, Artist, BPM, Key, Year, Moment e Remixer. Ano original de 1990 a 2009. Título e artista iguais agregam versões por Remixer. Revê os BPM assinalados com asterisco antes do set. A importação acrescenta ou actualiza o catálogo inicial de 120 temas, 60 de cada década. Os temas sem BPM ficam fora das sugestões por proximidade.
3. Na TV passa o rato no canto inferior direito. Escolhe um vídeo local, se quiseres, e activa o ecrã inteiro. O vídeo é silencioso e fica só neste separador. Volta a seleccioná-lo se recarregares. Em Automático, as cenas mudam a cada 21 segundos. Emissão TV permite fixar uma cena ou voltar ao automático.
4. Cada pedido novo vale um voto. Até três pedidos por sessão com 60 segundos de intervalo. Apoios a temas já pedidos não gastam quota. A mesma sessão só conta uma vez por tema. O marcador soma votos em fila e nas músicas já tocadas. Arquivar retira da contagem. Uma sugestão privada só conta após validação. Não existe escolha directa de década. A ronda de três temas é opcional, dura 60 segundos e admite um prolongamento por empate. O DJ continua responsável pela mistura.
5. Usa BPM para inverter a ordenação, Proximidade e a margem para escolher o próximo tema. Marca a referência à mão ou com Tap. Em ••• podes fixar em privado e anunciar um candidato. A tocar regista a decisão do DJ e conserva os totais. A app não controla os decks.
6. No fim fecha os pedidos e exporta o relatório JSON em Gestão. Contém sugestões privadas e deve ficar com a equipa.

## Publicação a preparar

Preferir uma única instância Node com disco persistente e HTTPS à frente do servidor. Configurar PUBLIC_URL com a origem HTTPS sem caminho, EVENT_ID único por instalação, DJ_PIN longo e aleatório em segredo, SESSION_SECRET com 32 bytes aleatórios codificados em base64url ([configuração e migração](docs/ansa/SESSIONS.md)), HOST e PORT conforme o alojamento. Restringir a origem ao domínio final. O proxy deve encaminhar /stream sem buffering. A administração pode emitir um código DJ limitado à festa. Ainda não existem contas individuais, revogação por operador nem exclusão mútua entre dois DJs. Acordar quem opera os controlos.

Apenas para o modo antigo de uma festa, alternativa Vercel com UPSTASH_REDIS_REST_URL e UPSTASH_REDIS_REST_TOKEN privados, mais as quatro variáveis de evento e sessão. Esta via usa consultas a cada 1,5 s e escrita condicional com tentativas limitadas. Não foi ensaiada sob carga e pode recusar gravações concorrentes. Não assumir que os resultados do ensaio Node local se aplicam a esta via. Nunca misturar os dois modos para a mesma festa.

Antes da abertura validar na rede real o QR a partir de outro telefone, quotas, reconexão, distância da TV, legibilidade, permissões para os materiais, transição entre DJs e duração do espectáculo. Garantir cópia local de reserva e definir retenção do relatório e dos dados da sessão.

## Verificação

`npm test` valida regras e sessão; `npm run test:http` valida autorização e limites HTTP com dependências instaladas. `node load-test.mjs` lança uma instância isolada e envia 150 pedidos. `python check-live.py` requer Playwright para Python e Chrome, configurável com CHROME. Usa eventos temporários isolados.

## Referências

• [Perfil e símbolo oficial](https://www.instagram.com/remember.90vs00/)
• [Cartaz de Lisboa](https://www.instagram.com/remember.90vs00/p/DgshWTIRZGV/)
• [Identidade de Dezembro](https://www.instagram.com/remember.90vs00/p/DhNeDEVgNKj/)
• [Cartaz da Ericeira](https://3cket.com/pt/event/passagem-de-ano-2026-2027-you-and-the-sea)
• [Edição de Lisboa na Shotgun](https://shotgun.live/pt-pt/events/remember-90-vs-00-23-outubro)
• [Referência da grelha e lettering no Xceed](https://xceed.me/pt/lisboa/event/remember-the-90s-vs-00s-i-want-it-that-way/208819)

As capas vêm dos endereços de artwork em assets/covers/covers.json da v12. Não são uma garantia de correspondência com a versão nos decks.

## Ensaio com os três ecrãs

Executa `npm run ensaio` e abre [o estúdio local](http://127.0.0.1:8777/studio). A porta 8777 é exclusiva do ensaio em memória. Os votos de arranque são simulados e não entram no estado do evento. Repor ensaio volta à fila inicial. Para abrir a pista, a cabine ou a TV individualmente, clica no título de cada coluna.

Para ver o percurso completo, selecciona Novos na cabine e pede Freed From Desire na pista. Muda a emissão para Top 3. No separador Votar, apoia Temperature e observa a mudança na classificação. Experimenta BPM e Proximidade. Na emissão selecciona A tocar e marca Blue na cabine. A app mostra a escolha, o DJ controla o áudio nos decks.

O ensaio corre no mesmo computador. O QR local não dá acesso à sala. O comando `python studio-test.py` verifica as três vistas no Chrome, com o mesmo ambiente de testes de check-live.py. O cabeçalho usa a [arte da campanha oficial do Instagram](https://www.instagram.com/remember.90vs00/p/DgshWTIRZGV/) com enquadramento próprio para separar a identidade da informação da edição.

## Som da cabine

Na cabine, escolhe **Reconhecer som**. Para preparar uma faixa, selecciona o título e o ficheiro correspondente. Para um lote, usa ficheiros com o artista e o título no nome. Confirma o total de temas preparados. As impressões ficam no IndexedDB deste perfil de navegador. A aplicação não envia o áudio ao servidor.

Selecciona a entrada da mesa ou o microfone, carrega em **Activar escuta** e autoriza a captação. Usa localhost ou HTTPS. Mantém a cabine aberta. Duas janelas consecutivas de cinco segundos têm de identificar a mesma gravação. Cinco leituras sem correspondência retiram a indicação automática. Para terminar, toca no indicador da escuta. Podes sempre assumir o controlo manual.

Remisturas, mudanças de velocidade, ruído e sobreposição de faixas podem impedir o reconhecimento. Ensaiar a cadeia de áudio real antes de usar em palco. A pesquisa por título, artista ou ano tolera pequenos erros. A votação de cada década é calculada a partir das músicas.

As sessões já guardadas preservam o catálogo existente. Para um novo ensaio isolado usa npm run ensaio e abre /studio.
