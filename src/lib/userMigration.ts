/**
 * Migration Script to Fix Users with Anonymous display_name
 * This script helps identify and fix users who have "Anonymous" as display_name
 */

export async function fixAnonymousUsers() {
  // Note: Direct query not available in InstantDB, would need to use useQuery hook
  console.warn('fixAnonymousUsers is not implemented - requires useQuery hook in React component')
  return []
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
