/**
 * User Data Migration Script
 * This script helps identify and fix users without display_name
 */

import { db } from '@/lib/instant'

export async function checkUsersWithoutDisplayName() {
  try {
    const { data } = await db.query({
      users: {
        $: {
          where: {
            display_name: null,
          },
        },
      },
    } as any)

    const usersWithoutName = ((data as any)?.users || []) as any[]
    
    console.log('Users without display_name:', usersWithoutName.length)
    usersWithoutName.forEach(user => {
      console.log(`- ${user.email} (ID: ${user.id})`)
    })

    return usersWithoutName
  } catch (error) {
    console.error('Error checking users:', error)
    return []
  }
}

export async function fixUsersWithoutDisplayName() {
  try {
    const usersWithoutName = await checkUsersWithoutDisplayName()
    
    if (usersWithoutName.length === 0) {
      console.log('All users have display_name set!')
      return
    }

    console.log(`Found ${usersWithoutName.length} users without display_name. They will be redirected to onboarding.`)
    
    // Note: We don't automatically fix this because it would require user interaction
    // Instead, we rely on the onboarding flow to handle this
    return usersWithoutName
  } catch (error) {
    console.error('Error fixing users:', error)
  }
}

// Helper function to check if a user needs onboarding
export function userNeedsOnboarding(user: any): boolean {
  return user && !user.display_name
}

// Helper function to get user display name with fallback
export function getUserDisplayName(user: any): string {
  if (!user) return 'Anonymous'
  
  // If user has a proper display_name, use it
  if (user.display_name && user.display_name.trim() !== '' && user.display_name !== 'Anonymous') {
    return user.display_name
  }
  
  // If user has email, extract name from email as fallback
  if (user.email) {
    const emailName = user.email.split('@')[0]
    // Clean up the email name (remove numbers, special chars)
    const cleanName = emailName.replace(/[^a-zA-Z]/g, '')
    if (cleanName.length >= 2) {
      return cleanName.charAt(0).toUpperCase() + cleanName.slice(1)
    }
  }
  
  return 'Anonymous'
}
