# 🔐 Setting Admin Role for ydagot@gmail.com

## Quick Fix - Use InstantDB Dashboard:

1. Go to https://instantdb.com/dash
2. Select your app: **Music Request App**
3. Go to **"Data"** tab
4. Find `users` collection
5. Find user with email `ydagot@gmail.com`
6. Edit the `role` field to `"admin"`
7. **Save**

## After Setting Admin:

1. **Refresh the page** or **logout and login again**
2. You'll be automatically redirected to `/admin`
3. You'll see the **Admin Dashboard** with all users
4. You can promote other users to DJ from there!

---

## ✅ What Was Fixed:

✅ **Auth no longer overwrites existing roles**
- **AuthPage.tsx**: Only handles login, does NOT touch user roles
- **App.tsx**: Creates user record with 'guest' role ONLY for first-time users
- Subsequent logins keep existing roles (DJ/admin)

✅ **Routing works correctly:**
- Admin → `/admin`
- DJ → `/dj/events`
- Guest → `/requests`

✅ **Safe promotion system:**
- No more accidental clicks on "Approve DJ" button
- Actions hidden behind a **dropdown menu** (⋮ icon)
- **Confirmation modals** before any role change
- Delete requires typing "DELETE" to confirm

---

## 🎯 How to Promote Users to DJ (After You're Admin):

1. **Login as admin** (`ydagot@gmail.com`)
2. Go to **Admin Dashboard**
3. Find the user in **"Pending Users"** section
4. Click the **⋮ (three dots)** button next to their name
5. Select **"Promote to DJ"**
6. **Confirm** in the modal that appears

---

**After becoming admin, you can safely manage all users from the admin dashboard!** 👑

**The dropdown menu prevents accidental promotions!** ✅
