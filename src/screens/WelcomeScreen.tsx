import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Moon, RotateCcw, Sun } from 'lucide-react'
import { AuthModal, AuthUserProfile } from '../components/AuthModal'
import type { AppTheme } from '../hooks/useTheme'
import {
  GuideCompassIcon,
  QuranIcon,
  ScheduleIcon,
} from '../components/DeenflowIcons'
import { DeenflowLogo } from '../components/DeenflowLogo'

interface WelcomeScreenProps {
  theme: AppTheme
  onToggleTheme: () => void
  onCompleteAuth: (profile: AuthUserProfile) => void
}

type SplashPhase = 'playing' | 'zoom-out' | 'done'

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  theme,
  onToggleTheme,
  onCompleteAuth,
}) => {
  const [modalMode, setModalMode] = useState<'step1' | 'signin' | null>(null)
  const [splashPhase, setSplashPhase] = useState<SplashPhase>('playing')
  const [replayKey, setReplayKey] = useState(0)
  const timersRef = useRef<number[]>([])

  const clearSplashTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id))
    timersRef.current = []
  }, [])

  const startIntroSequence = useCallback(() => {
    clearSplashTimers()
    setSplashPhase('playing')
    setReplayKey((k) => k + 1)

    const zoomTimer = window.setTimeout(() => {
      setSplashPhase('zoom-out')
      const doneTimer = window.setTimeout(() => {
        setSplashPhase('done')
      }, 700)
      timersRef.current.push(doneTimer)
    }, 3000)

    timersRef.current.push(zoomTimer)
  }, [clearSplashTimers])

  const skipIntro = useCallback(() => {
    clearSplashTimers()
    setSplashPhase('zoom-out')
    const doneTimer = window.setTimeout(() => {
      setSplashPhase('done')
    }, 550)
    timersRef.current.push(doneTimer)
  }, [clearSplashTimers])

  useEffect(() => {
    startIntroSequence()
    return () => clearSplashTimers()
  }, [startIntroSequence, clearSplashTimers])

  const welcomeVisible = splashPhase !== 'playing'

  return (
    <>
      {splashPhase !== 'done' && (
        <div
          key={replayKey}
          className={`intro-splash ${splashPhase === 'zoom-out' ? 'zoom-out' : ''}`}
          aria-label="DeenFlow opening animation"
        >
          <button
            type="button"
            className="intro-skip-btn"
            onClick={skipIntro}
          >
            Skip
          </button>

          <svg
            className="intro-bg-svg"
            viewBox="0 0 1200 500"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="introLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#DAF037" stopOpacity="0" />
                <stop offset="30%" stopColor="#DAF037" stopOpacity="0.45" />
                <stop offset="70%" stopColor="#DAF037" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#DAF037" stopOpacity="0" />
              </linearGradient>
              <filter id="introDotGlow" x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <path
              id="introCurve1"
              d="M -40 280 C 200 140, 420 390, 620 250 C 820 110, 1000 340, 1240 210"
              stroke="url(#introLineGrad)"
              strokeWidth="2"
              strokeLinecap="round"
              className="intro-curve"
            />
            <path
              id="introCurve2"
              d="M -40 220 C 240 360, 440 120, 650 265 C 860 400, 1020 160, 1240 290"
              stroke="rgba(218, 240, 55, 0.18)"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="intro-curve-2"
            />

            <circle r="4" fill="#DAF037" filter="url(#introDotGlow)">
              <animateMotion dur="3s" repeatCount="indefinite" rotate="auto">
                <mpath href="#introCurve1" />
              </animateMotion>
            </circle>
            <circle r="2.8" fill="#F8FAF8" opacity="0.85" filter="url(#introDotGlow)">
              <animateMotion dur="3.4s" begin="-1.2s" repeatCount="indefinite" rotate="auto">
                <mpath href="#introCurve2" />
              </animateMotion>
            </circle>
          </svg>

          <div className="intro-content">
            <div className="intro-logo-wrap">
              <DeenflowLogo size={68} variant="dark" />
            </div>
            <p className="intro-tagline">Faith Meets Productivity</p>
          </div>
        </div>
      )}

      <div className={`welcome-screen container-md ${welcomeVisible ? 'welcome-revealed' : 'welcome-hidden'}`}>
        <div className="welcome-top-bar" style={{ gap: 8 }}>
          <button
            type="button"
            className="play-intro-btn"
            onClick={onToggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          >
            {theme === 'light' ? <Moon size={13} strokeWidth={2.2} /> : <Sun size={13} strokeWidth={2.2} />}
            <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
          </button>
          <button
            type="button"
            className="play-intro-btn"
            onClick={startIntroSequence}
          >
            <RotateCcw size={13} strokeWidth={2.2} />
            <span>Play intro</span>
          </button>
        </div>

        <div className="welcome-center">
          <div className="welcome-hero">
            <DeenflowLogo size={64} />
            <p className="welcome-tagline">
              Anchor your day around <strong style={{ color: 'var(--accent-ink)' }}>salah</strong> &amp; steady habits
            </p>
          </div>

          <div className="welcome-stack">
            <div className="feature-card">
              <div className="feature-icon-circle">
                <ScheduleIcon size={21} strokeWidth={1.85} />
              </div>
              <div>
                <h2 className="feature-title">Plan around prayer</h2>
                <p className="feature-desc">
                  Daily schedules built around your salah times
                </p>
              </div>
            </div>

            <div className="feature-card">
              <div className="feature-icon-circle">
                <QuranIcon size={21} strokeWidth={1.85} />
              </div>
              <div>
                <h2 className="feature-title">Quran goals</h2>
                <p className="feature-desc">Set reading goals you can actually keep</p>
              </div>
            </div>

            <div className="feature-card">
              <div className="feature-icon-circle">
                <GuideCompassIcon size={21} strokeWidth={1.85} />
              </div>
              <div>
                <h2 className="feature-title">AI guide</h2>
                <p className="feature-desc">Break goals into small, realistic steps</p>
              </div>
            </div>
          </div>

          <div className="welcome-actions">
            <button
              type="button"
              className="btn-lime-full"
              onClick={() => setModalMode('step1')}
            >
              Get started
            </button>
            <button
              type="button"
              className="btn-text-subtle"
              onClick={() => setModalMode('signin')}
            >
              I already have an account
            </button>
          </div>
        </div>

        {modalMode && (
          <AuthModal
            initialMode={modalMode}
            onClose={() => setModalMode(null)}
            onComplete={(profile) => {
              setModalMode(null)
              onCompleteAuth(profile)
            }}
          />
        )}
      </div>
    </>
  )
}
