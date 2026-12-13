import { useCallback, useEffect, useRef, useState } from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

const DISMISSED_AT_KEY = 'deenflow.pwa.dismissedAt.v1'
const INSTALLED_KEY = 'deenflow.pwa.installed.v1'
const FIRST_VISIT_DELAY_MS = 4200
// Re-prompt after 24 hours on returning visits, or after 3 minutes of active use if dismissed earlier
const REPROMPT_COOLDOWN_MS = 24 * 60 * 60 * 1000
const IN_SESSION_REPROMPT_MS = 3 * 60 * 1000

function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false
  const nav = window.navigator as Navigator & { standalone?: boolean }
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    nav.standalone === true
  )
}

function detectIosSafari(): boolean {
  if (typeof window === 'undefined') return false
  const ua = window.navigator.userAgent
  const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const isSafari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS/.test(ua)
  return isIos && isSafari
}

export function usePwaInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isInstalled, setIsInstalled] = useState<boolean>(() => isRunningStandalone())
  const [showBanner, setShowBanner] = useState(false)
  const [showIosGuide, setShowIosGuide] = useState(false)
  const [isIos] = useState<boolean>(() => detectIosSafari())
  const repromptTimerRef = useRef<number | null>(null)

  // Register Service Worker
  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return
    const register = () => {
      navigator.serviceWorker.register('/sw.js').catch(() => {
        // Ignore registration errors in unsupported contexts
      })
    }
    if (document.readyState === 'complete') {
      register()
    } else {
      window.addEventListener('load', register, { once: true })
      return () => window.removeEventListener('load', register)
    }
  }, [])

  // Listen for native beforeinstallprompt & appinstalled
  useEffect(() => {
    if (isRunningStandalone()) {
      setIsInstalled(true)
      return
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
    }

    const handleAppInstalled = () => {
      setIsInstalled(true)
      setShowBanner(false)
      setShowIosGuide(false)
      setDeferredPrompt(null)
      try {
        window.localStorage.setItem(INSTALLED_KEY, '1')
      } catch {
        // ignore storage errors
      }
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  // First-time prompt + re-engagement after cooldown
  useEffect(() => {
    if (isInstalled) return

    let dismissedAt = 0
    try {
      if (window.localStorage.getItem(INSTALLED_KEY) === '1') {
        setIsInstalled(true)
        return
      }
      dismissedAt = Number(window.localStorage.getItem(DISMISSED_AT_KEY) || '0')
    } catch {
      dismissedAt = 0
    }

    const now = Date.now()
    const isFirstVisit = !dismissedAt
    const cooldownElapsed = dismissedAt > 0 && now - dismissedAt >= REPROMPT_COOLDOWN_MS

    if (isFirstVisit || cooldownElapsed) {
      const id = window.setTimeout(() => {
        setShowBanner(true)
      }, FIRST_VISIT_DELAY_MS)
      return () => window.clearTimeout(id)
    }

    // Even if recently dismissed, gently re-offer after active session time
    const id = window.setTimeout(() => {
      setShowBanner(true)
    }, IN_SESSION_REPROMPT_MS)
    repromptTimerRef.current = id
    return () => window.clearTimeout(id)
  }, [isInstalled])

  const dismissBanner = useCallback(() => {
    setShowBanner(false)
    setShowIosGuide(false)
    try {
      window.localStorage.setItem(DISMISSED_AT_KEY, String(Date.now()))
    } catch {
      // ignore storage errors
    }
    if (repromptTimerRef.current) {
      window.clearTimeout(repromptTimerRef.current)
    }
    repromptTimerRef.current = window.setTimeout(() => {
      if (!isRunningStandalone()) {
        setShowBanner(true)
      }
    }, IN_SESSION_REPROMPT_MS)
  }, [])

  const triggerInstall = useCallback(async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt()
      const choice = await deferredPrompt.userChoice
      setDeferredPrompt(null)
      if (choice.outcome === 'accepted') {
        setIsInstalled(true)
        setShowBanner(false)
      } else {
        dismissBanner()
      }
      return
    }
    // iOS Safari or browsers without native deferredPrompt -> show crisp install steps
    setShowIosGuide(true)
  }, [deferredPrompt, dismissBanner])

  const openInstallPrompt = useCallback(() => {
    if (isInstalled) return
    setShowBanner(true)
  }, [isInstalled])

  return {
    isInstalled,
    canPromptNatively: Boolean(deferredPrompt),
    isIos,
    showBanner: !isInstalled && showBanner,
    showIosGuide,
    triggerInstall,
    dismissBanner,
    openInstallPrompt,
  }
}
