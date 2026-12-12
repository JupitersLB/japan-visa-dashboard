export type BadgeNavigator = Pick<Navigator, 'userAgent'> & {
  setAppBadge?: (contents?: number) => Promise<void>
  clearAppBadge?: () => Promise<void>
}

function resolveNavigator(
  nav?: Partial<BadgeNavigator>
): Partial<BadgeNavigator> | null {
  if (nav) return nav
  if (typeof navigator !== 'undefined') {
    return navigator as BadgeNavigator
  }
  return null
}

export function supportsAppBadge(nav?: Partial<BadgeNavigator>): boolean {
  const target = resolveNavigator(nav)
  return Boolean(
    target &&
      (typeof target.setAppBadge === 'function' ||
        typeof target.clearAppBadge === 'function')
  )
}

export async function setAppBadge(
  count = 1,
  nav?: Partial<BadgeNavigator>
): Promise<boolean> {
  const target = resolveNavigator(nav)
  if (!target || typeof target.setAppBadge !== 'function') {
    return false
  }

  try {
    await target.setAppBadge(count)
    return true
  } catch {
    return false
  }
}

export async function clearAppBadge(
  nav?: Partial<BadgeNavigator>
): Promise<boolean> {
  const target = resolveNavigator(nav)
  if (!target || typeof target.clearAppBadge !== 'function') {
    return false
  }

  try {
    await target.clearAppBadge()
    return true
  } catch {
    return false
  }
}
