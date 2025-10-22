/**
 * Migration Script to Fix Users with Anonymous display_name
 * This script helps identify and fix users who have "Anonymous" as display_name
 */

import { db } from '@/lib/instant'

export async function fixAnonymousUsers() {
  try {
    // Find users with "Anonymous" display_name
    const { data } = await db.query({
      users: {
        $: {
          where: {
            display_name: 'Anonymous',
          },
        },
      },
    } as any)

    const anonymousUsers = ((data as any)?.users || []) as any[]
    
    console.log(`Found ${anonymousUsers.length} users with "Anonymous" display_name`)
    
    if (anonymousUsers.length === 0) {
      console.log('No users with "Anonymous" display_name found!')
      return
    }

    // Clear the display_name for these users so they go through onboarding
    const updates = anonymousUsers.map(user => 
      (db.tx as any).users[user.id].update({
        display_name: null, // Clear the display_name
        updated_at: new Date().toISOString(),
      })
    )

    await db.transact(updates)
    
    console.log(`✅ Cleared display_name for ${anonymousUsers.length} users`)
    console.log('These users will now be redirected to onboarding when they log in')
    
    return anonymousUsers
  } catch (error) {
    console.error('Error fixing anonymous users:', error)
    throw error
  }
}

// Helper function to check if a user has proper display_name
export function hasProperDisplayName(user: any): boolean {
  return user && 
         user.display_name && 
         user.display_name.trim() !== '' && 
         user.display_name !== 'Anonymous'
}

// Helper function to get user display name with email fallback
export function getUserDisplayNameWithEmailFallback(user: any): string {
  if (!user) return 'Anonymous'
  
  // If user has a proper display_name, use it
  if (hasProperDisplayName(user)) {
    return user.display_name
  }
  
  // If user has email, extract name from email as fallback
  if (user.email) {
    const emailName = user.email.split('@')[0]
    // Capitalize first letter and clean up
    const cleanName = emailName.replace(/[^a-zA-Z0-9]/g, '')
    return cleanName.charAt(0).toUpperCase() + cleanName.slice(1)
  }
  
  return 'Anonymous'
}
