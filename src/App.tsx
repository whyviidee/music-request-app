// Importações principais da aplicação
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { db } from './lib/instant'
// Todas as páginas da aplicação
import { AuthPage } from './pages/AuthPage'
import { HomePage } from './pages/HomePage'
import { RequestsPage } from './pages/RequestsPage'
import { DJEventsPage } from './pages/DJEventsPage'
import { DJDashboardPage } from './pages/DJDashboardPage'
import { EventAnalyticsPage } from './pages/EventAnalyticsPage'
import { AdminDashboardPage } from './pages/AdminDashboardPage'
import { CreateEventPage } from './pages/CreateEventPage'
import { JoinEventPage } from './pages/JoinEventPage'
import { EventLandingPage } from './pages/EventLandingPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { EditEventPage } from './pages/EditEventPage'
import { SettingsPage } from './pages/SettingsPage'
import { NotificationSettingsPage } from './pages/NotificationSettingsPage'
import { BrandEventPage } from './pages/BrandEventPage'
// Funções para gerir roles dos utilizadores
import { isDJ, isAdmin, getPrimaryRole } from './lib/roles'
// Provider para o tema da aplicação
import { ThemeProvider } from './contexts/ThemeContext'

// Componente principal da aplicação - aqui é onde tudo começa!
function App() {
  // Hook para obter informações do utilizador autenticado
  const { user, isLoading: authLoading } = db.useAuth()
  // Estado para controlar quando estamos a resetar a sessão do utilizador
  const [isResetting, setIsResetting] = useState(false)

  // Buscar dados do utilizador na base de dados para obter o seu role/perfil
  // Só fazemos esta query se o utilizador estiver logado
  const { data: userData, isLoading: userDataLoading } = db.useQuery(
    user?.id
      ? ({
          users: {
            $: {
              where: {
                id: user.id,
              },
            },
          },
        } as any)
      : null
  )

  // Extrair o registo do utilizador da resposta da base de dados
  const userRecord = ((userData as any)?.users?.[0] || null) as any
  // Verificar se o utilizador é DJ
  const userIsDJ = isDJ(userRecord)
  // Verificar se o utilizador é Admin
  const userIsAdmin = isAdmin(userRecord)
  // Obter o role principal do utilizador (guest, dj, admin)
  const primaryRole = getPrimaryRole(userRecord)
  
  // Debug removido para produção - estava aqui para ajudar a perceber os roles dos utilizadores
  
  // Verificar se o utilizador precisa de fazer onboarding
  // Se não tem display_name ou tem "Anonymous", precisa de configurar o perfil
  const needsOnboarding = userRecord && (!userRecord.display_name || userRecord.display_name.trim() === '' || userRecord.display_name === 'Anonymous')
  
  // Função para determinar para onde redirecionar o utilizador baseado no seu role
  const getDefaultRedirect = () => {
    // Se precisa de fazer onboarding, vai para a página de configuração inicial
    if (needsOnboarding) return '/onboarding'
    
    // Redirecionamento baseado no role do utilizador:
    // Admins vão para o painel de administração
    if (userIsAdmin) return '/admin'
    // DJs vão para a lista dos seus eventos
    if (userIsDJ) return '/dj/events'
    
    // Verificar se o utilizador entrou através de um código de evento
    // Se sim, vai direto para a página de pedidos desse evento
    const joinedViaCode = sessionStorage.getItem('joinedViaCode')
    const eventId = sessionStorage.getItem('eventId')
    if (joinedViaCode === 'true' && eventId) {
      return '/requests'
    }
    
    // Utilizadores normais (guests) vão para a página inicial para ver todos os eventos
    return '/home'
  }

  // Effect para criar registo de utilizador se não existir (utilizadores novos)
  useEffect(() => {
    // Só criar registo se:
    // - Utilizador está logado
    // - Auth não está a carregar
    // - Dados do utilizador não estão a carregar
    // - Não existe registo do utilizador
    // - Não estamos já a fazer reset
    if (user && !authLoading && !userDataLoading && !userRecord && !isResetting) {
      // Utilizador novo - criar registo com role de guest
      setIsResetting(true)
      
      // Criar registo do utilizador com role de guest
      // Não definimos display_name para forçar o onboarding
      db.transact([
        (db.tx as any).users[user.id].update({
          role: 'guest',
          roles: ['guest'], // Inicializar com suporte a múltiplos roles
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }),
      ]).then(() => {
        // Registo criado com sucesso
        setIsResetting(false)
        // Recarregar página para apanhar o novo registo
        window.location.href = '/'
      }).catch((err) => {
        console.error('❌ Falha ao criar registo do utilizador:', err)
        setIsResetting(false)
      })
    }
  }, [user, authLoading, userDataLoading, userRecord, isResetting])

  // Effect para forçar utilizadores existentes sem display_name a fazerem onboarding
  useEffect(() => {
    // Só verificar se:
    // - Utilizador está logado
    // - Existe registo do utilizador
    // - Auth não está a carregar
    // - Dados do utilizador não estão a carregar
    // - Não estamos a fazer reset
    if (user && userRecord && !authLoading && !userDataLoading && !isResetting) {
      // Verificar se precisa de fazer onboarding
      const needsOnboarding = !userRecord.display_name || 
                             userRecord.display_name.trim() === '' || 
                             userRecord.display_name === 'Anonymous'
      
      // Se precisa de onboarding e não está já na página de onboarding, redirecionar
      if (needsOnboarding && window.location.pathname !== '/onboarding') {
        window.location.href = '/onboarding'
      }
    }
  }, [user, userRecord, authLoading, userDataLoading, isResetting])

  // Mostrar loading se:
  // - Auth está a carregar
  // - OU temos utilizador mas dados ainda estão a carregar
  // - OU estamos a fazer reset da sessão
  const isLoading = authLoading || (user && userDataLoading) || isResetting

  // Se está a carregar, mostrar tela de loading bonita
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 flex items-center justify-center">
        <div className="text-center space-y-4">
          {/* Spinner animado */}
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto" />
          {/* Mensagem de loading */}
          <p className="text-gray-700 font-medium">{isResetting ? 'A resetar sessão...' : 'A carregar aplicação...'}</p>
        </div>
      </div>
    )
  }

  // Renderizar a aplicação com todas as rotas
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
        {/* ======================================== */}
        {/* ROTAS PÚBLICAS - Não precisam de login */}
        {/* ======================================== */}
        <Route path="/join" element={<JoinEventPage />} />
        <Route path="/e/:code" element={<EventLandingPage />} />
        <Route path="/brand/:brandCode" element={<BrandEventPage />} />
        
        {/* ======================================== */}
        {/* ROTA DE AUTENTICAÇÃO */}
        {/* ======================================== */}
              <Route 
                path="/auth" 
                element={!user ? <AuthPage /> : <Navigate to={getDefaultRedirect()} replace />} 
              />
              
              {/* ======================================== */}
              {/* ROTAS DE UTILIZADOR - Precisam de login */}
              {/* ======================================== */}
              <Route 
                path="/" 
                element={user ? <Navigate to={getDefaultRedirect()} replace /> : <Navigate to="/auth" replace />} 
              />
              <Route 
                path="/home" 
                element={user ? <HomePage /> : <Navigate to="/auth" replace />} 
              />
              <Route 
                path="/requests" 
                element={<RequestsPage />} 
              />
              
              {/* ======================================== */}
              {/* ONBOARDING E DEFINIÇÕES */}
              {/* ======================================== */}
              <Route 
                path="/onboarding" 
                element={user ? <OnboardingPage /> : <Navigate to="/auth" replace />} 
              />
               <Route
                 path="/settings"
                 element={user ? <SettingsPage /> : <Navigate to="/auth" replace />}
               />
               <Route
                 path="/settings/notifications"
                 element={user ? <NotificationSettingsPage /> : <Navigate to="/auth" replace />}
               />
               <Route
                 path="/profile"
                 element={<Navigate to="/settings" replace />}
               />
              
              {/* ======================================== */}
              {/* ROTAS DE ADMIN - Só para admins */}
              {/* ======================================== */}
              <Route 
                path="/admin" 
                element={userIsAdmin ? <AdminDashboardPage /> : <Navigate to="/auth" replace />} 
              />
              
              {/* ======================================== */}
              {/* ROTAS DE DJ - Só para DJs */}
              {/* ======================================== */}
              <Route 
                path="/dj/events" 
                element={userIsDJ ? <DJEventsPage /> : <Navigate to="/auth" replace />} 
              />
              <Route 
                path="/dj/events/new" 
                element={userIsDJ ? <CreateEventPage /> : <Navigate to="/auth" replace />} 
              />
              <Route 
                path="/dj/events/:eventId/analytics" 
                element={userIsDJ ? <EventAnalyticsPage /> : <Navigate to="/auth" replace />} 
              />
              <Route 
                path="/dj/events/:eventId/edit" 
                element={userIsDJ ? <EditEventPage /> : <Navigate to="/auth" replace />} 
              />
              <Route 
                path="/dj/events/:eventId" 
                element={userIsDJ ? <DJDashboardPage /> : <Navigate to="/auth" replace />} 
              />
        
        {/* ======================================== */}
        {/* ROTA 404 - Página não encontrada */}
        {/* ======================================== */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
    </ThemeProvider>
  )
}

export default App
