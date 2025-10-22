# 👥 Multiple Roles System

## 🎯 Overview

The app now supports **multiple roles per user**! A user can be both a **DJ and Admin** at the same time.

---

## ✨ Features

### 1. **Multiple Role Badges**
- Users can have more than one role
- Each role is displayed as a separate badge on their card
- Badges are color-coded:
  - **ADMIN** → Yellow/Orange
  - **DJ** → Blue
  - **GUEST** → Gray

### 2. **Role Management Dropdown**
- Click the **⋮** button on any user card
- See options to:
  - **Add Roles**: Add DJ or Admin role
  - **Remove Roles**: Remove DJ or Admin role (if they have it)
  - **Delete User**: Permanently delete the user

### 3. **Smart Role Logic**
- **Routing priority**: Admin > DJ > Guest
  - If user is Admin → goes to `/admin`
  - If user is DJ (but not Admin) → goes to `/dj/events`
  - If user is Guest only → goes to `/requests`
- **Access control**: Users with multiple roles can access all features of their roles
  - DJ + Admin → Can manage events **AND** manage users

### 4. **Confirmation Modals**
- **Add Role Modal**: Shows permissions being granted
- **Remove Role Modal**: Shows warning about losing permissions
- **Delete User Modal**: Requires typing "DELETE" to confirm

### 5. **No More Cut-off Dropdowns**
- Dropdown menu now has `z-[100]` to prevent being cut under other cards
- Uses fixed positioning with proper z-index stacking

---

## 📊 User Categories

Users are categorized based on their roles:

1. **Pending Users** (🟡): Users with ONLY guest role
2. **DJs** (🔵): Users with DJ role (may also have admin)
3. **Admins** (🟠): Users with Admin role (may also have DJ)

---

## 🔧 Technical Implementation

### Data Structure

```typescript
interface User {
  id: string;
  email: string;
  role: 'guest' | 'dj' | 'admin';      // Primary role (backward compatible)
  roles?: ('guest' | 'dj' | 'admin')[]; // Array of all roles
  display_name: string;
  created_at: string;
  updated_at: string;
}
```

### Helper Functions (`src/lib/roles.ts`)

- `getUserRoles(user)` → Get all roles for a user
- `hasRole(user, role)` → Check if user has a specific role
- `isDJ(user)` → Check if user is a DJ
- `isAdmin(user)` → Check if user is an Admin
- `getPrimaryRole(user)` → Get highest priority role (for routing)
- `addRole(currentRoles, newRole)` → Add a role to user's roles
- `removeRole(currentRoles, roleToRemove)` → Remove a role from user's roles
- `formatRoles(roles)` → Format roles for display (e.g., "ADMIN + DJ")

### Database Updates

When adding/removing roles:

```typescript
await db.transact([
  db.tx.users[userId].update({
    role: primaryRole,      // Update primary role
    roles: newRolesArray,   // Update roles array
  }),
])
```

---

## 🎨 UI Changes

### Before
- Users had ONE role only
- Changing role meant overwriting the previous one
- Risk of accidental clicks with big "Approve DJ" button

### After
- Users can have MULTIPLE roles
- Each role can be added/removed independently
- Dropdown menu prevents accidental clicks
- Visual feedback shows all roles at once

---

## 📝 Usage Examples

### Example 1: Promote User to DJ
1. Go to Admin Dashboard
2. Find user in "Pending Users"
3. Click **⋮** button
4. Select **"Add DJ Role"**
5. Confirm in modal
6. ✅ User is now a DJ!

### Example 2: Make DJ an Admin (without removing DJ role)
1. Find DJ in "DJs" section
2. Click **⋮** button
3. Select **"Add Admin Role"**
4. Confirm in modal
5. ✅ User is now **DJ + ADMIN**!

### Example 3: Remove Admin Role (keep DJ)
1. Find user with both roles
2. Click **⋮** button
3. Select **"Remove Admin Role"**
4. Confirm in modal
5. ✅ User is now **DJ only**!

---

## 🚀 Migration

### For Existing Users
- All existing users will have their current `role` field preserved
- On first render, if `roles` array is empty, it falls back to `role` field
- New users automatically get `roles: ['guest']` on creation

### For Admins
- Manually set your own user to `roles: ['admin']` in InstantDB dashboard
- After that, you can promote other users using the UI

---

## ✅ Benefits

1. **Flexibility**: DJs can also be Admins
2. **Safety**: Confirmation modals prevent accidental changes
3. **Clarity**: Visual badges show all roles at once
4. **UX**: Dropdown prevents cut-off and accidental clicks
5. **Scalability**: Easy to add new roles in the future

---

## 🎯 Future Enhancements

Potential future additions:
- **Custom roles**: Create custom roles beyond admin/dj/guest
- **Role permissions**: Fine-grained permissions per role
- **Role expiration**: Temporary roles that expire after a date
- **Role history**: Track role changes over time

---

**Built with ❤️ for flexible user management!**

