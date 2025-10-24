// Importações da biblioteca InstantDB
import { init, i } from '@instantdb/react';
// Importar configuração da aplicação
import { config } from '../config';

// Obter ID da aplicação InstantDB
const APP_ID = config.instantAppId;

// Definir esquema da base de dados usando o construtor de esquemas do InstantDB
const schema = i.schema({
  entities: {
    // Entidade para guardar informações dos utilizadores
    users: i.entity({
      email: i.string(),                    // Email do utilizador
      role: i.string(),                     // Role principal (guest, dj, admin)
      roles: i.any().optional(),            // Array de roles (suporte a múltiplos)
      display_name: i.string().optional(),  // Nome de exibição
      avatar_emoji: i.string().optional(),  // Emoji do avatar
      created_at: i.string(),               // Data de criação
      updated_at: i.string(),               // Data de última atualização
    }),
    
    // Entidade para guardar informações dos eventos
    events: i.entity({
      dj_id: i.string(),                    // ID do DJ que criou o evento
      name: i.string(),                     // Nome do evento
      starts_at: i.string(),                // Data e hora de início
      ends_at: i.string(),                  // Data e hora de fim
      is_active: i.boolean(),               // Se o evento está ativo
      is_private: i.boolean(),              // Se o evento é privado
      is_visible: i.boolean().optional(),   // Se o evento é visível publicamente (opcional)
      venue: i.string(),                    // Local do evento
      access_code: i.string(),              // Código de acesso para convidados
      qr_slug: i.string(),                  // Slug para QR code
      brand_code: i.string().optional(),    // Código da marca (opcional)
      is_recurring: i.boolean().optional(), // Se é evento recorrente
      created_at: i.string(),               // Data de criação
      updated_at: i.string(),               // Data de última atualização
    }),
    // Entidade para guardar pedidos de música
    requests: i.entity({
      event_id: i.string(),                  // ID do evento
      user_id: i.string(),                   // ID do utilizador que fez o pedido
      input_title: i.string(),               // Título original inserido pelo utilizador
      input_artist: i.string(),              // Artista original inserido pelo utilizador
      note: i.string().optional(),           // Nota opcional do utilizador
      title: i.string(),                     // Título final (pode ser corrigido)
      artist: i.string(),                    // Artista final (pode ser corrigido)
      album: i.string().optional(),          // Álbum da música
      year: i.number().optional(),           // Ano de lançamento
      genre: i.string().optional(),          // Género musical
      bpm: i.number().optional(),            // Batidas por minuto
      bpm_source: i.string(),                // Fonte do BPM (spotify, openai, etc.)
      bpm_confidence: i.string(),            // Confiança do BPM (high, medium, low)
      bpm_flags: i.any(),                    // Flags do BPM
      vote_count: i.number(),                // Número de votos
      status: i.string(),                    // Status do pedido (pending, accepted, rejected)
      
      // Campos do sistema de confirmação melhorado
      metadata_status: i.string().optional(), // Status dos metadados
      confirmation_status: i.string().optional(), // 'pending', 'confirmed', 'rejected', 'user_asked'
      confidence_score: i.number().optional(), // Score de confiança
      suggested_matches: i.any().optional(),   // Sugestões de matches
      dj_decision: i.string().optional(),      // Decisão do DJ
      user_response: i.string().optional(),    // Resposta do utilizador
      confirmation_notes: i.string().optional(), // Notas de confirmação
      created_at: i.string(),                  // Data de criação
      updated_at: i.string(),                  // Data de última atualização
    }),
    // Entidade para guardar notificações dos utilizadores
    notifications: i.entity({
      user_id: i.string(),                   // ID do utilizador
      type: i.string(),                      // Tipo de notificação
      title: i.string(),                     // Título da notificação
      message: i.string(),                   // Mensagem da notificação
      data: i.any().optional(),              // Dados adicionais
      read: i.boolean(),                     // Se foi lida
      created_at: i.string(),                // Data de criação
    }),
    
    // Entidade para guardar votos dos utilizadores
    votes: i.entity({
      request_id: i.string(),                // ID do pedido
      user_id: i.string(),                   // ID do utilizador que votou
      vote_count: i.number(),                // Número de votos
      created_at: i.string(),                // Data de criação
      updated_at: i.string(),                // Data de última atualização
    }),
    
    // Entidade para guardar preferências dos DJs
    dj_preferences: i.entity({
      dj_id: i.string(),                     // ID do DJ
      auto_accept_threshold: i.number().optional(), // Auto-aceitar matches acima desta confiança
      ask_user_threshold: i.number().optional(),    // Perguntar ao utilizador para matches abaixo desta confiança
      show_preview: i.boolean().optional(),         // Mostrar preview
      show_bpm_info: i.boolean().optional(),        // Mostrar informações de BPM
      batch_mode: i.boolean().optional(),           // Modo batch
      keyboard_shortcuts: i.boolean().optional(),   // Atalhos de teclado
      created_at: i.string(),                       // Data de criação
      updated_at: i.string(),                       // Data de última atualização
    }),
    
    // Entidade para guardar confirmações de músicas
    song_confirmations: i.entity({
      request_id: i.string(),                // ID do pedido
      dj_id: i.string(),                     // ID do DJ
      user_id: i.string(),                   // ID do utilizador
      original_input: i.string(),            // Input original "título - artista"
      suggested_match: i.string(),           // Match sugerido "título - artista"
      confidence_score: i.number(),          // Score de confiança
      source: i.string(),                    // Fonte ('database', 'spotify', 'openai')
      dj_decision: i.string(),               // Decisão do DJ ('accepted', 'rejected', 'user_asked')
      user_response: i.string().optional(),  // Resposta do utilizador ('confirmed', 'rejected', 'corrected')
      final_result: i.string().optional(),   // Resultado final
      processing_time_ms: i.number().optional(), // Tempo de processamento em ms
      created_at: i.string(),                // Data de criação
    }),
    
    // Entidade para cache de BPM
    bpm_cache: i.entity({
      title: i.string(),                     // Título da música
      artist: i.string(),                    // Artista
      bpm: i.number(),                       // BPM
      source: i.string(),                    // Fonte ('dj_manual', 'spotify', 'openai', 'estimated')
      created_at: i.string(),                // Data de criação
    }),
  },
});

// Inicializar InstantDB com o esquema definido
export const db = init({ appId: APP_ID, schema });

// Exportar tipos e hooks úteis da base de dados
export const { useQuery, useAuth, transact } = db;
