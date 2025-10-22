import { useState } from 'react'
import React from 'react'
import { useNavigate } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  Shield, LogOut, Users, Music, Crown, 
  CheckCircle2, XCircle, UserCheck, UserX, Search, MoreVertical
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { getUserRoles, addRole, removeRole, formatRoles, getPrimaryRole, hasRole } from '@/lib/roles'
import { fixAnonymousUsers } from '@/lib/userMigration'
import { checkUsersWithoutDisplayName } from '@/lib/userUtils'
import { 
  cleanupOldNotifications, 
  cleanupOrphanedVotes, 
  getSystemHealthStats, 
  resetAllUserRoles, 
  archiveOldEvents 
} from '@/lib/debugUtils'
import type { Role } from '@/lib/roles'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'

export function AdminDashboardPage() {
  const navigate = useNavigate()
  const { user } = db.useAuth()
  const [searchQuery, setSearchQuery] = useState('')
  const [showDebugArea, setShowDebugArea] = useState(false)
  const [debugMessage, setDebugMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [showErrorModal, setShowErrorModal] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [selectedUserForRoleChange, setSelectedUserForRoleChange] = useState<any | null>(null)
  const [roleToAdd, setRoleToAdd] = useState<Role | null>(null)
  const [roleToRemove, setRoleToRemove] = useState<Role | null>(null)
  const [confirmDeleteUser, setConfirmDeleteUser] = useState<any | null>(null)

  // Query all users
  const { data: usersData, isLoading } = db.useQuery({
    users: {},
  } as any)

  const allUsers = ((usersData as any)?.users || []) as any[]
  
  // Check if current user is also a DJ
  const currentUser = allUsers.find(u => u.id === user?.id)
  const currentUserIsDJ = currentUser ? hasRole(currentUser, 'dj') : false

  // Filter users
  const filteredUsers = allUsers.filter(u => {
    if (!searchQuery.trim()) return true
    const query = searchQuery.toLowerCase()
    return (
      u.email?.toLowerCase().includes(query) ||
      u.display_name?.toLowerCase().includes(query)
    )
  })

  // Stats for different role types
  const guestCount = filteredUsers.filter(u => {
    const roles = getUserRoles(u)
    return roles.length === 1 && roles[0] === 'guest'
  }).length
  const djCount = filteredUsers.filter(u => hasRole(u, 'dj')).length
  const adminCount = filteredUsers.filter(u => hasRole(u, 'admin')).length

  const handleLogout = async () => {
    await db.auth.signOut()
    navigate('/auth')
  }

  const confirmAddRole = async () => {
    if (!selectedUserForRoleChange || !roleToAdd) return
    
    try {
      const currentRoles = getUserRoles(selectedUserForRoleChange)
      const newRoles = addRole(currentRoles, roleToAdd)
      const newPrimaryRole = getPrimaryRole({ ...selectedUserForRoleChange, roles: newRoles })
      
      await db.transact([
        (db.tx as any).users[selectedUserForRoleChange.id].update({
          role: newPrimaryRole,
          roles: newRoles,
        }),
      ])
      
      setSuccessMessage(`✅ ${roleToAdd.toUpperCase()} role added to ${selectedUserForRoleChange.display_name}!`)
      setShowSuccessModal(true)
      setSelectedUserForRoleChange(null)
      setRoleToAdd(null)
    } catch (error) {
      console.error('Failed to add role:', error)
      setErrorMessage('Failed to add role. Please try again.')
      setShowErrorModal(true)
      setSelectedUserForRoleChange(null)
      setRoleToAdd(null)
    }
  }

  const confirmRemoveRole = async () => {
    if (!selectedUserForRoleChange || !roleToRemove) return
    
    try {
      const currentRoles = getUserRoles(selectedUserForRoleChange)
      const newRoles = removeRole(currentRoles, roleToRemove)
      const newPrimaryRole = getPrimaryRole({ ...selectedUserForRoleChange, roles: newRoles })
      
      await db.transact([
        (db.tx as any).users[selectedUserForRoleChange.id].update({
          role: newPrimaryRole,
          roles: newRoles,
        }),
      ])
      
      setSuccessMessage(`✅ ${roleToRemove.toUpperCase()} role removed from ${selectedUserForRoleChange.display_name}.`)
      setShowSuccessModal(true)
      setSelectedUserForRoleChange(null)
      setRoleToRemove(null)
    } catch (error) {
      console.error('Failed to remove role:', error)
      setErrorMessage('Failed to remove role. Please try again.')
      setShowErrorModal(true)
      setSelectedUserForRoleChange(null)
      setRoleToRemove(null)
    }
  }

  const handleConfirmDeleteUser = async () => {
    if (!confirmDeleteUser) return
    
    try {
      await db.transact([
        (db.tx as any).users[confirmDeleteUser.id].delete(),
      ])
      setSuccessMessage(`${confirmDeleteUser.display_name} has been deleted.`)
      setShowSuccessModal(true)
      setConfirmDeleteUser(null)
    } catch (error) {
      console.error('Failed to delete user:', error)
      setErrorMessage('Failed to delete user. Please try again.')
      setShowErrorModal(true)
      setConfirmDeleteUser(null)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-gray-700 font-medium">Loading admin dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-200 via-blue-200 to-indigo-300 relative overflow-hidden">
      {/* Background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-300/40 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-300/40 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10">
        {/* Header */}
        <header className="backdrop-blur-xl bg-white/30 border-b border-white/40 shadow-lg sticky top-0 z-20">
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-2xl flex items-center justify-center shadow-lg">
                <Crown className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">Admin Dashboard</h1>
                <p className="text-xs text-gray-600">Manage all users & DJs</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <LanguageSwitcher />
              <Button
                onClick={() => setShowDebugArea(!showDebugArea)}
                variant="outline"
                size="sm"
                className="bg-gray-100 hover:bg-gray-200 text-gray-700 border-gray-300"
              >
                {showDebugArea ? 'Hide Debug' : 'Show Debug'}
              </Button>
              {currentUserIsDJ && (
                <Button
                  variant="ghost"
                  onClick={() => navigate('/dj/events')}
                  className="hover:bg-white/40"
                >
                  <Music className="w-5 h-5 mr-2" />
                  DJ Dashboard
                </Button>
              )}
              <Button
                variant="ghost"
                onClick={handleLogout}
                className="hover:bg-white/40"
              >
                <LogOut className="w-5 h-5 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </header>

        {/* Stats Bar */}
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-purple-400 to-purple-600 text-white">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-3xl font-bold text-gray-800">{allUsers.length}</p>
                    <p className="text-sm text-gray-600">Total Users</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-gray-400 to-gray-600 text-white">
                    <UserCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-3xl font-bold text-gray-800">{guestCount}</p>
                    <p className="text-sm text-gray-600">Guests</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-blue-400 to-blue-600 text-white">
                    <Music className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-3xl font-bold text-gray-800">{djCount}</p>
                    <p className="text-sm text-gray-600">DJs</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-yellow-500 to-orange-500 text-white">
                    <Crown className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-3xl font-bold text-gray-800">{adminCount}</p>
                    <p className="text-sm text-gray-600">Admins</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Search */}
        <div className="max-w-7xl mx-auto px-4 pb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 z-10" />
            <Input
              type="search"
              placeholder="Search users by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 py-2.5 rounded-xl bg-white/80 backdrop-blur-sm border-2 border-gray-200 text-gray-800 placeholder:text-gray-500 font-medium shadow-sm hover:bg-white hover:border-gray-300 focus:border-transparent"
            />
          </div>
        </div>

        {/* Debug Area */}
        {showDebugArea && (
          <div className="max-w-7xl mx-auto px-4 pb-4">
            <Card className="backdrop-blur-xl bg-yellow-50/40 border-yellow-200/40 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-yellow-800">
                  <Shield className="w-5 h-5" />
                  Debug Tools
                </CardTitle>
                <p className="text-sm text-yellow-700">
                  Development and maintenance tools for administrators
                </p>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Fix Anonymous Users */}
                  <div className="space-y-2">
                    <h4 className="font-semibold text-gray-800">User Management</h4>
                    <Button
                      onClick={async () => {
                        if (confirm('This will clear display_name for users with "Anonymous" so they go through onboarding. Continue?')) {
                          try {
                            setDebugMessage('Running migration...')
                            const result = await fixAnonymousUsers()
                            setDebugMessage(`✅ Migration completed! ${result?.length || 0} users will now go through onboarding.`)
                          } catch (error) {
                            setDebugMessage('❌ Migration failed. Check console for details.')
                          }
                        }
                      }}
                      variant="outline"
                      className="w-full bg-yellow-100 hover:bg-yellow-200 text-yellow-800 border-yellow-300"
                    >
                      Fix Anonymous Users
                    </Button>
                  </div>

                  {/* Check Users Without Display Name */}
                  <div className="space-y-2">
                    <h4 className="font-semibold text-gray-800">User Analysis</h4>
                    <Button
                      onClick={async () => {
                        try {
                          setDebugMessage('Checking users...')
                          const users = await checkUsersWithoutDisplayName()
                          setDebugMessage(`Found ${users.length} users without display_name`)
                        } catch (error) {
                          setDebugMessage('❌ Check failed. Check console for details.')
                        }
                      }}
                      variant="outline"
                      className="w-full bg-blue-100 hover:bg-blue-200 text-blue-800 border-blue-300"
                    >
                      Check Users Without Names
                    </Button>
                  </div>

                  {/* Clear Debug Message */}
                  <div className="space-y-2">
                    <h4 className="font-semibold text-gray-800">Debug Output</h4>
                    <Button
                      onClick={() => setDebugMessage('')}
                      variant="outline"
                      className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 border-gray-300"
                    >
                      Clear Messages
                    </Button>
                  </div>

                  {/* Database Stats */}
                  <div className="space-y-2">
                    <h4 className="font-semibold text-gray-800">Database Info</h4>
                    <Button
                      onClick={() => {
                        const stats = {
                          totalUsers: allUsers.length,
                          usersWithNames: allUsers.filter(u => u.display_name && u.display_name.trim() !== '').length,
                          usersWithoutNames: allUsers.filter(u => !u.display_name || u.display_name.trim() === '').length,
                          djs: allUsers.filter(u => hasRole(u, 'dj')).length,
                          admins: allUsers.filter(u => hasRole(u, 'admin')).length,
                        }
                        setDebugMessage(`📊 Database Stats:\n• Total Users: ${stats.totalUsers}\n• With Names: ${stats.usersWithNames}\n• Without Names: ${stats.usersWithoutNames}\n• DJs: ${stats.djs}\n• Admins: ${stats.admins}`)
                      }}
                      variant="outline"
                      className="w-full bg-green-100 hover:bg-green-200 text-green-800 border-green-300"
                    >
                      Show Database Stats
                    </Button>
                  </div>

                  {/* Export User Data */}
                  <div className="space-y-2">
                    <h4 className="font-semibold text-gray-800">Data Export</h4>
                    <Button
                      onClick={() => {
                        const userData = allUsers.map(user => ({
                          id: user.id,
                          email: user.email,
                          display_name: user.display_name || 'Not Set',
                          roles: getUserRoles(user),
                          created_at: user.created_at,
                          updated_at: user.updated_at,
                        }))
                        
                        const dataStr = JSON.stringify(userData, null, 2)
                        const dataBlob = new Blob([dataStr], { type: 'application/json' })
                        const url = URL.createObjectURL(dataBlob)
                        const link = document.createElement('a')
                        link.href = url
                        link.download = `users-export-${new Date().toISOString().split('T')[0]}.json`
                        link.click()
                        URL.revokeObjectURL(url)
                        
                        setDebugMessage(`✅ Exported ${userData.length} users to JSON file`)
                      }}
                      variant="outline"
                      className="w-full bg-purple-100 hover:bg-purple-200 text-purple-800 border-purple-300"
                    >
                      Export User Data
                    </Button>
                  </div>

                  {/* System Health */}
                  <div className="space-y-2">
                    <h4 className="font-semibold text-gray-800">System Health</h4>
                    <Button
                      onClick={async () => {
                        try {
                          setDebugMessage('Checking system health...')
                          const stats = await getSystemHealthStats()
                          setDebugMessage(`🏥 System Health Report:\n\nUsers: ${stats.users.total} (${stats.users.withNames} with names, ${stats.users.withoutNames} without)\nEvents: ${stats.events.total} (${stats.events.active} active, ${stats.events.private} private)\nRequests: ${stats.requests.total} (${stats.requests.pending} pending, ${stats.requests.accepted} accepted)\nVotes: ${stats.votes.total} (${stats.votes.uniqueVoters} unique voters)\nNotifications: ${stats.notifications.total} (${stats.notifications.unread} unread)`)
                        } catch (error) {
                          setDebugMessage('❌ Health check failed. Check console for details.')
                        }
                      }}
                      variant="outline"
                      className="w-full bg-green-100 hover:bg-green-200 text-green-800 border-green-300"
                    >
                      System Health Check
                    </Button>
                  </div>

                  {/* Cleanup Tools */}
                  <div className="space-y-2">
                    <h4 className="font-semibold text-gray-800">Cleanup Tools</h4>
                    <Button
                      onClick={async () => {
                        try {
                          setDebugMessage('Cleaning up old notifications...')
                          const result = await cleanupOldNotifications()
                          setDebugMessage(`🧹 ${result.message}`)
                        } catch (error) {
                          setDebugMessage('❌ Cleanup failed. Check console for details.')
                        }
                      }}
                      variant="outline"
                      className="w-full bg-blue-100 hover:bg-blue-200 text-blue-800 border-blue-300"
                    >
                      Clean Old Notifications
                    </Button>
                  </div>

                  {/* Archive Old Events */}
                  <div className="space-y-2">
                    <h4 className="font-semibold text-gray-800">Event Management</h4>
                    <Button
                      onClick={async () => {
                        try {
                          setDebugMessage('Archiving old events...')
                          const result = await archiveOldEvents()
                          setDebugMessage(`📦 ${result.message}`)
                        } catch (error) {
                          setDebugMessage('❌ Archive failed. Check console for details.')
                        }
                      }}
                      variant="outline"
                      className="w-full bg-indigo-100 hover:bg-indigo-200 text-indigo-800 border-indigo-300"
                    >
                      Archive Old Events
                    </Button>
                  </div>
                </div>

                {/* Dangerous Actions Section */}
                <div className="mt-6 p-4 bg-red-50 rounded-lg border border-red-200">
                  <h4 className="font-semibold text-red-800 mb-3 flex items-center gap-2">
                    <Shield className="w-4 h-4" />
                    ⚠️ Dangerous Actions
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <Button
                      onClick={async () => {
                        if (confirm('⚠️ DANGER: This will clear ALL user display_names, forcing everyone to go through onboarding. Are you absolutely sure?')) {
                          if (confirm('This action cannot be undone. Type "RESET" to confirm:')) {
                            try {
                              setDebugMessage('Clearing all user names...')
                              const updates = allUsers.map(user => 
                                (db.tx as any).users[user.id].update({
                                  display_name: null,
                                  updated_at: new Date().toISOString(),
                                })
                              )
                              await db.transact(updates)
                              setDebugMessage(`⚠️ Cleared display_name for ${allUsers.length} users!`)
                            } catch (error) {
                              setDebugMessage('❌ Reset failed. Check console for details.')
                            }
                          }
                        }
                      }}
                      variant="outline"
                      className="w-full bg-red-100 hover:bg-red-200 text-red-800 border-red-300"
                    >
                      Reset All User Names
                    </Button>
                    <Button
                      onClick={async () => {
                        if (confirm('⚠️ DANGER: This will reset ALL user roles to guest. Are you absolutely sure?')) {
                          try {
                            setDebugMessage('Resetting all user roles...')
                            const result = await resetAllUserRoles()
                            setDebugMessage(`⚠️ ${result.message}`)
                          } catch (error) {
                            setDebugMessage('❌ Role reset failed. Check console for details.')
                          }
                        }
                      }}
                      variant="outline"
                      className="w-full bg-red-100 hover:bg-red-200 text-red-800 border-red-300"
                    >
                      Reset All User Roles
                    </Button>
                  </div>
                </div>

                {/* Debug Message Display */}
                {debugMessage && (
                  <div className="mt-4 p-3 bg-gray-100 rounded-lg">
                    <pre className="text-sm text-gray-800 whitespace-pre-wrap">{debugMessage}</pre>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* All Users */}
        <main className="max-w-7xl mx-auto px-4 pb-8">
          <section>
            <Card className="backdrop-blur-xl bg-white/40 border-white/40 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-purple-600" />
                  All Users ({filteredUsers.length})
                </CardTitle>
                <p className="text-sm text-gray-600">Manage all users and their roles</p>
              </CardHeader>
              <CardContent>
                {filteredUsers.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">No users found</p>
                ) : (
                  <div className="space-y-3">
                    {filteredUsers.map((u) => (
                      <UserCard
                        key={u.id}
                        user={u}
                        onRoleChange={(role, isAdd) => {
                          setSelectedUserForRoleChange(u)
                          if (isAdd) {
                            setRoleToAdd(role)
                          } else {
                            setRoleToRemove(role)
                          }
                        }}
                        onDelete={() => setConfirmDeleteUser(u)}
                      />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </section>

          {/* Debug Section */}
          <section className="mt-8">
            <Card className="backdrop-blur-xl bg-yellow-50/40 border-yellow-200/40 shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-yellow-800">
                  <Shield className="w-5 h-5" />
                  Debug Information
                </CardTitle>
                <p className="text-sm text-yellow-700">
                  Development and debugging tools for administrators
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-white/60 rounded-lg">
                      <h4 className="font-semibold text-gray-800 mb-2">User Roles Debug</h4>
                      <Button
                        onClick={() => {
                          console.log('=== USER ROLES DEBUG ===')
                          console.log('Current User:', user)
                          console.log('User Record:', userRecord)
                          console.log('User Roles:', userRecord?.roles || [userRecord?.role] || [])
                          console.log('Is DJ:', userRecord?.roles?.includes('dj') || userRecord?.role === 'dj')
                          console.log('Is Admin:', userRecord?.roles?.includes('admin') || userRecord?.role === 'admin')
                          console.log('========================')
                          alert('Debug information logged to console. Check Developer Tools (F12)')
                        }}
                        variant="outline"
                        className="w-full"
                      >
                        Show User Roles Debug
                      </Button>
                    </div>
                    <div className="p-4 bg-white/60 rounded-lg">
                      <h4 className="font-semibold text-gray-800 mb-2">System Health</h4>
                      <Button
                        onClick={async () => {
                          try {
                            const { data: usersData } = await db.query({ users: {} } as any)
                            const { data: eventsData } = await db.query({ events: {} } as any)
                            const { data: requestsData } = await db.query({ requests: {} } as any)
                            
                            console.log('=== SYSTEM HEALTH ===')
                            console.log('Users:', (usersData as any)?.users?.length || 0)
                            console.log('Events:', (eventsData as any)?.events?.length || 0)
                            console.log('Requests:', (requestsData as any)?.requests?.length || 0)
                            console.log('====================')
                            alert('System health logged to console. Check Developer Tools (F12)')
                          } catch (error) {
                            console.error('Error checking system health:', error)
                            alert('Error checking system health. Check console for details.')
                          }
                        }}
                        variant="outline"
                        className="w-full"
                      >
                        Check System Health
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </section>
        </main>
      </div>

      {/* Error Modal */}
      <Modal
        isOpen={showErrorModal}
        onClose={() => setShowErrorModal(false)}
        title="Error"
        size="sm"
      >
        <div className="flex items-start gap-3">
          <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <p className="text-gray-700">{errorMessage}</p>
        </div>
        <div className="mt-6 flex justify-end">
          <Button onClick={() => setShowErrorModal(false)}>Close</Button>
        </div>
      </Modal>

      {/* Success Modal */}
      <Modal
        isOpen={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        title="Success"
        size="sm"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
          <p className="text-gray-700">{successMessage}</p>
        </div>
        <div className="mt-6 flex justify-end">
          <Button onClick={() => setShowSuccessModal(false)}>Close</Button>
        </div>
      </Modal>

      {/* Add Role Confirmation Modal */}
      <Modal
        isOpen={!!roleToAdd && !!selectedUserForRoleChange}
        onClose={() => {
          setRoleToAdd(null)
          setSelectedUserForRoleChange(null)
        }}
        title={`Add ${roleToAdd?.toUpperCase()} Role?`}
        size="sm"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className={`p-3 rounded-xl bg-gradient-to-br ${
              roleToAdd === 'admin' ? 'from-yellow-500 to-orange-500' :
              roleToAdd === 'dj' ? 'from-blue-400 to-blue-600' :
              'from-gray-400 to-gray-600'
            } text-white flex-shrink-0`}>
              {roleToAdd === 'admin' ? <Crown className="w-6 h-6" /> :
               roleToAdd === 'dj' ? <Music className="w-6 h-6" /> :
               <Users className="w-6 h-6" />}
            </div>
            <div>
              <p className="text-gray-800 font-semibold text-lg">
                {selectedUserForRoleChange?.display_name || 'User'}
              </p>
              <p className="text-sm text-gray-600">{selectedUserForRoleChange?.email}</p>
              <p className="text-xs text-gray-500 mt-1">
                Current roles: <strong>{formatRoles(getUserRoles(selectedUserForRoleChange))}</strong>
              </p>
            </div>
          </div>
          
          {roleToAdd === 'dj' && (
            <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
              <p className="text-sm text-gray-700 mb-2">
                <strong>✨ DJ permissions:</strong>
              </p>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>Create and manage events</li>
                <li>Accept/reject song requests</li>
                <li>View event analytics</li>
                <li>Generate QR codes</li>
              </ul>
            </div>
          )}
          
          {roleToAdd === 'admin' && (
            <div className="p-4 rounded-lg bg-yellow-50 border border-yellow-200">
              <p className="text-sm text-gray-700 mb-2">
                <strong>👑 Admin permissions:</strong>
              </p>
              <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                <li>Manage all users</li>
                <li>Promote/demote DJs</li>
                <li>Delete users</li>
                <li>Full system access</li>
              </ul>
            </div>
          )}
          
          <p className="text-sm text-gray-600">
            Add <strong>{roleToAdd?.toUpperCase()}</strong> role to <strong>{selectedUserForRoleChange?.display_name}</strong>?
          </p>
        </div>
        <div className="mt-6 flex gap-3">
          <Button
            variant="outline"
            onClick={() => {
              setRoleToAdd(null)
              setSelectedUserForRoleChange(null)
            }}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={confirmAddRole}
            className={`flex-1 text-white ${
              roleToAdd === 'admin' ? 'bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-600 hover:to-orange-600' :
              roleToAdd === 'dj' ? 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700' :
              'bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 mr-2" />
            Add {roleToAdd?.toUpperCase()} Role
          </Button>
        </div>
      </Modal>

      {/* Remove Role Confirmation Modal */}
      <Modal
        isOpen={!!roleToRemove && !!selectedUserForRoleChange}
        onClose={() => {
          setRoleToRemove(null)
          setSelectedUserForRoleChange(null)
        }}
        title={`Remove ${roleToRemove?.toUpperCase()} Role?`}
        size="sm"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className={`p-3 rounded-xl bg-gradient-to-br ${
              roleToRemove === 'admin' ? 'from-yellow-500 to-orange-500' :
              roleToRemove === 'dj' ? 'from-blue-400 to-blue-600' :
              'from-gray-400 to-gray-600'
            } text-white flex-shrink-0`}>
              {roleToRemove === 'admin' ? <Crown className="w-6 h-6" /> :
               roleToRemove === 'dj' ? <Music className="w-6 h-6" /> :
               <Users className="w-6 h-6" />}
            </div>
            <div>
              <p className="text-gray-800 font-semibold text-lg">
                {selectedUserForRoleChange?.display_name || 'User'}
              </p>
              <p className="text-sm text-gray-600">{selectedUserForRoleChange?.email}</p>
              <p className="text-xs text-gray-500 mt-1">
                Current roles: <strong>{formatRoles(getUserRoles(selectedUserForRoleChange))}</strong>
              </p>
            </div>
          </div>
          
          <div className="p-4 rounded-lg bg-red-50 border border-red-200">
            <p className="text-sm text-red-800 font-semibold mb-2">
              ⚠️ Warning
            </p>
            <p className="text-sm text-gray-700">
              Removing <strong>{roleToRemove?.toUpperCase()}</strong> role will revoke associated permissions.
            </p>
          </div>
          
          <p className="text-sm text-gray-600">
            Remove <strong>{roleToRemove?.toUpperCase()}</strong> role from <strong>{selectedUserForRoleChange?.display_name}</strong>?
          </p>
        </div>
        <div className="mt-6 flex gap-3">
          <Button
            variant="outline"
            onClick={() => {
              setRoleToRemove(null)
              setSelectedUserForRoleChange(null)
            }}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={confirmRemoveRole}
            className="flex-1 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white"
          >
            <UserX className="w-4 h-4 mr-2" />
            Remove Role
          </Button>
        </div>
      </Modal>

      {/* Delete User Confirmation Modal */}
      <Modal
        isOpen={!!confirmDeleteUser}
        onClose={() => setConfirmDeleteUser(null)}
        title="Delete User?"
        size="sm"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="p-3 rounded-xl bg-gradient-to-br from-red-400 to-red-600 text-white flex-shrink-0">
              <XCircle className="w-6 h-6" />
            </div>
            <div>
              <p className="text-gray-800 font-semibold text-lg">
                {confirmDeleteUser?.display_name || 'User'}
              </p>
              <p className="text-sm text-gray-600">{confirmDeleteUser?.email}</p>
            </div>
          </div>
          <div className="p-4 rounded-lg bg-red-50 border border-red-200">
            <p className="text-sm text-red-800 font-semibold mb-2">
              ⚠️ This action cannot be undone!
            </p>
            <p className="text-sm text-gray-700">
              All user data, including song requests and activity history, will be permanently deleted.
            </p>
          </div>
          <p className="text-sm text-gray-600">
            Type <strong>DELETE</strong> to confirm:
          </p>
          <Input
            id="confirmDelete"
            type="text"
            placeholder="Type DELETE to confirm"
            className="bg-white/60 border-red-300 focus:border-red-500"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && e.currentTarget.value === 'DELETE') {
                handleConfirmDeleteUser()
              }
            }}
          />
        </div>
        <div className="mt-6 flex gap-3">
          <Button
            variant="outline"
            onClick={() => setConfirmDeleteUser(null)}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            onClick={() => {
              const input = document.getElementById('confirmDelete') as HTMLInputElement
              if (input?.value === 'DELETE') {
                handleConfirmDeleteUser()
              } else {
                setErrorMessage('Please type DELETE to confirm')
                setShowErrorModal(true)
              }
            }}
            className="flex-1 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white"
          >
            <XCircle className="w-4 h-4 mr-2" />
            Delete Permanently
          </Button>
        </div>
      </Modal>
    </div>
  )
}

function UserCard({
  user,
  onRoleChange,
  onDelete,
}: {
  user: any
  onRoleChange?: (role: Role, isAdd: boolean) => void
  onDelete?: () => void
}) {
  const [showDropdown, setShowDropdown] = useState(false)
  const dropdownRef = React.useRef<HTMLDivElement>(null)
  const userRoles = getUserRoles(user)
  const primaryRole = getPrimaryRole(user)
  const hasDJ = userRoles.includes('dj')
  const hasAdmin = userRoles.includes('admin')
  
  // Update dropdown position when it opens
  React.useEffect(() => {
    if (showDropdown && dropdownRef.current) {
      const dropdown = dropdownRef.current
      const rect = dropdown.getBoundingClientRect()
      
      // Check if dropdown goes off bottom of screen
      if (rect.bottom > window.innerHeight) {
        dropdown.style.top = 'auto'
        dropdown.style.bottom = '100%'
        dropdown.style.marginBottom = '8px'
      } else {
        dropdown.style.top = '100%'
        dropdown.style.bottom = 'auto'
        dropdown.style.marginTop = '8px'
      }
      
      // Check if dropdown goes off right of screen
      if (rect.right > window.innerWidth) {
        dropdown.style.right = '0'
        dropdown.style.left = 'auto'
      }
    }
  }, [showDropdown])
  
  return (
    <div className="flex items-center justify-between p-4 rounded-xl bg-white/60 hover:bg-white/80 transition-colors">
      <div className="flex items-center gap-3 flex-1">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold bg-gradient-to-br ${
          hasAdmin ? 'from-yellow-500 to-orange-500' :
          hasDJ ? 'from-blue-400 to-blue-600' :
          'from-gray-400 to-gray-600'
        }`}>
          {hasAdmin ? <Crown className="w-5 h-5" /> : 
           hasDJ ? <Music className="w-5 h-5" /> : 
           <Users className="w-5 h-5" />}
        </div>
        <div className="flex-1">
          <p className="font-semibold text-gray-800">{user.display_name || 'Anonymous'}</p>
          <p className="text-sm text-gray-600">{user.email}</p>
          <p className="text-xs text-gray-500 mt-1">
            Joined: {new Date(user.created_at || Date.now()).toLocaleDateString()}
          </p>
        </div>
        <div className="flex flex-wrap gap-1 justify-end max-w-[200px]">
          {userRoles.map((role) => (
            <span
              key={role}
              className={`px-2 py-1 rounded-full text-xs font-bold border ${
                role === 'admin' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' :
                role === 'dj' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                'bg-gray-100 text-gray-700 border-gray-200'
              }`}
            >
              {role.toUpperCase()}
            </span>
          ))}
        </div>
      </div>

      <div className="relative ml-4">
        <Button
          size="sm"
          variant="outline"
          onClick={() => setShowDropdown(!showDropdown)}
          className="text-gray-700 hover:bg-gray-100"
        >
          <MoreVertical className="w-4 h-4" />
        </Button>
        
        {showDropdown && (
          <>
            {/* Backdrop to close dropdown when clicking outside */}
            <div 
              className="fixed inset-0 z-[999]" 
              onClick={() => setShowDropdown(false)}
            />
            
            {/* Dropdown Menu - Absolute positioning with smart placement */}
            <div 
              ref={dropdownRef}
              className="absolute right-0 w-56 rounded-xl bg-white border border-gray-200 shadow-2xl overflow-hidden z-[1000]"
            >
              <div className="p-2">
                <p className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase">Add Roles</p>
                
                {/* Add DJ Role */}
                {!hasDJ && onRoleChange && (
                  <button
                    onClick={() => {
                      onRoleChange('dj', true)
                      setShowDropdown(false)
                    }}
                    className="w-full px-3 py-2 text-left text-sm font-medium text-blue-600 hover:bg-blue-50 rounded-lg transition-colors flex items-center gap-2"
                  >
                    <Music className="w-4 h-4" />
                    Add DJ Role
                  </button>
                )}
                
                {/* Add Admin Role */}
                {!hasAdmin && onRoleChange && (
                  <button
                    onClick={() => {
                      onRoleChange('admin', true)
                      setShowDropdown(false)
                    }}
                    className="w-full px-3 py-2 text-left text-sm font-medium text-yellow-600 hover:bg-yellow-50 rounded-lg transition-colors flex items-center gap-2"
                  >
                    <Crown className="w-4 h-4" />
                    Add Admin Role
                  </button>
                )}
              </div>
              
              {(hasDJ || hasAdmin) && (
                <>
                  <div className="border-t border-gray-200" />
                  <div className="p-2">
                    <p className="px-2 py-1 text-xs font-semibold text-gray-500 uppercase">Remove Roles</p>
                    
                    {/* Remove DJ Role */}
                    {hasDJ && onRoleChange && (
                      <button
                        onClick={() => {
                          onRoleChange('dj', false)
                          setShowDropdown(false)
                        }}
                        className="w-full px-3 py-2 text-left text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg transition-colors flex items-center gap-2"
                      >
                        <UserX className="w-4 h-4" />
                        Remove DJ Role
                      </button>
                    )}
                    
                    {/* Remove Admin Role */}
                    {hasAdmin && onRoleChange && (
                      <button
                        onClick={() => {
                          onRoleChange('admin', false)
                          setShowDropdown(false)
                        }}
                        className="w-full px-3 py-2 text-left text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg transition-colors flex items-center gap-2"
                      >
                        <UserX className="w-4 h-4" />
                        Remove Admin Role
                      </button>
                    )}
                  </div>
                </>
              )}
              
              {/* Delete User */}
              {onDelete && (
                <>
                  <div className="border-t border-gray-200" />
                  <div className="p-2">
                    <button
                      onClick={() => {
                        onDelete()
                        setShowDropdown(false)
                      }}
                      className="w-full px-3 py-2 text-left text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-2"
                    >
                      <XCircle className="w-4 h-4" />
                      Delete User
                    </button>
                  </div>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

