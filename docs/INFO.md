# RememberRequestApp — Plano técnico (MVP funcional)

> Festa: **Remember 90 vs 2000** (anos 90/2000/2010). App para pedir músicas ao DJ via QR code.

---

## 1) Objetivo do MVP

Criar uma aplicação web (mobile‑first) onde:

* Utilizador lê **QR code** → abre app.
* **Registo/Login** com **email + password** (InstantDB Auth).
* Vê **evento ativo** → entra na **página de pedidos**.
* Submete **pedido de música** (nome da música + artista). A app tenta **preencher metadados** (álbum, ano, género, **BPM**, duração, imagem) pesquisando na internet. Se não encontrar, guarda o que o utilizador escreveu.
* **DJ Dashboard** em tempo‑real: lista pedidos, com **ordenar por BPM/Nome/Artista/Data**; **aceitar/rejeitar**; **refresh** da lista e **refresh de metadados** por faixa.
* **Notificação in‑app** ao utilizador quando o pedido é **aceite** (“foi aceite, o DJ vai tentar encaixar no set”) ou **rejeitado** (“tenta outra faixa / não está na biblioteca”).

> **Não focar em UI bonita** agora – foco em fluxo e dados funcionais.

---

## 2) Stack sugerida

* **Frontend**: React + Vite (ou Next.js) – PWA leve.
* **Backend/DB**: **InstantDB** (Auth + Collections + Realtime/Subscriptions).
* **Edge function** (serverless): Cloudflare Worker / Vercel Edge Function para **metadados de música** (evita expor chaves públicas dos serviços externos).
* **Bibliotecas metadados** (via edge):

  1. Apple **iTunes Search API** (sem auth) – título/autor/álbum/arte/preview.
  2. **Spotify Web API** (audio-features → **BPM**/key/mode/energy). Requer client credentials.
  3. **Deezer** (alternativa pública para match de track).
  4. **TheAudioDB** / **Last.fm** (género/álbum/arte – chave API gratuita opcional).
* **Heurística de BPM** (fallback): estimativa por género/ano quando o BPM não for encontrado.

> **Segurança**: **NUNCA** embutir Token/API keys no frontend. Usar variáveis de ambiente no Worker/Edge.

---

## 3) Fluxos (happy path)

1. **QR → /**

   * Se **logged in** → redireciona para **/events**.
   * Se **não** → mostra **/auth** (email + password). Link para criar conta.
2. **/events**

   * Lista **evento(s) ativos** (ex.: “Remember 90 vs 2000 – 21/10/2025”).
   * Click → **/events/:eventId/requests**
3. **/events/:eventId/requests** (página do público)

   * Form: **songTitle**, **artist** (obrigatórios), opcional **mensagem**.
   * Auto‑complete/lookup: ao perder foco ou ao clicar “Buscar metadados”, chama **/api/metadata?q=...** e preenche **álbum, ano, capa, BPM**.
   * Submit → cria **Request** com estado **"pending"** + metadados (confiáveis) + flags (**metadataStatus**: found/partial/estimated/none).
   * Mostra status: pending/accepted/rejected em tempo real (subscrição no próprio pedido do utilizador).
4. **/dj** (Dashboard – apenas DJ)

   * Lista **requests** do **evento atual**, **tempo‑real** (subscrição).
   * Topbar: **Refresh lista** (força re‑fetch) + **Filtro/Ordenação**.
   * Em cada item: botões **Accept** / **Reject**; **Refresh Metadata**; badge **BPM**; tags de **qualidade** dos metadados.
   * Ordenação: **BPM**, **Título**, **Artista**, **Hora do pedido**; Filtro por **estado**.

---

## 4) Esquema de dados (InstantDB Collections)

> Convenções: `snake_case` nos campos; timestamps ISO; todas as coleções com `created_at`, `updated_at`.

### users

* `id` (string, InstantDB)
* `email` (string, unique)
* `role` (enum: `user` | `dj` | `admin`)
* `display_name` (string)
* `created_at`, `updated_at`

### events

* `id`
* `name` ("Remember 90 vs 2000")
* `starts_at` (ISO)
* `ends_at` (ISO)
* `is_active` (bool)
* `venue` (string)
* `qr_slug` (string, ex.: `remember-21-10-2025`)
* `created_at`, `updated_at`

### requests

* `id`
* `event_id` (fk events)
* `user_id` (fk users)
* **Input do utilizador**

  * `input_title` (string)
  * `input_artist` (string)
  * `note` (string, opcional)
* **Metadados resolvidos**

  * `title` (string)
  * `artist` (string)
  * `album` (string)
  * `year` (int)
  * `genre` (string)
  * `bpm` (number, opcional)
  * `bpm_source` (enum: `spotify` | `other` | `estimated` | `unknown`)
  * `cover_url` (string)
  * `external_ids` (obj: `{ spotify_id?, itunes_id?, deezer_id? }`)
  * `metadata_status` (enum: `found` | `partial` | `estimated` | `none`)
  * `metadata_last_checked_at` (ISO)
* **Estado do pedido**

  * `status` (enum: `pending` | `accepted` | `rejected`)
  * `decision_by` (user_id DJ, opcional)
  * `decision_at` (ISO)
  * `decision_note` (string, opcional – ex.: motivo da rejeição)
* `created_at`, `updated_at`

### notifications

* `id`
* `user_id`
* `request_id`
* `type` (enum: `accepted` | `rejected`)
* `message` (string)
* `read` (bool)
* `created_at`

---

## 5) Regras de acesso (ACL – guia)

* **users**: cada um lê/edita o próprio perfil; `role` só por admin.
* **events**: todos podem **ler** eventos **ativos**; criar/editar só DJ/Admin.
* **requests**:

  * **create**: qualquer utilizador autenticado.
  * **read**:

    * **DJ/Admin**: todos os pedidos do evento.
    * **User**: apenas **os seus** pedidos.
  * **update**:

    * **User**: não (após criado).
    * **DJ/Admin**: pode atualizar `status`, `decision_*`, metadados.
* **notifications**: apenas o **destinatário** lê.

> Em InstantDB, aplicar rules/filters no client (se existir suporte nativo) e reforçar no edge ao escrever.

---

## 6) API (Edge) – Endpoints sugeridos

**Base:** `/api`

* `GET /metadata?q={query}`

  * Query: `"<title> <artist>"`.
  * Passos: iTunes → Spotify search → Spotify audio-features (BPM) → Deezer/Last.fm como fallback.
  * Resposta:

    ```json
    {
      "title":"...","artist":"...","album":"...","year":1999,
      "genre":"Pop","bpm":128,"bpm_source":"spotify",
      "cover_url":"https://...","external_ids":{"spotify_id":"..."},
      "confidence":0.92
    }
    ```

* `POST /metadata/refresh` (body: `{ requestId }`)

  * Re-executa a pipeline acima para uma faixa existente.

> **Rate‑limit** (ex.: 30 req/min) + cache por `external_ids`.

---

## 7) Pipeline de metadados (ultra‑pensado)

1. **Normalizar entrada**: trim, remover parênteses / "feat." para o match, manter variante original para exibir.
2. **iTunes Search** pelo par Título+Artista → pega álbum, ano, capa, preview.
3. **Spotify Search** → pega `track.id`.
4. **Spotify Audio Features** → `tempo` (BPM), `key`, `mode`, `energy`, `danceability`.
5. **Reconciliation**: se títulos divergirem muito, manter **input do utilizador** e marcar `metadata_status: partial`.
6. **Fallback BPM**:

   * Se `tempo` ausente, estimar por género/ano (ver tabela abaixo) e marcar `bpm_source: estimated` + `metadata_status: estimated`.
7. **Guardar** no request **apenas** metadados com `confidence >= threshold` (ex.: 0.7).
8. **Idempotência**: se já existe `external_ids.spotify_id`, não refazer search; ir direto a `audio-features`.

### Tabela heurística de BPM (fallback)

> Valores típicos por género/era (usados **só** quando não houver BPM confiável):

* **House/Eurodance (90s/00s)**: 118–130 (usar 124 como default).
* **Trance (90s/00s)**: 130–145 (default 138).
* **Hip‑Hop/Rap (90s/00s/10s)**: 80–100 (default 92). *Nota*: half‑time pode dar ~70–90.
* **R&B (90s/00s/10s)**: 70–95 (default 88).
* **Pop (90s/00s/10s)**: 90–130 (default 120).
* **Drum & Bass (90s/00s)**: 165–175 (default 172).
* **UK Garage/2‑step**: 130–138 (default 132).
* **Techno**: 125–135 (default 130).

Heurística adicional: se `genre` ausente, estimar pelo **ano** e **palavras‑chave** no título/álbum (ex.: “Remix”, “Trance Mix” → usar cluster Trance/House).

---

## 8) Cópias de mensagens (UX do utilizador)

* **Aceite** (mostrar no pedido + notificação):

  * PT: *“🎉 O teu pedido foi **aceite**! O DJ vai tentar encaixar esta faixa no set. Obrigado pela paciência 🙏”*
  * EN: *“🎉 Your request was **accepted**! The DJ will try to fit it into the set. Thanks for your patience 🙏”*
* **Rejeitado**:

  * PT: *“😅 Desta vez não vai dar. **Tenta outra música** — o DJ não tem esta na biblioteca.”*
  * EN: *“😅 Not this time. **Try another track** — the DJ doesn’t have this one in the library.”*
* **Pendente**: *“⏳ Pedido enviado! Assim que houver novidades avisamos por aqui.”*

---

## 9) Ordenação e filtros (DJ)

* **Sort**: `bpm` (asc/desc), `title`, `artist`, `created_at`.
* **Filter**: `status in [pending, accepted, rejected]`, `metadata_status in [found, partial, estimated, none]`.
* **Busca**: por `title`/`artist`.

---

## 10) Notificações (MVP)

* **In‑app realtime**: subscrição no documento do `request` do próprio utilizador – quando `status` muda, aparece toast.
* (Opcional) **Email**: via InstantDB/email provider.

---

## 11) Tarefas de implementação (checklist)

* [ ] Setup projeto React/Next + SDK InstantDB.
* [ ] Auth (email/password) + roles (`user`, `dj`).
* [ ] Collections: `events`, `requests`, `notifications`.
* [ ] Página **/auth**.
* [ ] Página **/events** (listar ativos).
* [ ] Página **/events/:id/requests** (form + autosuggest + submit + status realtime).
* [ ] **Edge** `/api/metadata` + `/metadata/refresh` com cache.
* [ ] **/dj**: lista realtime + ordenar/filtrar + aceitar/rejeitar + refresh metadata.
* [ ] Regras de acesso (no client + no edge ao escrever/atualizar).
* [ ] UX mensagens (toasts/notifications).
* [ ] Deploy + gerar QR (link para `/`).

---

## 12) Esqueleto de código (resumo)

> **Nota**: substituir IDs/tokens por variáveis de ambiente. Nunca expor segredos no cliente.

### 12.1 InstantDB (pseudo)

```ts
import { Instant } from 'instantdb-client';

export const db = new Instant({
  appId: import.meta.env.VITE_INSTANT_APP_ID, // f5dac1a5-... (ENV)
  token: import.meta.env.VITE_INSTANT_TOKEN,  // 69f0e0b2-... (ENV)
});
```

### 12.2 Auth

```ts
// signup
await db.auth.signUpWithEmail({ email, password });
// login
await db.auth.signInWithEmail({ email, password });
// get user
const user = await db.auth.getUser();
```

### 12.3 Criar pedido

```ts
const payload = {
  event_id,
  user_id: user.id,
  input_title: form.title,
  input_artist: form.artist,
  note: form.note ?? null,
  status: 'pending',
  metadata_status: 'none',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
};
const req = await db.collection('requests').create(payload);
```

### 12.4 Subscrição (realtime) – página do DJ

```ts
const unsub = db.collection('requests')
  .where('event_id', '==', currentEventId)
  .onSnapshot((docs) => setRequests(sortDocs(docs, sortBy)));
```

### 12.5 Aceitar/Rejeitar

```ts
await db.collection('requests').doc(requestId).update({
  status: 'accepted',
  decision_by: djUser.id,
  decision_at: new Date().toISOString(),
});
```

### 12.6 Refresh de metadados (cliente → edge)

```ts
const meta = await fetch(`/api/metadata?q=${encodeURIComponent(q)}`).then(r=>r.json());
await db.collection('requests').doc(requestId).update({
  ...mapMeta(meta),
  metadata_status: meta.bpm ? 'found' : 'partial',
  bpm_source: meta.bpm ? meta.bpm_source : 'unknown',
  metadata_last_checked_at: new Date().toISOString(),
});
```

---

## 13) Edge function (exemplo Node – pseudo)

```ts
import { Hono } from 'hono';
import { spotifyClient } from './spotify';

const app = new Hono();

app.get('/metadata', async (c) => {
  const q = c.req.query('q');
  if (!q) return c.json({ error: 'q required' }, 400);
  // 1) iTunes
  const it = await fetch(`https://itunes.apple.com/search?media=music&limit=1&term=${encodeURIComponent(q)}`).then(r=>r.json());
  const best = it.results?.[0];
  let out = best ? {
    title: best.trackName,
    artist: best.artistName,
    album: best.collectionName,
    year: new Date(best.releaseDate).getFullYear(),
    cover_url: best.artworkUrl100?.replace('100x100','600x600'),
    external_ids: { itunes_id: String(best.trackId) },
  } : {};
  // 2) Spotify → BPM
  const sp = await spotifyClient.searchTrack(q);
  if (sp?.tracks?.items?.length) {
    const t = sp.tracks.items[0];
    out = { ...out, title: out.title ?? t.name, artist: out.artist ?? t.artists[0].name, external_ids: { ...out.external_ids, spotify_id: t.id } };
    const feats = await spotifyClient.audioFeatures(t.id);
    if (feats?.tempo) out = { ...out, bpm: Math.round(feats.tempo), bpm_source: 'spotify' };
  }
  // 3) Fallback BPM por género/ano
  if (!out.bpm) {
    const genre = out.genre ?? inferGenre(q, out);
    out.bpm = estimateBPM(genre, out.year);
    out.bpm_source = out.bpm ? 'estimated' : 'unknown';
  }
  out.metadata_status = out.bpm ? 'found' : 'partial';
  out.confidence = scoreConfidence(q, out);
  return c.json(out);
});

export default app;
```

---

## 14) Roteamento (páginas)

* `/auth` — login/signup
* `/events` — lista eventos ativos
* `/events/:id/requests` — formulário + status
* `/dj` — dashboard

---

## 15) Considerações de produção

* **Proteção de rotas**: `/dj` apenas `role = dj|admin`.
* **Debounce/cancel** em buscas de metadados (evitar spam).
* **Cache** de metadados por `artist+title` (ex.: 24h).
* **Deduplicação**: evitar pedidos idênticos em poucos minutos.
* **Logs** e **observabilidade** para a edge function.

---

## 16) Próximos passos (para começar a programar hoje)

1. Criar projeto Vite/React + Auth InstantDB.
2. Criar coleções `events`, `requests`, `notifications`.
3. Seed: 1 evento ativo (Remember 90 vs 2000 – **21/10/2025**).
4. Implementar **/auth**, **/events**, **/events/:id/requests** (submit simples sem metadados).
5. Implementar **/dj** (lista realtime + aceitar/rejeitar).
6. Adicionar **/api/metadata** e o botão **Refresh Metadata**.
7. Polir mensagens e ordenações.

---

## 17) Observação sobre credenciais

* App ID público: **f5dac1a5-7321-4f82-ba43-3a53e7c51032** pode ir no client.
* **Token** e chaves de Spotify/Last.fm **NÃO** devem ir no client. Guardar como **ENV** no backend/edge e nunca commitar.

---

*(Este documento é a base única do MVP; vamos iterar daqui.)*
