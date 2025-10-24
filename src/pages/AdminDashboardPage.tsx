import { useState } from 'react'
import React from 'react'
import { useNavigate } from 'react-router-dom'
import { db } from '@/lib/instant'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  LogOut, Users, Music, Crown, 
  CheckCircle2, XCircle, UserCheck, UserX, Search, MoreVertical
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import Logo from '@/components/Logo'
import { getUserRoles, addRole, removeRole, formatRoles, getPrimaryRole, hasRole } from '@/lib/roles'
import type { Role } from '@/lib/roles'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { ThemeToggle } from '@/components/ThemeToggle'
import { useLanguage } from '@/contexts/LanguageContext'

export function AdminDashboardPage() {
  const navigate = useNavigate()
  const { user } = db.useAuth()
  const { language } = useLanguage()
  const [searchQuery, setSearchQuery] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [showErrorModal, setShowErrorModal] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [selectedUserForRoleChange, setSelectedUserForRoleChange] = useState<any | null>(null)
  const [roleToAdd, setRoleToAdd] = useState<Role | null>(null)
  const [roleToRemove, setRoleToRemove] = useState<Role | null>(null)
  const [confirmDeleteUser, setConfirmDeleteUser] = useState<any | null>(null)
  const [showUserActionsModal, setShowUserActionsModal] = useState(false)
  const [selectedUserForActions, setSelectedUserForActions] = useState<any | null>(null)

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

  const handleOpenUserActionsModal = (user: any) => {
    setSelectedUserForActions(user)
    setShowUserActionsModal(true)
  }

  const handleCloseUserActionsModal = () => {
    setShowUserActionsModal(false)
    setSelectedUserForActions(null)
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--gradient-primary)' }}>
        <div className="text-center space-y-4">
          <div className="w-16 h-16 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="theme-text-medium-contrast font-medium">Loading admin dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative overflow-hidden" style={{ background: 'var(--gradient-primary)' }}>
      <div className="relative z-10">
        {/* Header */}
        <header className="backdrop-blur-xl theme-card-secondary border-b shadow-lg sticky top-0 z-20">
          <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Logo size="md" onClick={() => navigate('/home')} />
              <div>
                <h1 className="text-lg sm:text-xl md:text-2xl font-bold theme-text-high-contrast">Admin Dashboard</h1>
                <p className="text-xs sm:text-sm theme-text-medium-contrast">Manage all users & DJs</p>
              </div>
            </div>
            <div className="flex items-center gap-1 sm:gap-2">
              <ThemeToggle />
              <LanguageSwitcher />
              <Button
                variant="ghost"
                onClick={() => navigate('/settings')}
                className="hover:bg-white/40"
              >
                <UserCheck className="w-4 h-4 mr-2" />
                Edit Profile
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
            <Card className="backdrop-blur-xl theme-card-enhanced shadow-lg">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-purple-400 to-purple-600 text-white">
                    <Users className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-3xl font-bold theme-text-high-contrast">{allUsers.length}</p>
                    <p className="text-sm theme-text-medium-contrast">Total Users</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="backdrop-blur-xl theme-card-enhanced shadow-lg">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-gray-400 to-gray-600 text-white">
                    <UserCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-3xl font-bold theme-text-high-contrast">{guestCount}</p>
                    <p className="text-sm theme-text-medium-contrast">Guests</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="backdrop-blur-xl theme-card-enhanced shadow-lg">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-blue-400 to-blue-600 text-white">
                    <Music className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-3xl font-bold theme-text-high-contrast">{djCount}</p>
                    <p className="text-sm theme-text-medium-contrast">DJs</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="backdrop-blur-xl theme-card-enhanced shadow-lg">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-gradient-to-br from-yellow-500 to-orange-500 text-white">
                    <Crown className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-3xl font-bold theme-text-high-contrast">{adminCount}</p>
                    <p className="text-sm theme-text-medium-contrast">Admins</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Search */}
        <div className="max-w-7xl mx-auto px-4 pb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 theme-text-low-contrast z-10" />
            <Input
              type="search"
              placeholder="Search users by name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 py-2.5 rounded-xl theme-card-secondary backdrop-blur-sm border-2 border-gray-200 theme-text-high-contrast placeholder:theme-text-low-contrast font-medium shadow-sm hover:bg-white hover:border-gray-300 focus:border-transparent"
            />
          </div>
        </div>

        {/* All Users */}
        <main className="max-w-7xl mx-auto px-4 pb-8">
          <section>
            <Card className="backdrop-blur-xl theme-card-enhanced shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 theme-text-high-contrast">
                  <Users className="w-5 h-5 text-purple-600" />
                  All Users ({filteredUsers.length})
                </CardTitle>
                <p className="text-sm theme-text-medium-contrast">Manage all users and their roles</p>
              </CardHeader>
              <CardContent>
                {filteredUsers.length === 0 ? (
                  <p className="text-center theme-text-low-contrast py-8">No users found</p>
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
                        onOpenActionsModal={handleOpenUserActionsModal}
                      />
                    ))}
                  </div>
                )}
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

      {/* User Actions Modal */}
      <Modal
        isOpen={showUserActionsModal}
        onClose={handleCloseUserActionsModal}
        title={`Manage ${selectedUserForActions?.display_name || 'User'}`}
        size="md"
      >
        {selectedUserForActions && (
          <div className="space-y-6">
            {/* User Info */}
            <div className="flex items-center gap-4 p-4 rounded-xl theme-card-secondary">
              <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold bg-gradient-to-br ${
                getUserRoles(selectedUserForActions).includes('admin') ? 'from-yellow-500 to-orange-500' :
                getUserRoles(selectedUserForActions).includes('dj') ? 'from-blue-400 to-blue-600' :
                'from-gray-400 to-gray-600'
              }`}>
                {getUserRoles(selectedUserForActions).includes('admin') ? <Crown className="w-6 h-6" /> : 
                 getUserRoles(selectedUserForActions).includes('dj') ? <Music className="w-6 h-6" /> : 
                 <Users className="w-6 h-6" />}
              </div>
              <div className="flex-1">
                <h3 className="font-semibold theme-text-high-contrast text-lg">
                  {selectedUserForActions.display_name || 'Anonymous'}
                </h3>
                <p className="theme-text-medium-contrast">{selectedUserForActions.email}</p>
                <div className="flex flex-wrap gap-1 mt-2">
                  {getUserRoles(selectedUserForActions).map((role) => (
                    <span
                      key={role}
                      className={`px-2 py-1 rounded-full text-xs font-bold border ${
                        role === 'admin' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-700' :
                        role === 'dj' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700' :
                        'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-600'
                      }`}
                    >
                      {role.toUpperCase()}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Add Roles Section */}
            <div className="space-y-3">
              <h4 className="font-semibold theme-text-high-contrast text-lg">Add Roles</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {!getUserRoles(selectedUserForActions).includes('dj') && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelectedUserForRoleChange(selectedUserForActions)
                      setRoleToAdd('dj')
                      handleCloseUserActionsModal()
                    }}
                    className="flex items-center gap-2 justify-start p-4 h-auto border-blue-200 dark:border-blue-700 hover:border-blue-300 dark:hover:border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                  >
                    <Music className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <div className="text-left">
                      <div className="font-medium theme-text-high-contrast">Add DJ Role</div>
                      <div className="text-xs theme-text-medium-contrast">Manage events & requests</div>
                    </div>
                  </Button>
                )}
                
                {!getUserRoles(selectedUserForActions).includes('admin') && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      setSelectedUserForRoleChange(selectedUserForActions)
                      setRoleToAdd('admin')
                      handleCloseUserActionsModal()
                    }}
                    className="flex items-center gap-2 justify-start p-4 h-auto border-blue-200 dark:border-blue-700 hover:border-blue-300 dark:hover:border-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20"
                  >
                    <Crown className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                    <div className="text-left">
                      <div className="font-medium theme-text-high-contrast">Add Admin Role</div>
                      <div className="text-xs theme-text-medium-contrast">Full system access</div>
                    </div>
                  </Button>
                )}
              </div>
            </div>

            {/* Remove Roles Section */}
            {(getUserRoles(selectedUserForActions).includes('dj') || getUserRoles(selectedUserForActions).includes('admin')) && selectedUserForActions.email !== 'ydagot@gmail.com' && (
              <div className="space-y-3">
                <h4 className="font-semibold theme-text-high-contrast text-lg">Remove Roles</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {getUserRoles(selectedUserForActions).includes('dj') && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSelectedUserForRoleChange(selectedUserForActions)
                        setRoleToRemove('dj')
                        handleCloseUserActionsModal()
                      }}
                      className="flex items-center gap-2 justify-start p-4 h-auto border-red-200 dark:border-red-700 hover:border-red-300 dark:hover:border-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      <Music className="w-5 h-5 text-red-600 dark:text-red-400" />
                      <div className="text-left">
                        <div className="font-medium text-red-700 dark:text-red-300">Remove DJ Role</div>
                        <div className="text-xs text-red-500 dark:text-red-400">Revoke event management</div>
                      </div>
                    </Button>
                  )}
                  
                  {getUserRoles(selectedUserForActions).includes('admin') && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSelectedUserForRoleChange(selectedUserForActions)
                        setRoleToRemove('admin')
                        handleCloseUserActionsModal()
                      }}
                      className="flex items-center gap-2 justify-start p-4 h-auto border-red-200 dark:border-red-700 hover:border-red-300 dark:hover:border-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      <Crown className="w-5 h-5 text-red-600 dark:text-red-400" />
                      <div className="text-left">
                        <div className="font-medium text-red-700 dark:text-red-300">Remove Admin Role</div>
                        <div className="text-xs text-red-500 dark:text-red-400">Revoke admin privileges</div>
                      </div>
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* Delete User Section */}
            {selectedUserForActions.email !== 'ydagot@gmail.com' && (
              <div className="space-y-3 pt-4 border-t theme-border">
                <h4 className="font-semibold theme-text-high-contrast text-lg text-red-700 dark:text-red-400">Danger Zone</h4>
                <Button
                  variant="outline"
                  onClick={() => {
                    setConfirmDeleteUser(selectedUserForActions)
                    handleCloseUserActionsModal()
                  }}
                  className="w-full flex items-center gap-2 justify-start p-4 h-auto border-red-200 dark:border-red-700 hover:border-red-300 dark:hover:border-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                >
                  <XCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                  <div className="text-left">
                    <div className="font-medium text-red-700 dark:text-red-300">Delete User</div>
                    <div className="text-xs text-red-500 dark:text-red-400">Permanently remove this user</div>
                  </div>
                </Button>
              </div>
            )}

            {/* Protection notice for main admin */}
            {selectedUserForActions.email === 'ydagot@gmail.com' && (
              <div className="p-4 rounded-xl bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700">
                <div className="flex items-center gap-2">
                  <Crown className="w-5 h-5 text-yellow-600" />
                  <span className="font-medium text-yellow-800 dark:text-yellow-200">Protected Admin</span>
                </div>
                <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                  This is the main administrator account. Roles and account cannot be modified for security reasons.
                </p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

function UserCard({
  user,
  onRoleChange,
  onDelete,
  onOpenActionsModal,
}: {
  user: any
  onRoleChange?: (role: Role, isAdd: boolean) => void
  onDelete?: () => void
  onOpenActionsModal?: (user: any) => void
}) {
  const userRoles = getUserRoles(user)
  const primaryRole = getPrimaryRole(user)
  const hasDJ = userRoles.includes('dj')
  const hasAdmin = userRoles.includes('admin')
  
  return (
    <div className="flex items-center justify-between p-4 rounded-xl theme-card-secondary hover:theme-card-enhanced transition-colors">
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
          <p className="font-semibold theme-text-high-contrast">{user.display_name || 'Anonymous'}</p>
          <p className="text-sm theme-text-medium-contrast">{user.email}</p>
          <p className="text-xs theme-text-low-contrast mt-1">
            Joined: {new Date(user.created_at || Date.now()).toLocaleDateString()}
          </p>
        </div>
        <div className="flex flex-wrap gap-1 justify-end max-w-[200px]">
          {userRoles.map((role) => (
            <span
              key={role}
              className={`px-2 py-1 rounded-full text-xs font-bold border ${
                role === 'admin' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 border-yellow-200 dark:border-yellow-700' :
                role === 'dj' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-700' :
                'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-600'
              }`}
            >
              {role.toUpperCase()}
            </span>
          ))}
        </div>
      </div>

      <div className="relative ml-4 z-[1001]">
        <Button
          size="sm"
          variant="outline"
          onClick={() => onOpenActionsModal?.(user)}
          className="text-gray-700 hover:bg-gray-100"
        >
          <MoreVertical className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}

