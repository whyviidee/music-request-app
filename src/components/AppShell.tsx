// Componente de layout principal da aplicação
import { Home, Music, LayoutDashboard, User, Menu, X } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import Logo from '@/components/Logo'
import { cn } from '@/lib/utils'
import { useState } from 'react'

// Interface para as props do AppShell
interface AppShellProps {
  children: React.ReactNode
}

// Componente que envolve toda a aplicação com navegação e layout
export function AppShell({ children }: AppShellProps) {
  // Hook para obter informações do utilizador autenticado
  const { user } = db.useAuth()
  // Hook para obter a localização atual
  const location = useLocation()
  // Estado para controlar o menu mobile
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  // Array com as opções de navegação
  const navigation = [
    { name: 'Events', href: '/events', icon: Home },
    { name: 'Requests', href: '/requests', icon: Music },
    { name: 'DJ Dashboard', href: '/dj', icon: LayoutDashboard },
    { name: 'Profile', href: '/profile', icon: User },
  ]

  // Função para verificar se uma rota está ativa
  const isActive = (path: string) => location.pathname === path

  return (
    <div className="min-h-screen bg-background">
      {/* Barra superior fixa */}
      <header className="sticky top-0 z-50 h-14 border-b border-border bg-card">
        <div className="container flex h-full items-center justify-between px-4">
          {/* Logo da aplicação */}
          <Link to="/" className="flex items-center gap-2">
            <Logo size="sm" />
            <span className="font-display font-bold text-lg gradient-primary bg-clip-text text-transparent">
              Music Request
            </span>
          </Link>

          {/* Navegação desktop - escondida no mobile */}
          <nav className="hidden lg:flex items-center gap-1">
            {navigation.map((item) => (
              <Link key={item.name} to={item.href}>
                <Button
                  variant={isActive(item.href) ? 'secondary' : 'ghost'}
                  size="sm"
                  className="gap-2"
                >
                  <item.icon className="w-4 h-4" />
                  {item.name}
                </Button>
              </Link>
            ))}
          </nav>

          {/* Lado direito - Menu do utilizador e toggle mobile */}
          <div className="flex items-center gap-2">
            {/* Mostrar email do utilizador se estiver logado */}
            {user && (
              <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground">
                <User className="w-4 h-4" />
                <span className="max-w-[150px] truncate">{user.email}</span>
              </div>
            )}

            {/* Botão para abrir/fechar menu mobile */}
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </Button>
          </div>
        </div>

        {/* Menu dropdown mobile */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-border bg-card">
            <nav className="container px-4 py-2 space-y-1">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Button
                    variant={isActive(item.href) ? 'secondary' : 'ghost'}
                    size="sm"
                    className="w-full justify-start gap-2"
                  >
                    <item.icon className="w-4 h-4" />
                    {item.name}
                  </Button>
                </Link>
              ))}
            </nav>
          </div>
        )}
      </header>

      {/* Conteúdo principal */}
      <main className="container mx-auto px-4 py-6">
        {children}
      </main>

      {/* Barra de navegação inferior - apenas mobile */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 h-16 border-t border-border bg-card">
        <div className="flex h-full items-center justify-around px-2">
          {navigation.slice(0, 4).map((item) => (
            <Link
              key={item.name}
              to={item.href}
              className={cn(
                'flex flex-col items-center justify-center gap-1 flex-1 h-full transition-colors',
                isActive(item.href)
                  ? 'text-primary'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-2xs font-medium">{item.name}</span>
            </Link>
          ))}
        </div>
      </nav>

      {/* Espaçador para a navegação inferior mobile */}
      <div className="lg:hidden h-16" />
    </div>
  )
}
