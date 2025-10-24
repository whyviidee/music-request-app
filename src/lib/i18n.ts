/**
 * Internationalization (i18n) System
 * Supports: English, Portuguese, Spanish
 */

export type Language = 'en' | 'pt' | 'es'

export const LANGUAGES = {
  en: { name: 'English', flag: '🇬🇧' },
  pt: { name: 'Português', flag: '🇵🇹' },
  es: { name: 'Español', flag: '🇪🇸' },
}

export const translations = {
  // ========================================
  // COMMON / SHARED
  // ========================================
  common: {
    save: {
      en: 'Save',
      pt: 'Guardar',
      es: 'Guardar',
    },
    cancel: {
      en: 'Cancel',
      pt: 'Cancelar',
      es: 'Cancelar',
    },
    close: {
      en: 'Close',
      pt: 'Fechar',
      es: 'Cerrar',
    },
    logout: {
      en: 'Logout',
      pt: 'Sair',
      es: 'Cerrar sesión',
    },
    settings: {
      en: 'Settings',
      pt: 'Definições',
      es: 'Configuración',
    },
    back: {
      en: 'Back',
      pt: 'Voltar',
      es: 'Volver',
    },
    loading: {
      en: 'Loading...',
      pt: 'A carregar...',
      es: 'Cargando...',
    },
    error: {
      en: 'Error',
      pt: 'Erro',
      es: 'Error',
    },
    success: {
      en: 'Success',
      pt: 'Sucesso',
      es: 'Éxito',
    },
  },

  // ========================================
  // AUTH PAGE
  // ========================================
  auth: {
    title: {
      en: 'Music Request App',
      pt: 'App de Pedidos Musicais',
      es: 'App de Solicitudes Musicales',
    },
    subtitle: {
      en: 'Request your favorite tracks',
      pt: 'Pede as tuas músicas favoritas',
      es: 'Solicita tus canciones favoritas',
    },
    welcome: {
      en: 'Welcome',
      pt: 'Bem-vindo',
      es: 'Bienvenido',
    },
    welcomeMessage: {
      en: 'Enter your email to get started',
      pt: 'Insere o teu email para começar',
      es: 'Ingresa tu email para comenzar',
    },
    signInDescription: {
      en: 'Sign in to request songs',
      pt: 'Entra para pedir músicas',
      es: 'Inicia sesión para pedir canciones',
    },
    verifyDescription: {
      en: 'Verify your email to continue',
      pt: 'Verifica o teu email para continuar',
      es: 'Verifica tu email para continuar',
    },
    codeSentMessage: {
      en: 'We sent a 6-digit code to your email',
      pt: 'Enviámos um código de 6 dígitos para o teu email',
      es: 'Enviamos un código de 6 dígitos a tu email',
    },
    email: {
      en: 'Email',
      pt: 'Email',
      es: 'Correo electrónico',
    },
    emailPlaceholder: {
      en: 'you@example.com',
      pt: 'teu@exemplo.com',
      es: 'tu@ejemplo.com',
    },
    sendMagicCode: {
      en: 'Send Code',
      pt: 'Enviar Código',
      es: 'Enviar Código',
    },
    sending: {
      en: 'Sending...',
      pt: 'A enviar...',
      es: 'Enviando...',
    },
    sendingCode: {
      en: 'Sending Code...',
      pt: 'A enviar código...',
      es: 'Enviando código...',
    },
    verificationCode: {
      en: 'Verification Code',
      pt: 'Código de Verificação',
      es: 'Código de Verificación',
    },
    enterCode: {
      en: 'Enter 6-digit code',
      pt: 'Insere o código de 6 dígitos',
      es: 'Ingresa el código de 6 dígitos',
    },
    verifyCode: {
      en: 'Verify Code',
      pt: 'Verificar Código',
      es: 'Verificar Código',
    },
    verifyButton: {
      en: 'Verify & Sign In',
      pt: 'Verificar & Entrar',
      es: 'Verificar e Iniciar sesión',
    },
    verifying: {
      en: 'Verifying...',
      pt: 'A verificar...',
      es: 'Verificando...',
    },
    codeSent: {
      en: 'Code sent!',
      pt: 'Código enviado!',
      es: '¡Código enviado!',
    },
    checkInbox: {
      en: 'Check your inbox at',
      pt: 'Verifica a tua caixa de entrada em',
      es: 'Revisa tu bandeja de entrada en',
    },
    didntReceive: {
      en: "Didn't receive it?",
      pt: 'Não recebeste?',
      es: '¿No lo recibiste?',
    },
    tryAgain: {
      en: 'Try again',
      pt: 'Tentar novamente',
      es: 'Intentar de nuevo',
    },
    noPassword: {
      en: 'No password needed - we\'ll email you a code!',
      pt: 'Sem password necessária - enviamos-te um código por email!',
      es: '¡No necesitas contraseña - te enviaremos un código por email!',
    },
  },

  // ========================================
  // ONBOARDING PAGE
  // ========================================
  onboarding: {
    welcome: {
      en: 'Welcome! 🎉',
      pt: 'Bem-vindo! 🎉',
      es: '¡Bienvenido! 🎉',
    },
    subtitle: {
      en: "Let's personalize your profile",
      pt: 'Vamos personalizar o teu perfil',
      es: 'Personalicemos tu perfil',
    },
    whatsYourName: {
      en: "What's your name? *",
      pt: 'Qual é o teu nome? *',
      es: '¿Cuál es tu nombre? *',
    },
    enterName: {
      en: 'Enter your name',
      pt: 'Insere o teu nome',
      es: 'Ingresa tu nombre',
    },
    chooseAvatar: {
      en: 'Choose your avatar',
      pt: 'Escolhe o teu avatar',
      es: 'Elige tu avatar',
    },
    clickToChange: {
      en: 'Click to change',
      pt: 'Clica para mudar',
      es: 'Haz clic para cambiar',
    },
    pickYourVibe: {
      en: 'Pick your vibe',
      pt: 'Escolhe o teu estilo',
      es: 'Elige tu vibra',
    },
    letsGo: {
      en: "Let's Go!",
      pt: 'Vamos!',
      es: '¡Vamos!',
    },
    saving: {
      en: 'Saving...',
      pt: 'A guardar...',
      es: 'Guardando...',
    },
    nameError: {
      en: 'Please enter a name with at least 2 characters.',
      pt: 'Por favor insere um nome com pelo menos 2 caracteres.',
      es: 'Por favor ingresa un nombre con al menos 2 caracteres.',
    },
    saveError: {
      en: 'Failed to save your profile. Please try again.',
      pt: 'Falha ao guardar o teu perfil. Tenta novamente.',
      es: 'Error al guardar tu perfil. Inténtalo de nuevo.',
    },
  },

  // ========================================
  // SETTINGS PAGE
  // ========================================
  settings: {
    back: {
      en: 'Back',
      pt: 'Voltar',
      es: 'Atrás',
    },
    title: {
      en: 'Settings',
      pt: 'Definições',
      es: 'Configuración',
    },
    profileSettings: {
      en: 'Profile Settings',
      pt: 'Definições de Perfil',
      es: 'Configuración de Perfil',
    },
    displayName: {
      en: 'Display Name *',
      pt: 'Nome de Exibição *',
      es: 'Nombre de Visualización *',
    },
    avatarEmoji: {
      en: 'Avatar Emoji',
      pt: 'Emoji Avatar',
      es: 'Emoji Avatar',
    },
    saveChanges: {
      en: 'Save Changes',
      pt: 'Guardar Alterações',
      es: 'Guardar Cambios',
    },
    profileUpdated: {
      en: '✅ Profile updated successfully!',
      pt: '✅ Perfil atualizado com sucesso!',
      es: '✅ ¡Perfil actualizado con éxito!',
    },
    accountInformation: {
      en: 'Account Information',
      pt: 'Informação da Conta',
      es: 'Información de la Cuenta',
    },
    language: {
      en: 'Language',
      pt: 'Idioma',
      es: 'Idioma',
    },
    dangerZone: {
      en: 'Danger Zone',
      pt: 'Zona de Perigo',
      es: 'Zona de Peligro',
    },
    deleteProfile: {
      en: 'Delete My Profile',
      pt: 'Apagar Meu Perfil',
      es: 'Eliminar Mi Perfil',
    },
    deleteProfileWarning: {
      en: 'Permanently delete your account and all associated data. This action cannot be undone.',
      pt: 'Apagar permanentemente a tua conta e todos os dados associados. Esta ação não pode ser desfeita.',
      es: 'Eliminar permanentemente tu cuenta y todos los datos asociados. Esta acción no se puede deshacer.',
    },
    deleteProfileTitle: {
      en: 'Delete Profile',
      pt: 'Apagar Perfil',
      es: 'Eliminar Perfil',
    },
    deleteProfileConfirm: {
      en: 'Are you absolutely sure you want to delete your profile? This action is permanent and cannot be reversed.',
      pt: 'Tens a certeza absoluta de que queres apagar o teu perfil? Esta ação é permanente e não pode ser revertida.',
      es: '¿Estás absolutamente seguro de que quieres eliminar tu perfil? Esta acción es permanente y no se puede revertir.',
    },
    yesDeleteProfile: {
      en: 'Yes, Delete My Profile',
      pt: 'Sim, Apagar Meu Perfil',
      es: 'Sí, Eliminar Mi Perfil',
    },
    cancel: {
      en: 'Cancel',
      pt: 'Cancelar',
      es: 'Cancelar',
    },
    deleting: {
      en: 'Deleting...',
      pt: 'A apagar...',
      es: 'Eliminando...',
    },
  },

  // ========================================
  // HOME PAGE
  // ========================================
  home: {
    title: {
      en: 'Music Request App',
      pt: 'App de Pedidos de Música',
      es: 'App de Solicitudes de Música',
    },
    subtitle: {
      en: 'Choose your event',
      pt: 'Escolhe o teu evento',
      es: 'Elige tu evento',
    },
    searchPlaceholder: {
      en: 'Search events by name, venue, or code...',
      pt: 'Procurar eventos por nome, local ou código...',
      es: 'Buscar eventos por nombre, lugar o código...',
    },
    noEventsFound: {
      en: 'No events found',
      pt: 'Nenhum evento encontrado',
      es: 'No se encontraron eventos',
    },
    noEventsAvailable: {
      en: 'No events available',
      pt: 'Nenhum evento disponível',
      es: 'No hay eventos disponibles',
    },
    tryDifferentSearch: {
      en: 'Try a different search term',
      pt: 'Tenta um termo de pesquisa diferente',
      es: 'Prueba un término de búsqueda diferente',
    },
    checkBackLater: {
      en: 'Check back later or ask the DJ for an event code',
      pt: 'Volta mais tarde ou pergunta ao DJ pelo código do evento',
      es: 'Vuelve más tarde o pregunta al DJ por el código del evento',
    },
    clearSearch: {
      en: 'Clear Search',
      pt: 'Limpar Pesquisa',
      es: 'Limpiar Búsqueda',
    },
    joinNow: {
      en: 'Join Now 🎵',
      pt: 'Entrar Agora 🎵',
      es: 'Unirse Ahora 🎵',
    },
    joinEvent: {
      en: 'Join Event',
      pt: 'Entrar no Evento',
      es: 'Unirse al Evento',
    },
    eventEnded: {
      en: 'Event Ended',
      pt: 'Evento Terminado',
      es: 'Evento Terminado',
    },
    scanQRCode: {
      en: 'Scan QR Code',
      pt: 'Escanear Código QR',
      es: 'Escanear Código QR',
    },
    enterEventCode: {
      en: 'Enter Event Code',
      pt: 'Inserir Código do Evento',
      es: 'Ingresar Código del Evento',
    },
    settings: {
      en: 'Settings',
      pt: 'Definições',
      es: 'Configuración',
    },
    logout: {
      en: 'Logout',
      pt: 'Sair',
      es: 'Cerrar sesión',
    },
    cantFindEvent: {
      en: 'Can\'t find your event?',
      pt: 'Não consegues encontrar o teu evento?',
      es: '¿No puedes encontrar tu evento?',
    },
    privateEventsNote: {
      en: 'Some events are private and require an invitation code',
      pt: 'Alguns eventos são privados e requerem um código de convite',
      es: 'Algunos eventos son privados y requieren un código de invitación',
    },
  },

  // REQUESTS PAGE
  // ========================================
  requests: {
    requestSong: {
      en: 'Request a Song',
      pt: 'Pedir uma Música',
      es: 'Solicitar una Canción',
    },
    requestYourFavorite: {
      en: 'Request your favorite tracks',
      pt: 'Pede as tuas músicas favoritas',
      es: 'Solicita tus canciones favoritas',
    },
    songTitle: {
      en: 'Song Title *',
      pt: 'Título da Música *',
      es: 'Título de la Canción *',
    },
    enterSongTitle: {
      en: 'Enter song title',
      pt: 'Insere o título da música',
      es: 'Ingresa el título de la canción',
    },
    artist: {
      en: 'Artist *',
      pt: 'Artista *',
      es: 'Artista *',
    },
    enterArtist: {
      en: 'Enter artist name',
      pt: 'Insere o nome do artista',
      es: 'Ingresa el nombre del artista',
    },
    noteOptional: {
      en: 'Note (optional)',
      pt: 'Nota (opcional)',
      es: 'Nota (opcional)',
    },
    addMessageForDJ: {
      en: 'Add a message for the DJ...',
      pt: 'Adiciona uma mensagem para o DJ...',
      es: 'Añade un mensaje para el DJ...',
    },
    characters: {
      en: 'characters',
      pt: 'caracteres',
      es: 'caracteres',
    },
    submitRequest: {
      en: 'Submit Request',
      pt: 'Enviar Pedido',
      es: 'Enviar Solicitud',
    },
    sending: {
      en: 'Sending...',
      pt: 'A enviar...',
      es: 'Enviando...',
    },
    pendingRequests: {
      en: 'pending requests',
      pt: 'pedidos pendentes',
      es: 'solicitudes pendientes',
    },
    maxPendingWarning: {
      en: '⚠️ You have 3 pending requests. Wait for the DJ to respond before submitting more.',
      pt: '⚠️ Tens 3 pedidos pendentes. Aguarda a resposta do DJ antes de enviar mais.',
      es: '⚠️ Tienes 3 solicitudes pendientes. Espera la respuesta del DJ antes de enviar más.',
    },
    myRequests: {
      en: 'My Requests',
      pt: 'Os Meus Pedidos',
      es: 'Mis Solicitudes',
    },
    community: {
      en: 'Community',
      pt: 'Comunidade',
      es: 'Comunidad',
    },
    noRequestsYet: {
      en: 'No requests yet',
      pt: 'Ainda sem pedidos',
      es: 'Aún no hay solicitudes',
    },
    submitFirstRequest: {
      en: 'Submit your first song request above!',
      pt: 'Envia o teu primeiro pedido acima!',
      es: '¡Envía tu primera solicitud arriba!',
    },
    pending: {
      en: 'Pending',
      pt: 'Pendente',
      es: 'Pendiente',
    },
    accepted: {
      en: 'Accepted',
      pt: 'Aceite',
      es: 'Aceptado',
    },
    rejected: {
      en: 'Rejected',
      pt: 'Rejeitado',
      es: 'Rechazado',
    },
    waitingForDJ: {
      en: '⏳ Waiting for DJ response...',
      pt: '⏳ A aguardar resposta do DJ...',
      es: '⏳ Esperando respuesta del DJ...',
    },
    djWillPlay: {
      en: '🎉 DJ will try to play it!',
      pt: '🎉 O DJ vai tentar tocar!',
      es: '¡🎉 El DJ intentará reproducirla!',
    },
    tryAnother: {
      en: '😅 Try another track',
      pt: '😅 Tenta outra música',
      es: '😅 Prueba con otra canción',
    },
    yourRequest: {
      en: 'Your request',
      pt: 'O teu pedido',
      es: 'Tu solicitud',
    },
    requestedBy: {
      en: 'Requested by',
      pt: 'Pedido por',
      es: 'Solicitado por',
    },
    goodVibes: {
      en: '🎵 Good vibes only! 🎉',
      pt: '🎵 Só boas vibes! 🎉',
      es: '🎵 ¡Solo buenas vibras! 🎉',
    },
  },

  // ========================================
  // DJ DASHBOARD
  // ========================================
  dj: {
    djDashboard: {
      en: 'DJ Dashboard',
      pt: 'Painel do DJ',
      es: 'Panel del DJ',
    },
    selectEvent: {
      en: 'Select an event to manage',
      pt: 'Seleciona um evento para gerir',
      es: 'Selecciona un evento para gestionar',
    },
    createEvent: {
      en: 'Create Event',
      pt: 'Criar Evento',
      es: 'Crear Evento',
    },
    yourEvents: {
      en: 'Your Events',
      pt: 'Os Teus Eventos',
      es: 'Tus Eventos',
    },
    manageYourParties: {
      en: 'Manage your parties',
      pt: 'Gere as tuas festas',
      es: 'Gestiona tus fiestas',
    },
    liveEvents: {
      en: 'Live Events',
      pt: 'Eventos Ao Vivo',
      es: 'Eventos en Vivo',
    },
    upcomingEvents: {
      en: 'Upcoming Events',
      pt: 'Eventos Futuros',
      es: 'Próximos Eventos',
    },
    pastEvents: {
      en: 'Past Events',
      pt: 'Eventos Passados',
      es: 'Eventos Pasados',
    },
    noEventsYet: {
      en: 'No Events Yet!',
      pt: 'Ainda Sem Eventos!',
      es: '¡Aún No Hay Eventos!',
    },
    createFirstEvent: {
      en: 'Create your first event to get started.',
      pt: 'Cria o teu primeiro evento para começar.',
      es: 'Crea tu primer evento para empezar.',
    },
    manageRequests: {
      en: 'Manage Requests',
      pt: 'Gerir Pedidos',
      es: 'Gestionar Solicitudes',
    },
    analytics: {
      en: 'Analytics',
      pt: 'Análises',
      es: 'Análisis',
    },
    archive: {
      en: 'Archive',
      pt: 'Arquivar',
      es: 'Archivar',
    },
    admin: {
      en: 'Admin',
      pt: 'Admin',
      es: 'Admin',
    },
  },

  // ========================================
  // ADMIN DASHBOARD
  // ========================================
  admin: {
    adminDashboard: {
      en: 'Admin Dashboard',
      pt: 'Painel de Admin',
      es: 'Panel de Admin',
    },
    manageUsers: {
      en: 'Manage all users & DJs',
      pt: 'Gerir todos os utilizadores e DJs',
      es: 'Gestionar todos los usuarios y DJs',
    },
    totalUsers: {
      en: 'Total Users',
      pt: 'Total de Utilizadores',
      es: 'Total de Usuarios',
    },
    guests: {
      en: 'Guests',
      pt: 'Convidados',
      es: 'Invitados',
    },
    djs: {
      en: 'DJs',
      pt: 'DJs',
      es: 'DJs',
    },
    admins: {
      en: 'Admins',
      pt: 'Admins',
      es: 'Admins',
    },
    allUsers: {
      en: 'All Users',
      pt: 'Todos os Utilizadores',
      es: 'Todos los Usuarios',
    },
    manageAllUsersRoles: {
      en: 'Manage all users and their roles',
      pt: 'Gerir todos os utilizadores e os seus roles',
      es: 'Gestionar todos los usuarios y sus roles',
    },
    searchUsers: {
      en: 'Search users by name or email...',
      pt: 'Procurar utilizadores por nome ou email...',
      es: 'Buscar usuarios por nombre o correo...',
    },
    noUsersFound: {
      en: 'No users found',
      pt: 'Nenhum utilizador encontrado',
      es: 'No se encontraron usuarios',
    },
    addRoles: {
      en: 'Add Roles',
      pt: 'Adicionar Roles',
      es: 'Añadir Roles',
    },
    removeRoles: {
      en: 'Remove Roles',
      pt: 'Remover Roles',
      es: 'Eliminar Roles',
    },
    deleteUser: {
      en: 'Delete User',
      pt: 'Eliminar Utilizador',
      es: 'Eliminar Usuario',
    },
  },

  // ========================================
  // CREATE EVENT
  // ========================================
  createEvent: {
    title: {
      en: 'Create New Event',
      pt: 'Criar Novo Evento',
      es: 'Crear Nuevo Evento',
    },
    subtitle: {
      en: 'Set up your party and generate an access code',
      pt: 'Configura a tua festa e gera um código de acesso',
      es: 'Configura tu fiesta y genera un código de acceso',
    },
    eventName: {
      en: 'Event Name *',
      pt: 'Nome do Evento *',
      es: 'Nombre del Evento *',
    },
    eventNamePlaceholder: {
      en: 'e.g., Summer Party 2025',
      pt: 'ex: Festa de Verão 2025',
      es: 'ej: Fiesta de Verano 2025',
    },
    venue: {
      en: 'Venue *',
      pt: 'Local *',
      es: 'Lugar *',
    },
    venuePlaceholder: {
      en: 'e.g., Club XYZ',
      pt: 'ex: Clube XYZ',
      es: 'ej: Club XYZ',
    },
    accessCode: {
      en: 'Access Code *',
      pt: 'Código de Acesso *',
      es: 'Código de Acceso *',
    },
    randomCode: {
      en: 'Random',
      pt: 'Aleatório',
      es: 'Aleatorio',
    },
    guestsWillUse: {
      en: 'characters - guests will use this to join the event',
      pt: 'caracteres - os convidados usarão isto para entrar no evento',
      es: 'caracteres - los invitados usarán esto para unirse al evento',
    },
    eventDate: {
      en: 'Event Date *',
      pt: 'Data do Evento *',
      es: 'Fecha del Evento *',
    },
    startTime: {
      en: 'Start Time *',
      pt: 'Hora de Início *',
      es: 'Hora de Inicio *',
    },
    endTime: {
      en: 'End Time *',
      pt: 'Hora de Fim *',
      es: 'Hora de Fin *',
    },
    defaultTimes: {
      en: 'Default times: Midnight (00:00) to 6 AM (06:00)',
      pt: 'Horários padrão: Meia-noite (00:00) às 6 da manhã (06:00)',
      es: 'Horarios predeterminados: Medianoche (00:00) a 6 AM (06:00)',
    },
    createEventButton: {
      en: 'Create Event',
      pt: 'Criar Evento',
      es: 'Crear Evento',
    },
    creating: {
      en: 'Creating...',
      pt: 'A criar...',
      es: 'Creando...',
    },
  },
  // ========================================
  // JOIN EVENT PAGE
  // ========================================
  joinEventPage: {
    title: {
      en: 'Music Request App',
      pt: 'App de Pedidos de Música',
      es: 'App de Solicitudes de Música',
    },
    subtitle: {
      en: 'Which party are you attending?',
      pt: 'Qual festa vais frequentar?',
      es: '¿A qué fiesta vas a asistir?',
    },
    subtitleGuest: {
      en: 'Join a party',
      pt: 'Entrar numa festa',
      es: 'Unirse a una fiesta',
    },
    enterPartyCode: {
      en: 'Enter Party Code',
      pt: 'Inserir Código da Festa',
      es: 'Ingresar Código de la Fiesta',
    },
    description: {
      en: 'You must have an event code to continue',
      pt: 'Precisas de um código de evento para continuar',
      es: 'Necesitas un código de evento para continuar',
    },
    descriptionGuest: {
      en: 'Got a code from the DJ? Enter it below',
      pt: 'Tens um código do DJ? Insere-o abaixo',
      es: '¿Tienes un código del DJ? Ingresalo abajo',
    },
    placeholder: {
      en: 'Enter 4-digit code',
      pt: 'Insere código de 4 dígitos',
      es: 'Ingresa código de 4 dígitos',
    },
    example: {
      en: 'Example: 1234',
      pt: 'Exemplo: 1234',
      es: 'Ejemplo: 1234',
    },
    joinButton: {
      en: 'Join Party →',
      pt: 'Entrar na Festa →',
      es: 'Unirse a la Fiesta →',
    },
    or: {
      en: 'or',
      pt: 'ou',
      es: 'o',
    },
    scanQRCode: {
      en: 'Scan QR Code',
      pt: 'Escanear QR Code',
      es: 'Escanear Código QR',
    },
    privacyNote: {
      en: 'Only guests with the event code can request songs',
      pt: 'Apenas convidados com o código do evento podem pedir músicas',
      es: 'Solo invitados con el código del evento pueden solicitar canciones',
    },
    footer: {
      en: 'Request your favorite tracks at the party!',
      pt: 'Pede as tuas músicas favoritas na festa!',
      es: '¡Solicita tus canciones favoritas en la fiesta!',
    },
    error: {
      en: 'Invalid event code. Please try again.',
      pt: 'Código de evento inválido. Tenta novamente.',
      es: 'Código de evento inválido. Inténtalo de nuevo.',
    },
  },

  // ========================================
  // DJ DASHBOARD PAGE
  // ========================================
  djDashboard: {
    loadingDashboard: {
      en: 'Loading dashboard...',
      pt: 'A carregar dashboard...',
      es: 'Cargando dashboard...',
    },
    eventNotFound: {
      en: 'Event Not Found',
      pt: 'Evento Não Encontrado',
      es: 'Evento No Encontrado',
    },
    eventNotFoundDescription: {
      en: 'This event doesn\'t exist or has been removed.',
      pt: 'Este evento não existe ou foi removido.',
      es: 'Este evento no existe o ha sido eliminado.',
    },
    backToEvents: {
      en: 'Back to Events',
      pt: 'Voltar aos Eventos',
      es: 'Volver a Eventos',
    },
    pending: {
      en: 'Pending',
      pt: 'Pendente',
      es: 'Pendiente',
    },
    accepted: {
      en: 'Accepted',
      pt: 'Aceite',
      es: 'Aceptado',
    },
    rejected: {
      en: 'Rejected',
      pt: 'Rejeitado',
      es: 'Rechazado',
    },
    pendingOnly: {
      en: '⏳ Pending Only',
      pt: '⏳ Apenas Pendentes',
      es: '⏳ Solo Pendientes',
    },
    allRequests: {
      en: '📋 All Requests',
      pt: '📋 Todos os Pedidos',
      es: '📋 Todas las Solicitudes',
    },
    acceptedOnly: {
      en: '✅ Accepted',
      pt: '✅ Aceites',
      es: '✅ Aceptados',
    },
    rejectedOnly: {
      en: '❌ Rejected',
      pt: '❌ Rejeitados',
      es: '❌ Rechazados',
    },
    newestFirst: {
      en: '🆕 Newest First',
      pt: '🆕 Mais Recentes',
      es: '🆕 Más Recientes',
    },
    oldestFirst: {
      en: '⏰ Oldest First',
      pt: '⏰ Mais Antigos',
      es: '⏰ Más Antiguos',
    },
    searchPlaceholder: {
      en: 'Search title or artist...',
      pt: 'Procurar título ou artista...',
      es: 'Buscar título o artista...',
    },
    requestSong: {
      en: '+ Request Song',
      pt: '+ Pedir Música',
      es: '+ Solicitar Canción',
    },
  },
}

export type TranslationKey = keyof typeof translations
export type TranslationSubKey<T extends TranslationKey> = keyof (typeof translations)[T]

/**
 * Get translation for a given key and language
 */
export function t<T extends TranslationKey, K extends TranslationSubKey<T>>(
  section: T,
  key: K,
  lang: Language = 'en'
): string {
  const translation = translations[section][key] as Record<Language, string>
  return translation[lang] || translation['en'] || String(key)
}

