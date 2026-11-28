/** Keep the scheduler's existing narrower scope when includeUserSuspension is false. */
export function isBannedAccountError(error?: string, includeUserSuspension = true): boolean {
  if (!error) return false
  const lower = error.toLowerCase()
  return (
    lower.includes('accountsuspendedexception') ||
    lower.includes('account suspended') ||
    lower.includes('temporarily_suspended') ||
    lower.includes('temporarily suspended') ||
    lower.includes('已封禁') ||
    /\b423\b/.test(lower) ||
    (includeUserSuspension && lower.includes('user id is') && lower.includes('suspended'))
  )
}
