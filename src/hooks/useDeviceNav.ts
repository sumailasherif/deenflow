import { useCallback, useEffect, useState } from 'react'
import { NavTab, ScreenId } from '../types'

/** Bootstrap 5 breakpoint buckets:
 *  - sm: < 768px (mobile phones — bottom tab bar)
 *  - md: 768px–991px (tablets — compact left nav rail)
 *  - lg: >= 992px (laptops & desktops — full left sidebar)
 */
export type DeviceTier = 'sm' | 'md' | 'lg'

const VALID_SCREENS: ScreenId[] = ['welcome', 'home', 'schedule', 'reflect', 'ramadan']

export function getDeviceTier(width: number): DeviceTier {
  if (width >= 992) return 'lg'
  if (width >= 768) return 'md'
  return 'sm'
}

function readHashScreen(): ScreenId | null {
  if (typeof window === 'undefined') return null
  const raw = window.location.hash.replace('#', '').toLowerCase() as ScreenId
  return VALID_SCREENS.includes(raw) ? raw : null
}

/**
 * Seamless multi-device navigation controller:
 * - Tracks Bootstrap sm / md / lg breakpoints live
 * - Syncs screen state with URL hash for native browser Back/Forward
 * - Supports keyboard shortcuts (1-4 for tabs, Esc to close AI agent) on md/lg
 */
export function useDeviceNav(initialScreen: ScreenId = 'welcome') {
  const [screen, setScreenState] = useState<ScreenId>(
    () => readHashScreen() ?? initialScreen
  )
  const [aiOpen, setAiOpen] = useState<boolean>(false)
  const [deviceTier, setDeviceTier] = useState<DeviceTier>(() =>
    typeof window === 'undefined' ? 'sm' : getDeviceTier(window.innerWidth)
  )

  const navigate = useCallback((next: ScreenId, opts?: { keepAiOpen?: boolean }) => {
    setScreenState(next)
    if (!opts?.keepAiOpen) {
      setAiOpen(false)
    }
    if (typeof window !== 'undefined' && window.location.hash !== `#${next}`) {
      window.history.pushState(null, '', `#${next}`)
    }
  }, [])

  // Sync Bootstrap breakpoint tier on resize
  useEffect(() => {
    const onResize = () => setDeviceTier(getDeviceTier(window.innerWidth))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // Sync browser Back / Forward buttons
  useEffect(() => {
    const onHashChange = () => {
      const fromHash = readHashScreen()
      if (fromHash) setScreenState(fromHash)
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  // Keyboard navigation for desktop/tablet users (ignores inputs)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.metaKey || e.ctrlKey || e.altKey) {
        return
      }
      if (e.key === 'Escape' && aiOpen) {
        setAiOpen(false)
        return
      }
      if (screen === 'welcome') return
      const tabKeys: Record<string, NavTab> = {
        '1': 'home',
        '2': 'schedule',
        '3': 'reflect',
        '4': 'ramadan',
      }
      if (tabKeys[e.key]) {
        navigate(tabKeys[e.key])
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [aiOpen, navigate, screen])

  return {
    screen,
    deviceTier,
    aiOpen,
    setAiOpen,
    navigate,
  }
}
