import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { db } from './lib/instant'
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
import { isDJ, isAdmin, getPrimaryRole } from './lib/roles'

function App() {
  const { user, isLoading: authLoading } = db.useAuth()
  const [isResetting, setIsResetting] = useState(false)

  // Query user data from users collection to get role (only if logged in)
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

  const userRecord = ((userData as any)?.users?.[0] || null) as any
  const userIsDJ = isDJ(userRecord)
  const userIsAdmin = isAdmin(userRecord)
  const primaryRole = getPrimaryRole(userRecord)
  
  // Debug: Log user roles for troubleshooting
  console.log('=== APP.TSX ROLE DEBUG ===')
  console.log('User Record:', userRecord)
  console.log('User Roles:', userRecord?.roles || [userRecord?.role] || [])
  console.log('Is DJ:', userIsDJ)
  console.log('Is Admin:', userIsAdmin)
  console.log('Primary Role:', primaryRole)
  console.log('========================')
  
  // Check if user needs onboarding (no display_name set or empty display_name)
  const needsOnboarding = userRecord && (!userRecord.display_name || userRecord.display_name.trim() === '' || userRecord.display_name === 'Anonymous')
  
  // Determine default redirect: Role-based routing
  const getDefaultRedirect = () => {
    if (needsOnboarding) return '/onboarding'
    
    // Role-based routing
    if (userIsAdmin) return '/admin'
    if (userIsDJ) return '/dj/events'
    
    // Check if user joined via event code (should go to requests page)
    const joinedViaCode = sessionStorage.getItem('joinedViaCode')
    const eventId = sessionStorage.getItem('eventId')
    if (joinedViaCode === 'true' && eventId) {
      return '/requests'
    }
    
    // Guests go to home page to see all events
    return '/home'
  }

  // Create user record if logged in but no record exists (first-time users)
  useEffect(() => {
    if (user && !authLoading && !userDataLoading && !userRecord && !isResetting) {
      // First time user - creating record with guest role
      setIsResetting(true)
      
      // Create user record with guest role (no display_name to trigger onboarding)
      db.transact([
        (db.tx as any).users[user.id].update({
          role: 'guest',
          roles: ['guest'], // Initialize with multiple roles support
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }),
      ]).then(() => {
        // User record created successfully
        setIsResetting(false)
        // Reload to pick up the new user record
        window.location.href = '/'
      }).catch((err) => {
        console.error('❌ Failed to create user record:', err)
        setIsResetting(false)
      })
    }
  }, [user, authLoading, userDataLoading, userRecord, isResetting])

  // Force existing users without display_name to go through onboarding
  useEffect(() => {
    if (user && userRecord && !authLoading && !userDataLoading && !isResetting) {
      const needsOnboarding = !userRecord.display_name || 
                             userRecord.display_name.trim() === '' || 
                             userRecord.display_name === 'Anonymous'
      
      if (needsOnboarding && window.location.pathname !== '/onboarding') {
        // Redirect to onboarding if user doesn't have a proper display_name
        window.location.href = '/onboarding'
      }
    }
  }, [user, userRecord, authLoading, userDataLoading, isResetting])

  // Only show loading if auth is loading, OR if we have a user but user data is still loading
  const isLoading = authLoading || (user && userDataLoading) || isResetting

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-gray-700 font-medium">{isResetting ? 'Resetting session...' : 'Loading app...'}</p>
        </div>
      </div>
    )
  }

  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/join" element={<JoinEventPage />} />
        <Route path="/e/:code" element={<EventLandingPage />} />
              <Route 
                path="/auth" 
                element={!user ? <AuthPage /> : <Navigate to={getDefaultRedirect()} replace />} 
              />
              
              {/* User routes */}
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
                element={user ? <RequestsPage /> : <Navigate to="/auth" replace />} 
              />
              
              {/* Onboarding & Settings */}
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
              
              {/* Admin routes */}
              <Route 
                path="/admin" 
                element={userIsAdmin ? <AdminDashboardPage /> : <Navigate to="/auth" replace />} 
              />
              
              {/* DJ routes */}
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
        
        {/* 404 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
