# 🎧 RememberRequestApp - Estratégia de BPM & Arquitetura Técnica

> **Documento técnico detalhado**: Sistema multi-source para obtenção precisa de BPM crítico para DJs

---

## 📋 Índice

1. [Contexto & Problema](#contexto--problema)
2. [Pesquisa de APIs](#pesquisa-de-apis)
3. [Estratégia Multi-Source de BPM](#estratégia-multi-source-de-bpm)
4. [Problema Double/Half-Time](#problema-doublehalf-time)
5. [Arquitetura da Solução](#arquitetura-da-solução)
6. [Schema de Dados Detalhado](#schema-de-dados-detalhado)
7. [Pipeline de Metadados](#pipeline-de-metadados)
8. [Interface DJ Dashboard](#interface-dj-dashboard)
9. [Implementação Técnica](#implementação-técnica)
10. [Segurança & Performance](#segurança--performance)

---

## 🎯 Contexto & Problema

### O BPM é CRÍTICO para DJs

Para um DJ profissional, o **BPM (Beats Per Minute)** é absolutamente essencial para:

- **Beatmatching**: Sincronizar batidas entre duas faixas
- **Harmonic mixing**: Escolher o momento ideal para transições
- **Energy flow**: Construir e controlar a energia do set
- **Genre blending**: Misturar géneros usando half-time/double-time

### Desafio

Obter BPM **preciso e confiável** de músicas dos anos 90/2000/2010 através de APIs públicas, com validação automática de erros comuns (double-time/half-time).

---

## 🔍 Pesquisa de APIs

### Comparação Completa de APIs de Música & BPM

| API | BPM? | Precisão | Custo | Auth | Outros Dados | Notas |
|-----|------|----------|-------|------|--------------|-------|
| **Spotify Web API** | ✅ Sim | Alta (com issues) | Grátis | Client Credentials | Key, Energy, Danceability, Loudness | Problemas conhecidos de double/half-time |
| **GetSongBPM** | ✅ Sim | Muito Alta | Grátis (c/ attribution) | API Key | Key, Time Signature, Genres | Database curada manualmente |
| **AcousticBrainz** | ✅ Sim | Média-Alta | Grátis | Não | BPM histograms, Key, Rhythm | Serviço descontinuado mas API ativa |
| **iTunes Search** | ❌ Não | N/A | Grátis | Não | Álbum, Ano, Artwork, Preview | Óptimo para metadados gerais |
| **Last.fm** | ❌ Não | N/A | Grátis | API Key | Tags, Similar Tracks, MusicBrainz ID | Dados sociais/tags |
| **TheAudioDB** | ❌ Não | N/A | Grátis | API Key | Artwork, Bio, MusicBrainz ID | Foco em artwork |
| **Deezer** | ❌ Não | N/A | Grátis | Não | Track info básica | Alternativa ao iTunes |
| **MusicBrainz** | ❌ Não | N/A | Grátis | Não | IDs canónicos, Relationships | Database de referência |

### Conclusões da Pesquisa

#### ✅ **Spotify Web API** - Fonte Principal

**Endpoint**: `GET https://api.spotify.com/v1/audio-features/{id}`

**Dados retornados**:
```json
{
  "tempo": 118.211,
  "time_signature": 4,
  "key": 7,
  "mode": 1,
  "energy": 0.842,
  "danceability": 0.725,
  "loudness": -5.883,
  "speechiness": 0.0556,
  "acousticness": 0.00146,
  "instrumentalness": 0.00686,
  "liveness": 0.0866,
  "valence": 0.428
}
```

**Autenticação**: Client Credentials Flow (server-side)
```bash
POST https://accounts.spotify.com/api/token
Content-Type: application/x-www-form-urlencoded

grant_type=client_credentials&client_id=XXX&client_secret=YYY
```

**Rate Limit**: ~180 requests/minuto

**Problemas Conhecidos**:
- ⚠️ **Double/Half-Time Detection**: Em testes, ~25% das músicas têm BPM detectado em subdivisões incorretas
- Hip-Hop frequentemente aparece em double-time (ex: 92 BPM → 184 BPM)
- Drum & Bass às vezes aparece em half-time (ex: 172 BPM → 86 BPM)
- **Precisão**: 3 casas decimais (ex: 118.211), mas pode estar uma oitava acima/abaixo

#### ✅ **GetSongBPM** - Validação Cruzada

**Endpoint**: `GET https://api.getsongbpm.com/song/?api_key={key}&id={id}`

**Vantagens**:
- Database **curada manualmente** por DJs
- BPM mais "humano" (menos erros de subdivisão)
- Inclui key e time signature

**Limitações**:
- Requer registo e API key
- Coverage menor que Spotify (nem todas as músicas)
- Requer attribution link (termo de uso gratuito)

**Uso ideal**: Cross-validation quando Spotify BPM parecer suspeito

#### ✅ **AcousticBrainz** - Fallback Gratuito

**Endpoint**: `GET https://acousticbrainz.org/api/v1/{mbid}/low-level`

**Dados BPM**:
```json
{
  "rhythm": {
    "bpm": 128.5,
    "bpm_histogram_first_peak_bpm": {
      "mean": 128.2,
      "median": 128.0
    },
    "bpm_histogram_second_peak_bpm": {
      "mean": 64.1,
      "median": 64.0
    }
  }
}
```

**Vantagens**:
- Totalmente gratuito
- Múltiplos BPM peaks (útil para detectar alternativas)
- Não requer autenticação

**Limitações**:
- Requer MusicBrainz ID (necessita lookup adicional)
- Serviço descontinuado em 2022 (API continua ativa mas sem novos dados)
- Rate limit: 10 requests/10 segundos

---

## 🎵 Estratégia Multi-Source de BPM

### Pipeline de 4 Tiers com Fallbacks

```
┌─────────────────────────────────────────────────────┐
│                                                     │
│  TIER 1: Spotify Audio Features                    │
│  ├─ Search track by "title artist"                 │
│  ├─ Get track.id                                    │
│  └─ Get audio-features → tempo, key, energy        │
│                                                     │
│       ↓ (se BPM suspeito ou para validação)        │
│                                                     │
│  TIER 2: GetSongBPM (Cross-Validation)             │
│  ├─ Search by "title artist"                       │
│  ├─ Compare BPM com Spotify                        │
│  └─ Se discrepância > 10 BPM → flag               │
│                                                     │
│       ↓ (se música não existe em Spotify)          │
│                                                     │
│  TIER 3: AcousticBrainz (Fallback)                 │
│  ├─ Lookup MusicBrainz ID via iTunes/MusicBrainz  │
│  ├─ Get low-level features                         │
│  └─ Use bpm_histogram peaks                        │
│                                                     │
│       ↓ (last resort)                               │
│                                                     │
│  TIER 4: Heurística por Género + Ano               │
│  └─ Estimativa baseada em tabela de géneros        │
│                                                     │
└─────────────────────────────────────────────────────┘
```

### Tabela Heurística de BPM (Tier 4)

| Género/Era | BPM Range | Default | Notas |
|------------|-----------|---------|-------|
| **House/Eurodance** (90s/00s) | 118-130 | 124 | Detectar keywords: "remix", "dance" |
| **Trance** (90s/00s) | 130-145 | 138 | Subgéneros: uplifting, progressive |
| **Hip-Hop/Rap** (90s/00s/10s) | 80-100 | 92 | ⚠️ ATENÇÃO half-time comum! |
| **R&B** (90s/00s/10s) | 70-95 | 88 | Slow jams mais baixo |
| **Pop** (90s/00s/10s) | 90-130 | 120 | Muito variável |
| **Drum & Bass** (90s/00s) | 165-175 | 172 | ⚠️ Pode vir como ~86 BPM |
| **UK Garage/2-step** | 130-138 | 132 | Era 2000s |
| **Techno** | 125-135 | 130 | Detroit/Berlin styles |
| **Breakbeat/Big Beat** (90s) | 125-140 | 130 | The Prodigy, Fatboy Slim |

**Heurística adicional**:
- Se `year < 1995` e `genre=Dance` → provavelmente Eurodance (124 BPM)
- Se `title.includes('Remix')` → adicionar 5-10 BPM ao default
- Se `artist` conhecido por género específico → usar range desse género

---

## ⚠️ Problema Double/Half-Time

### O Que É?

**Double-time**: BPM detectado é o **dobro** do "sentido" humano
- Ex: Hip-Hop a 92 BPM detectado como 184 BPM

**Half-time**: BPM detectado é **metade** do "sentido" humano
- Ex: Drum & Bass a 172 BPM detectado como 86 BPM

### Por Que Acontece?

APIs de detecção automática analisam **onset detection** (ataque de sons). Dependendo de qual elemento rítmico é mais proeminente:
- **Snare** dominante → BPM correto
- **Kick** dominante → pode dar double-time
- **Hi-hat** dominante → pode dar subdivisões erradas

Segundo pesquisa:
> "The most trust-worthy sound for BPM detection is snare, not bass or kick, which is why sometimes on specific genres BPM detection algorithms detect half/double BPM."

### Comparação: DJ Software vs APIs

**Teste de Precisão** (fonte: discussões Serato/Rekordbox):

| Software | Precisão BPM | Double/Half-Time | Notas |
|----------|--------------|------------------|-------|
| **Traktor** | ⭐⭐⭐⭐⭐ | Melhor detecção | "Got the BPM right all the time, correctly detected low BPM hip hop tracks at 65bpm" |
| **Rekordbox** | ⭐⭐⭐⭐ | Boa inicial detection | Mais preciso na análise inicial |
| **Serato** | ⭐⭐⭐⭐ | Alta success rate | "Higher success rate than Rekordbox, less time adjusting beatgrids" |
| **Spotify API** | ⭐⭐⭐ | Issues conhecidos | ~25% com subdivisões incorretas |

### Solução: Validação Algorítmica

```typescript
interface BPMValidation {
  correctedBPM: number;
  confidence: 'high' | 'medium' | 'low';
  flags: string[];
  alternatives: number[];
}

function validateBPM(
  bpm: number,
  genre: string,
  year: number,
  spotifyBPM?: number,
  getSongBPM?: number
): BPMValidation {
  const flags: string[] = [];
  const alternatives: number[] = [];
  let correctedBPM = bpm;
  let confidence: 'high' | 'medium' | 'low' = 'high';

  // Regra 1: Hip-Hop > 120 BPM → provável double-time
  if (genre.toLowerCase().includes('hip-hop') ||
      genre.toLowerCase().includes('rap')) {
    if (bpm > 120) {
      flags.push('POSSIBLE_DOUBLE_TIME');
      correctedBPM = bpm / 2;
      alternatives.push(bpm, correctedBPM);
      confidence = 'medium';
    }
  }

  // Regra 2: Drum & Bass < 140 BPM → provável half-time
  if (genre.toLowerCase().includes('drum') ||
      genre.toLowerCase().includes('bass') ||
      genre.toLowerCase().includes('dnb')) {
    if (bpm < 140) {
      flags.push('POSSIBLE_HALF_TIME');
      correctedBPM = bpm * 2;
      alternatives.push(bpm, correctedBPM);
      confidence = 'medium';
    }
  }

  // Regra 3: Cross-validation com múltiplas fontes
  if (spotifyBPM && getSongBPM) {
    const diff = Math.abs(spotifyBPM - getSongBPM);

    if (diff > 10 && diff < 20) {
      flags.push('MINOR_DISCREPANCY');
      confidence = 'medium';
      alternatives.push(spotifyBPM, getSongBPM);
    } else if (diff >= 20) {
      // Verificar se é relação de double/half
      if (Math.abs(spotifyBPM - getSongBPM * 2) < 5) {
        flags.push('DOUBLE_TIME_DETECTED');
        correctedBPM = getSongBPM; // Preferir GetSongBPM (curado)
        alternatives.push(spotifyBPM, getSongBPM);
        confidence = 'medium';
      } else if (Math.abs(spotifyBPM * 2 - getSongBPM) < 5) {
        flags.push('HALF_TIME_DETECTED');
        correctedBPM = getSongBPM;
        alternatives.push(spotifyBPM, getSongBPM);
        confidence = 'medium';
      } else {
        flags.push('MAJOR_DISCREPANCY');
        confidence = 'low';
        alternatives.push(spotifyBPM, getSongBPM);
      }
    }
  }

  // Regra 4: BPM fora de ranges esperados
  if (correctedBPM < 60 || correctedBPM > 200) {
    flags.push('UNUSUAL_BPM_RANGE');
    confidence = 'low';
  }

  // Regra 5: Validar com range de género
  const genreRange = getGenreBPMRange(genre);
  if (genreRange) {
    if (correctedBPM < genreRange.min - 10 ||
        correctedBPM > genreRange.max + 10) {
      flags.push('OUTSIDE_GENRE_RANGE');

      // Se double/half corrige para dentro do range, aplicar
      if (correctedBPM * 2 >= genreRange.min &&
          correctedBPM * 2 <= genreRange.max) {
        alternatives.push(correctedBPM, correctedBPM * 2);
        correctedBPM = correctedBPM * 2;
      } else if (correctedBPM / 2 >= genreRange.min &&
                 correctedBPM / 2 <= genreRange.max) {
        alternatives.push(correctedBPM, correctedBPM / 2);
        correctedBPM = correctedBPM / 2;
      }

      confidence = 'medium';
    }
  }

  return {
    correctedBPM: Math.round(correctedBPM),
    confidence,
    flags,
    alternatives: [...new Set(alternatives)].map(Math.round),
  };
}

function getGenreBPMRange(genre: string): { min: number; max: number } | null {
  const genreLower = genre.toLowerCase();

  if (genreLower.includes('house') || genreLower.includes('eurodance')) {
    return { min: 118, max: 130 };
  }
  if (genreLower.includes('trance')) {
    return { min: 130, max: 145 };
  }
  if (genreLower.includes('hip-hop') || genreLower.includes('rap')) {
    return { min: 80, max: 100 };
  }
  if (genreLower.includes('drum') || genreLower.includes('bass')) {
    return { min: 165, max: 175 };
  }
  if (genreLower.includes('techno')) {
    return { min: 125, max: 135 };
  }

  return null;
}
```

---

## 🏗️ Arquitetura da Solução

### Stack Tecnológica

```
┌─────────────────────────────────────────────────────┐
│                    FRONTEND                         │
│  React 18 + Vite + TypeScript + TailwindCSS        │
│  React Router v6 + Zustand + React Query           │
└─────────────────────────────────────────────────────┘
                         ↕
┌─────────────────────────────────────────────────────┐
│                  INSTANTDB                          │
│  Auth (email/password) + Realtime Collections      │
│  Collections: users, events, requests, notifications│
└─────────────────────────────────────────────────────┘
                         ↕
┌─────────────────────────────────────────────────────┐
│              EDGE FUNCTIONS                         │
│  Cloudflare Workers / Vercel Edge Functions        │
│                                                     │
│  /api/metadata?q=title+artist                      │
│  /api/metadata/refresh (requestId)                 │
└─────────────────────────────────────────────────────┘
         ↓              ↓              ↓
    ┌────────┐    ┌──────────┐   ┌──────────┐
    │Spotify │    │GetSongBPM│   │ iTunes   │
    │  API   │    │   API    │   │ Search   │
    └────────┘    └──────────┘   └──────────┘
```

### Fluxo de Dados Completo

```
1. UTILIZADOR SUBMETE PEDIDO
   ↓
   POST /events/{id}/requests
   { input_title: "Sandstorm", input_artist: "Darude" }
   ↓
   InstantDB.create('requests', { ..., status: 'pending' })

2. FRONTEND CHAMA EDGE FUNCTION
   ↓
   GET /api/metadata?q=Sandstorm+Darude
   ↓

3. EDGE FUNCTION PIPELINE
   ├─ iTunes Search → álbum, ano, artwork
   ├─ Spotify Search → track_id
   ├─ Spotify Audio Features → BPM, key, energy
   ├─ GetSongBPM → validação BPM
   ├─ validateBPM() → corrigir double/half-time
   └─ return enriched metadata

4. FRONTEND ATUALIZA REQUEST
   ↓
   InstantDB.update(requestId, {
     ...metadata,
     bpm: 136,
     bpm_confidence: 'high',
     metadata_status: 'found'
   })

5. DJ DASHBOARD (REALTIME)
   ↓
   InstantDB.subscribe('requests')
     .where('event_id', '==', eventId)
     .onSnapshot(docs => setRequests(sortByBPM(docs)))

6. DJ ACEITA/REJEITA
   ↓
   InstantDB.update(requestId, {
     status: 'accepted',
     decision_by: djUserId,
     decision_at: now()
   })
   ↓
   Trigger: create notification
   ↓
   Frontend do user recebe update realtime (toast)
```

---

## 📊 Schema de Dados Detalhado

### Collection: `users`

```typescript
interface User {
  id: string;                    // InstantDB auto-generated
  email: string;                 // unique
  role: 'user' | 'dj' | 'admin';
  display_name: string;
  created_at: string;            // ISO 8601
  updated_at: string;
}
```

### Collection: `events`

```typescript
interface Event {
  id: string;
  name: string;                  // "Remember 90 vs 2000"
  starts_at: string;             // ISO 8601
  ends_at: string;
  is_active: boolean;
  venue: string;                 // "Club XYZ"
  qr_slug: string;               // "remember-21-10-2025"
  created_at: string;
  updated_at: string;
}
```

### Collection: `requests` ⭐ (MAIS IMPORTANTE)

```typescript
interface Request {
  id: string;
  event_id: string;              // FK → events
  user_id: string;               // FK → users

  // ──────────────────────────────────────────────────
  // INPUT ORIGINAL DO UTILIZADOR
  // ──────────────────────────────────────────────────
  input_title: string;           // "sandstorm"
  input_artist: string;          // "darude"
  note?: string;                 // "🔥🔥🔥 please!"

  // ──────────────────────────────────────────────────
  // METADADOS RESOLVIDOS (ENRIQUECIDOS)
  // ──────────────────────────────────────────────────
  title: string;                 // "Sandstorm"
  artist: string;                // "Darude"
  album?: string;                // "Before the Storm"
  year?: number;                 // 2000
  genre?: string;                // "Trance"

  // ──────────────────────────────────────────────────
  // ⭐ BPM & DADOS TÉCNICOS (CRÍTICO PARA DJ)
  // ──────────────────────────────────────────────────
  bpm?: number;                  // 136
  bpm_source: 'spotify' | 'getsongbpm' | 'acousticbrainz' | 'estimated' | 'unknown';
  bpm_confidence: 'high' | 'medium' | 'low';
  bpm_flags: string[];           // ["CROSS_VALIDATED"] ou ["POSSIBLE_DOUBLE_TIME"]
  bpm_alternatives?: number[];   // [136, 68] se houver alternativas

  key?: string;                  // "G# minor" ou "8A" (Camelot)
  energy?: number;               // 0.0 - 1.0 (Spotify)
  danceability?: number;         // 0.0 - 1.0

  // ──────────────────────────────────────────────────
  // METADADOS VISUAIS & IDs EXTERNOS
  // ──────────────────────────────────────────────────
  cover_url?: string;            // Artwork 600x600
  external_ids: {
    spotify_id?: string;         // "7vD9gE3b7caNr1TcVoulGV"
    itunes_id?: string;          // "1234567"
    musicbrainz_id?: string;     // UUID
    getsongbpm_id?: string;
  };

  metadata_status: 'found' | 'partial' | 'estimated' | 'none';
  metadata_last_checked_at?: string;

  // ──────────────────────────────────────────────────
  // ESTADO DO PEDIDO (DJ WORKFLOW)
  // ──────────────────────────────────────────────────
  status: 'pending' | 'accepted' | 'rejected';
  decision_by?: string;          // user_id do DJ
  decision_at?: string;          // ISO 8601
  decision_note?: string;        // "Não tenho esta faixa" / "Boa escolha!"

  created_at: string;
  updated_at: string;
}
```

### Collection: `notifications`

```typescript
interface Notification {
  id: string;
  user_id: string;               // FK → users
  request_id: string;            // FK → requests
  type: 'accepted' | 'rejected';
  message: string;               // "🎉 O teu pedido foi aceite!..."
  read: boolean;
  created_at: string;
}
```

---

## 🔄 Pipeline de Metadados (Edge Function)

### Endpoint: `GET /api/metadata`

**Query Params**:
- `q`: string (required) - "title artist"
- `year`: number (optional) - hint para melhorar search
- `genre`: string (optional) - hint para validação BPM

**Response**:
```typescript
interface MetadataResponse {
  // Dados básicos
  title: string;
  artist: string;
  album?: string;
  year?: number;
  genre?: string;

  // BPM & dados técnicos
  bpm?: number;
  bpm_source: string;
  bpm_confidence: 'high' | 'medium' | 'low';
  bpm_flags: string[];
  bpm_alternatives?: number[];

  key?: string;
  energy?: number;
  danceability?: number;

  // Metadados visuais
  cover_url?: string;
  preview_url?: string;          // 30s preview (iTunes)

  // IDs externos
  external_ids: {
    spotify_id?: string;
    itunes_id?: string;
    musicbrainz_id?: string;
  };

  // Meta
  confidence: number;            // 0.0 - 1.0 (overall match quality)
  processing_time_ms: number;
}
```

### Implementação (Cloudflare Worker)

```typescript
import { Hono } from 'hono';
import { cors } from 'hono/cors';

const app = new Hono();

app.use('/*', cors());

// ──────────────────────────────────────────────────
// SPOTIFY CLIENT
// ──────────────────────────────────────────────────
class SpotifyClient {
  private token: string | null = null;
  private tokenExpiry: number = 0;

  async getToken(): Promise<string> {
    if (this.token && Date.now() < this.tokenExpiry) {
      return this.token;
    }

    const response = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${btoa(
          `${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`
        )}`,
      },
      body: 'grant_type=client_credentials',
    });

    const data = await response.json();
    this.token = data.access_token;
    this.tokenExpiry = Date.now() + (data.expires_in * 1000) - 60000; // -1min buffer

    return this.token;
  }

  async searchTrack(query: string): Promise<any> {
    const token = await this.getToken();
    const response = await fetch(
      `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=track&limit=1`,
      {
        headers: { 'Authorization': `Bearer ${token}` },
      }
    );
    return response.json();
  }

  async getAudioFeatures(trackId: string): Promise<any> {
    const token = await this.getToken();
    const response = await fetch(
      `https://api.spotify.com/v1/audio-features/${trackId}`,
      {
        headers: { 'Authorization': `Bearer ${token}` },
      }
    );
    return response.json();
  }
}

// ──────────────────────────────────────────────────
// ITUNES SEARCH
// ──────────────────────────────────────────────────
async function searchItunes(query: string): Promise<any> {
  const response = await fetch(
    `https://itunes.apple.com/search?media=music&limit=1&term=${encodeURIComponent(query)}`
  );
  const data = await response.json();
  return data.results?.[0] || null;
}

// ──────────────────────────────────────────────────
// GETSONGBPM (opcional, se tiver API key)
// ──────────────────────────────────────────────────
async function searchGetSongBPM(query: string, apiKey: string): Promise<any> {
  try {
    const response = await fetch(
      `https://api.getsongbpm.com/search/?api_key=${apiKey}&q=${encodeURIComponent(query)}`
    );
    const data = await response.json();
    return data.search?.[0] || null;
  } catch (error) {
    console.error('GetSongBPM error:', error);
    return null;
  }
}

// ──────────────────────────────────────────────────
// BPM VALIDATION (ver código completo acima)
// ──────────────────────────────────────────────────
function validateBPM(
  bpm: number,
  genre: string,
  year: number,
  spotifyBPM?: number,
  getSongBPM?: number
): BPMValidation {
  // ... (implementação completa acima)
}

// ──────────────────────────────────────────────────
// MAIN ENDPOINT
// ──────────────────────────────────────────────────
app.get('/metadata', async (c) => {
  const startTime = Date.now();
  const query = c.req.query('q');

  if (!query) {
    return c.json({ error: 'Query parameter "q" is required' }, 400);
  }

  const spotify = new SpotifyClient();

  try {
    // 1️⃣ iTunes Search (álbum, ano, artwork)
    const itunes = await searchItunes(query);

    // 2️⃣ Spotify Search
    const spotifySearch = await spotify.searchTrack(query);
    const track = spotifySearch.tracks?.items?.[0];

    if (!track) {
      return c.json({
        error: 'Track not found',
        confidence: 0.0,
        processing_time_ms: Date.now() - startTime,
      }, 404);
    }

    // 3️⃣ Spotify Audio Features (BPM!)
    const audioFeatures = await spotify.getAudioFeatures(track.id);

    // 4️⃣ GetSongBPM (validação)
    const gsbpm = await searchGetSongBPM(query, GETSONGBPM_API_KEY);

    // 5️⃣ Validar BPM
    const bpmValidation = validateBPM(
      audioFeatures.tempo,
      itunes?.primaryGenreName || track.album?.genres?.[0] || 'Unknown',
      itunes?.releaseDate ? new Date(itunes.releaseDate).getFullYear() : 2000,
      audioFeatures.tempo,
      gsbpm?.tempo
    );

    // 6️⃣ Construir resposta
    const response: MetadataResponse = {
      title: track.name,
      artist: track.artists.map(a => a.name).join(', '),
      album: track.album.name,
      year: itunes?.releaseDate
        ? new Date(itunes.releaseDate).getFullYear()
        : parseInt(track.album.release_date?.substring(0, 4)),
      genre: itunes?.primaryGenreName || 'Unknown',

      bpm: bpmValidation.correctedBPM,
      bpm_source: 'spotify',
      bpm_confidence: bpmValidation.confidence,
      bpm_flags: bpmValidation.flags,
      bpm_alternatives: bpmValidation.alternatives.length > 0
        ? bpmValidation.alternatives
        : undefined,

      key: `${['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][audioFeatures.key]} ${audioFeatures.mode === 1 ? 'major' : 'minor'}`,
      energy: audioFeatures.energy,
      danceability: audioFeatures.danceability,

      cover_url: itunes?.artworkUrl100?.replace('100x100', '600x600')
        || track.album.images[0]?.url,
      preview_url: itunes?.previewUrl || track.preview_url,

      external_ids: {
        spotify_id: track.id,
        itunes_id: itunes?.trackId?.toString(),
      },

      confidence: calculateConfidence(track, itunes),
      processing_time_ms: Date.now() - startTime,
    };

    return c.json(response);

  } catch (error) {
    console.error('Metadata enrichment error:', error);
    return c.json({
      error: 'Internal server error',
      processing_time_ms: Date.now() - startTime,
    }, 500);
  }
});

function calculateConfidence(spotifyTrack: any, itunesTrack: any): number {
  let score = 0.5; // baseline

  if (spotifyTrack && itunesTrack) {
    score += 0.3; // both sources found
  }

  if (spotifyTrack.popularity > 50) {
    score += 0.2; // popular track
  }

  return Math.min(score, 1.0);
}

export default app;
```

### Cache Strategy

**KV Storage** (Cloudflare Workers KV ou Vercel Edge Config):

```typescript
const cacheKey = `metadata:${query.toLowerCase().trim()}`;
const cached = await KV.get(cacheKey);

if (cached) {
  return JSON.parse(cached);
}

// ... fetch metadata ...

await KV.put(cacheKey, JSON.stringify(response), {
  expirationTtl: 86400, // 24 horas
});
```

### Rate Limiting

```typescript
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(30, '1 m'), // 30 req/min
});

const { success, limit, remaining } = await ratelimit.limit(
  c.req.header('CF-Connecting-IP') || 'anonymous'
);

if (!success) {
  return c.json({ error: 'Rate limit exceeded' }, 429);
}
```

---

## 🎨 Interface DJ Dashboard

### Wireframe Detalhado

```
┌──────────────────────────────────────────────────────────────────┐
│  🎧 Remember 90 vs 2000 - DJ Dashboard              👤 DJ Name   │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  [🔄 Refresh All]   Sort: [BPM ▼]   Filter: [⏳ Pending ▼]     │
│                     Search: [_________________] 🔍               │
│                                                                  │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │ ☐  🎵 SANDSTORM                              ⚡ 136 BPM    │ │
│  │     Darude                                    🎯 High       │ │
│  │     📀 Before the Storm (2000) • Trance                    │ │
│  │     🎹 G# minor • Energy: 0.92 • Dance: 0.85               │ │
│  │     👤 user@email.com • 🕐 21:34:12                        │ │
│  │                                                             │ │
│  │     [✅ Accept]  [❌ Reject]  [🔄 Refresh Meta]            │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │ ☐  🎵 JUICY                                  ⚠️  94 BPM    │ │
│  │     The Notorious B.I.G.                     🎯 Medium     │ │
│  │     📀 Ready to Die (1994) • Hip-Hop                       │ │
│  │     ⚠️  POSSIBLE_DOUBLE_TIME detected                      │ │
│  │     🔀 Alternatives: 94, 47 BPM [Show More ▼]             │ │
│  │     👤 dj@party.com • 🕐 21:35:45                          │ │
│  │                                                             │ │
│  │     [✅ Accept]  [❌ Reject]  [🔄 Refresh Meta]            │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                  │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │ ☐  🎵 AMEN BROTHER                           ⚡ 172 BPM    │ │
│  │     The Winstons                              🎯 High       │ │
│  │     📀 Color Him Father (1969) • Funk                      │ │
│  │     🎹 F major • Energy: 0.78                              │ │
│  │     💬 "Classic breakbeat please!"                         │ │
│  │     👤 breakbeat_fan@mail.com • 🕐 21:38:22                │ │
│  │                                                             │ │
│  │     [✅ Accept]  [❌ Reject]  [🔄 Refresh Meta]            │ │
│  └────────────────────────────────────────────────────────────┘ │
│                                                                  │
│  [📊 Show Stats]  Pending: 12 • Accepted: 45 • Rejected: 8     │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

### Features Detalhadas

#### 1. **BPM Badge com Código de Cores**

```typescript
function BPMBadge({ bpm, confidence, flags }: BPMBadgeProps) {
  const colorClass = {
    high: 'bg-green-100 text-green-800 border-green-300',
    medium: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    low: 'bg-red-100 text-red-800 border-red-300',
  }[confidence];

  const hasWarning = flags.some(f =>
    f.includes('DOUBLE_TIME') || f.includes('HALF_TIME')
  );

  return (
    <div className={`flex items-center gap-2 ${colorClass} px-3 py-1 rounded-lg border-2`}>
      {hasWarning && <span>⚠️</span>}
      <span className="font-bold text-lg">⚡ {bpm} BPM</span>
      <span className="text-xs">🎯 {confidence}</span>
    </div>
  );
}
```

#### 2. **Alternatives Dropdown**

```typescript
function AlternativesBPM({ alternatives, onSelect }: AlternativesBPMProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="text-sm text-blue-600 hover:underline"
      >
        🔀 Alternatives: {alternatives.join(', ')} BPM
        <span className="ml-1">{isOpen ? '▲' : '▼'}</span>
      </button>

      {isOpen && (
        <div className="absolute mt-2 bg-white shadow-lg rounded-lg p-3 z-10">
          <p className="text-xs text-gray-600 mb-2">
            Select the correct BPM:
          </p>
          {alternatives.map(bpm => (
            <button
              key={bpm}
              onClick={() => onSelect(bpm)}
              className="block w-full text-left px-3 py-2 hover:bg-gray-100 rounded"
            >
              {bpm} BPM
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
```

#### 3. **Sort & Filter**

```typescript
type SortBy = 'bpm' | 'title' | 'artist' | 'created_at';
type SortOrder = 'asc' | 'desc';

function sortRequests(
  requests: Request[],
  sortBy: SortBy,
  order: SortOrder
): Request[] {
  return [...requests].sort((a, b) => {
    let comparison = 0;

    switch (sortBy) {
      case 'bpm':
        comparison = (a.bpm || 0) - (b.bpm || 0);
        break;
      case 'title':
        comparison = a.title.localeCompare(b.title);
        break;
      case 'artist':
        comparison = a.artist.localeCompare(b.artist);
        break;
      case 'created_at':
        comparison = new Date(a.created_at).getTime() -
                     new Date(b.created_at).getTime();
        break;
    }

    return order === 'asc' ? comparison : -comparison;
  });
}

function filterRequests(
  requests: Request[],
  status?: 'pending' | 'accepted' | 'rejected',
  confidence?: 'high' | 'medium' | 'low'
): Request[] {
  return requests.filter(r => {
    if (status && r.status !== status) return false;
    if (confidence && r.bpm_confidence !== confidence) return false;
    return true;
  });
}
```

#### 4. **Realtime Updates (InstantDB)**

```typescript
import { useEffect, useState } from 'react';
import { db } from './instantdb';

function useDJRequests(eventId: string) {
  const [requests, setRequests] = useState<Request[]>([]);
  const [sortBy, setSortBy] = useState<SortBy>('created_at');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [filterStatus, setFilterStatus] = useState<string>('pending');

  useEffect(() => {
    const unsub = db
      .collection('requests')
      .where('event_id', '==', eventId)
      .onSnapshot((docs) => {
        let filtered = filterRequests(docs, filterStatus);
        let sorted = sortRequests(filtered, sortBy, sortOrder);
        setRequests(sorted);
      });

    return () => unsub();
  }, [eventId, sortBy, sortOrder, filterStatus]);

  return { requests, setSortBy, setSortOrder, setFilterStatus };
}
```

#### 5. **Accept/Reject Actions**

```typescript
async function acceptRequest(requestId: string, djUserId: string) {
  await db.collection('requests').doc(requestId).update({
    status: 'accepted',
    decision_by: djUserId,
    decision_at: new Date().toISOString(),
  });

  // Criar notificação
  const request = await db.collection('requests').doc(requestId).get();

  await db.collection('notifications').create({
    user_id: request.user_id,
    request_id: requestId,
    type: 'accepted',
    message: '🎉 O teu pedido foi aceite! O DJ vai tentar encaixar esta faixa no set. Obrigado pela paciência 🙏',
    read: false,
    created_at: new Date().toISOString(),
  });
}

async function rejectRequest(requestId: string, djUserId: string, note?: string) {
  await db.collection('requests').doc(requestId).update({
    status: 'rejected',
    decision_by: djUserId,
    decision_at: new Date().toISOString(),
    decision_note: note || 'DJ não tem esta faixa na biblioteca',
  });

  const request = await db.collection('requests').doc(requestId).get();

  await db.collection('notifications').create({
    user_id: request.user_id,
    request_id: requestId,
    type: 'rejected',
    message: '😅 Desta vez não vai dar. Tenta outra música — o DJ não tem esta na biblioteca.',
    read: false,
    created_at: new Date().toISOString(),
  });
}
```

---

## 🔐 Segurança & Performance

### Environment Variables (NUNCA no Frontend)

```bash
# .env (Edge Function)
SPOTIFY_CLIENT_ID=your_client_id_here
SPOTIFY_CLIENT_SECRET=your_client_secret_here
GETSONGBPM_API_KEY=your_api_key_here
UPSTASH_REDIS_URL=your_redis_url
UPSTASH_REDIS_TOKEN=your_redis_token

# .env (Frontend - APENAS IDs PÚBLICOS)
VITE_INSTANT_APP_ID=f5dac1a5-7321-4f82-ba43-3a53e7c51032
```

### InstantDB Access Rules

```javascript
// instantdb-rules.js
export const rules = {
  users: {
    read: (ctx, user) => ctx.user.id === user.id || ctx.user.role === 'admin',
    update: (ctx, user) => ctx.user.id === user.id,
  },

  events: {
    read: (ctx, event) => event.is_active || ctx.user.role === 'dj' || ctx.user.role === 'admin',
    create: (ctx) => ctx.user.role === 'dj' || ctx.user.role === 'admin',
    update: (ctx) => ctx.user.role === 'dj' || ctx.user.role === 'admin',
  },

  requests: {
    create: (ctx) => ctx.user !== null, // qualquer user autenticado
    read: (ctx, request) => {
      // DJ/Admin vê tudo
      if (ctx.user.role === 'dj' || ctx.user.role === 'admin') {
        return true;
      }
      // User vê apenas os seus
      return ctx.user.id === request.user_id;
    },
    update: (ctx) => ctx.user.role === 'dj' || ctx.user.role === 'admin',
  },

  notifications: {
    read: (ctx, notification) => ctx.user.id === notification.user_id,
    update: (ctx, notification) => ctx.user.id === notification.user_id, // marcar como lida
  },
};
```

### Rate Limiting Strategy

| Endpoint | Limit | Window | Note |
|----------|-------|--------|------|
| `POST /auth/signup` | 3 | 1 hora | Prevenir spam accounts |
| `POST /auth/login` | 10 | 15 min | Prevenir brute force |
| `POST /requests` | 5 | 5 min | Prevenir spam de pedidos |
| `GET /api/metadata` | 30 | 1 min | Limitar chamadas externas |
| `POST /api/metadata/refresh` | 10 | 1 min | Prevenir abuse |

### Caching Strategy

```typescript
// Cache layers
const CACHE_CONFIG = {
  // Edge KV (Cloudflare Workers KV)
  metadata: {
    ttl: 86400, // 24 horas
    key: (query: string) => `meta:${query.toLowerCase().trim()}`,
  },

  // React Query (Frontend)
  requests: {
    staleTime: 5000, // 5 segundos
    cacheTime: 300000, // 5 minutos
  },

  // Spotify Token (in-memory)
  spotifyToken: {
    ttl: 3600, // 1 hora (com buffer)
  },
};
```

### Error Handling

```typescript
// Edge Function
try {
  // ... metadata pipeline ...
} catch (error) {
  if (error.status === 429) {
    return c.json({
      error: 'Rate limit exceeded on external API',
      retry_after: 60,
    }, 429);
  }

  if (error.status === 404) {
    return c.json({
      error: 'Track not found',
      suggestion: 'Try different spelling or artist name',
    }, 404);
  }

  // Log error para monitoring
  console.error('Metadata error:', {
    query: c.req.query('q'),
    error: error.message,
    stack: error.stack,
  });

  return c.json({
    error: 'Internal server error',
    request_id: crypto.randomUUID(),
  }, 500);
}
```

---

## 🚀 Deployment Checklist

### 1. Frontend (Vercel/Netlify)

```bash
# Build
npm run build

# Deploy
vercel --prod
# ou
netlify deploy --prod
```

**Environment Variables**:
- `VITE_INSTANT_APP_ID`

### 2. Edge Function (Cloudflare Workers)

```bash
# wrangler.toml
name = "remember-api"
main = "src/index.ts"
compatibility_date = "2024-01-01"

[vars]
ENVIRONMENT = "production"

[[kv_namespaces]]
binding = "METADATA_CACHE"
id = "your_kv_namespace_id"

# Deploy
wrangler deploy
```

**Secrets** (via `wrangler secret`):
```bash
wrangler secret put SPOTIFY_CLIENT_ID
wrangler secret put SPOTIFY_CLIENT_SECRET
wrangler secret put GETSONGBPM_API_KEY
wrangler secret put UPSTASH_REDIS_URL
wrangler secret put UPSTASH_REDIS_TOKEN
```

### 3. InstantDB Schema

```typescript
// Via InstantDB Dashboard ou CLI
import { init } from '@instantdb/core';

const db = init({
  appId: 'f5dac1a5-7321-4f82-ba43-3a53e7c51032',
  schema: {
    users: {
      fields: {
        email: { type: 'string', unique: true },
        role: { type: 'string' },
        display_name: { type: 'string' },
      },
    },
    events: { /* ... */ },
    requests: { /* ... */ },
    notifications: { /* ... */ },
  },
});
```

### 4. Seed Data

```typescript
// seed.ts
const event = await db.collection('events').create({
  name: 'Remember 90 vs 2000',
  starts_at: '2025-10-21T22:00:00Z',
  ends_at: '2025-10-22T06:00:00Z',
  is_active: true,
  venue: 'Club Remember',
  qr_slug: 'remember-21-10-2025',
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
});

const djUser = await db.auth.signUpWithEmail({
  email: 'dj@remember.app',
  password: 'secure_password_here',
});

await db.collection('users').doc(djUser.id).update({
  role: 'dj',
  display_name: 'DJ Remember',
});
```

### 5. QR Code Generation

```typescript
// Via qrcode.react ou qr-code-styling
import QRCode from 'qrcode';

const qrUrl = 'https://remember.app/?event=remember-21-10-2025';
const qrCode = await QRCode.toDataURL(qrUrl, {
  width: 1000,
  margin: 2,
  color: {
    dark: '#000000',
    light: '#FFFFFF',
  },
});

// Imprimir em flyers/posters
```

---

## 📈 Monitoring & Analytics

### Key Metrics to Track

1. **BPM Accuracy**
   - % de requests com `bpm_confidence: 'high'`
   - Média de `bpm_flags` por request
   - Taxa de uso de `bpm_alternatives`

2. **API Performance**
   - `/api/metadata` response time (p50, p95, p99)
   - Cache hit rate
   - External API failures (Spotify, GetSongBPM)

3. **User Engagement**
   - Requests por evento
   - Accept/Reject ratio
   - Tempo médio de decisão do DJ
   - Taxa de refresh de metadados

4. **System Health**
   - Edge function errors
   - InstantDB connection issues
   - Rate limit violations

---

## 🎯 Success Criteria

### MVP é bem-sucedido se:

✅ **BPM Accuracy >= 85%** com `confidence: 'high'`
✅ **<3s** response time para `/api/metadata`
✅ **Zero** exposição de API keys no frontend
✅ **Realtime updates** < 500ms latency (InstantDB)
✅ **Mobile-first UI** funciona em 4G
✅ **DJ pode ordenar por BPM** e ver flags claramente
✅ **Users recebem notificações** em tempo real

---

## 📚 Referências & Recursos

### Documentação Oficial

- [Spotify Web API - Audio Features](https://developer.spotify.com/documentation/web-api/reference/get-audio-features)
- [Spotify - Client Credentials Flow](https://developer.spotify.com/documentation/web-api/tutorials/client-credentials-flow)
- [GetSongBPM API](https://getsongbpm.com/api)
- [AcousticBrainz API](https://acousticbrainz.readthedocs.io/api.html)
- [iTunes Search API](https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/)
- [InstantDB Documentation](https://instantdb.com/docs)

### Pesquisas & Discussões

- [GitHub: Spotify Web API #1565 - BPM accuracy issues](https://github.com/spotify/web-api/issues/1565)
- [Stack Overflow: API provide track BPM tempo?](https://stackoverflow.com/questions/42667973/api-provide-track-bpm-tempo)
- [DJ.Studio: How to Fix BPM Problems](https://dj.studio/academy/fix-bpm-problems)
- [Digital DJ Tips: Mixing Using Half & Double Time BPMs](https://www.digitaldjtips.com/how-to-mix-using-half-time-and-double-time-bpms/)

### Tools & Libraries

- [Hono](https://hono.dev/) - Web framework para Edge
- [Upstash](https://upstash.com/) - Redis para rate limiting
- [React Query](https://tanstack.com/query) - Data fetching & caching
- [Zustand](https://zustand-demo.pmnd.rs/) - State management

---

**Documento criado em**: 2025-10-21
**Versão**: 1.0
**Autor**: DJ Dago + Claude Code
**Projeto**: RememberRequestApp MVP
