> ⚠️ **Ficheiro temporário de passagem para o Windows.** Lê este guia e apaga este ficheiro depois de lido — não faz parte do projecto.

# Para o PC Windows — 21 dez 2026

Yuri, push feito a 21 dez 2026. Código no GitHub em branches novas, ZIPs como complemento (imagens e o resto), sem segredos em lado nenhum.

## GitHub — é por aqui que começas no Windows

- **Remember v12**: repo `whyviidee/music-request-app`, branch `remember-v12`, commit `678df5440ea6a4d788a907a31ae1c6cbe8aef768`
  https://github.com/whyviidee/music-request-app/commit/678df5440ea6a4d788a907a31ae1c6cbe8aef768
- **LibraryDJ correcções**: repo `whyviidee/library-dj`, branch `correcoes-astra-2026-12-21`, commit `75f052e6b79cefecaf0ae8d72964f12287920bfc` (relatórios em `docs/`). Main intocado.
  https://github.com/whyviidee/library-dj/commit/75f052e6b79cefecaf0ae8d72964f12287920bfc

No Windows, em cada repo: `git fetch origin` e depois `git switch remember-v12` / `git switch correcoes-astra-2026-12-21`.

⚠️ Ficou fora do push, por limite da via (só texto): imagens/capas/QR da Remember e o `.env.example`. Estão no `remember-v12.zip` — junta as imagens à branch antes de publicar e recria o `.env.example` a partir do ZIP (sem valores reais).

## O que vai em cada pacote

1. **remember-v12.zip** (4,3 MB) — App Remember, código actual. A pasta chama-se `music-request-remember-v11` mas o conteúdo é a v12 limada (o README da v12 confirma). Estado: v10 aprovada pelo Balona para a Passagem de Ano; v12 sem deploy. Para live falta: Upstash Redis na Vercel + `DJ_PIN` + o teu «sim, publica». Catálogo só tem 24 músicas, é o próximo passo grande.
2. **remember-docs-screens.zip** (2,4 MB) — READMEs e capturas reais v10/v11/v12 + análise.
3. **librarydj-correcoes.zip** (266 KB) — Cópia do LibraryDJ com as correcções do Astra (backend P1, segurança, UI, ronda 2 FixStudio). **Não é o repo completo** (faltam módulos discogs/pen/vocab) e o Rust não compilou aqui. No Windows/Mac: aplica sobre o repo `whyviidee/library-dj` numa **branch nova**, compila, corre os testes de interrupção escritos, e só depois merge com o teu sim ao diff. Nunca directo no main.
4. **librarydj-relatorios-visual.zip** (13 MB) — Review completa, report de correcções achado a achado, capturas antes/depois e trailer.
5. **lisboa-fps.zip** (18 KB) — Jogo Lisboa Rua Augusta, HTML jogável.
6. **relatorios-astra.zip** (81 KB) — Investigação dos 810 projectos + stack instalada (66 skills, HyperFrames, imagegen).
7. **prenda-catarina.zip** (21 MB) — Cartão final frente/verso, jogo dos nove patamares v2, planos Sintra. Impressão ainda à espera do teu veredicto.

## Próximos passos no Windows

- Remember: `git switch remember-v12`, juntar imagens do ZIP, `npm install` se preciso, expandir catálogo, ligar Upstash + DJ_PIN quando disseres «sim, publica».
- LibraryDJ: `git switch correcoes-astra-2026-12-21`, compilar/testar, rever diff, merge só com sim. Chaves Discogs/Groq/Gemini já rodadas por ti; falta endpoint Discogs no servidor + Keychain.
- Codex/Astra no Windows: login com a tua conta ChatGPT Plus; modelo principal Astra. O 6.3 ainda não chegou à conta, testar outra vez nos próximos dias.

## O que ficou de fora e porquê

- Segredos: `.env`, tokens, `auth.json`, sessões Tidal/Codex — nunca viajam em ZIP. Verificado: nenhum pacote os contém, nem chaves no código.
- `node_modules` e `target/` — peso morto, reinstala-se.
- Versões antigas da Remember (v2–v10 código) — ficam aqui; a v12 é a que conta. Se precisares de alguma, pede.
- Nada foi publicado em sites/apps nem push para main de repo nenhum — só as duas branches novas acima.
