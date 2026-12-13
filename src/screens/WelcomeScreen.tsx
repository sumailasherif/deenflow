import React, { useEffect, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { AuthModal, AuthUserProfile } from '../components/AuthModal'
import {
  GuideCompassIcon,
  QuranIcon,
  ScheduleIcon,
} from '../components/DeenflowIcons'
import { DeenflowLogo } from '../components/DeenflowLogo'

interface WelcomeScreenProps {
  onCompleteAuth: (profile: AuthUserProfile) => void
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onCompleteAuth,
}) => {
  const [modalMode, setModalMode] = useState<'step1' | 'signin' | null>(null)
  const [playingIntro, setPlayingIntro] = useState(false)

  useEffect(() => {
    if (!playingIntro) return
    const timer = window.setTimeout(() => setPlayingIntro(false), 1400)
    return () => window.clearTimeout(timer)
  }, [playingIntro])

  return (
    <div className="welcome-screen container-md">
      <div className="welcome-top-bar">
        <button
          type="button"
          className="play-intro-btn"
          onClick={() => setPlayingIntro(true)}
        >
          <RotateCcw size={13} strokeWidth={2.2} />
          <span>Play intro</span>
        </button>
      </div>

      <div className={`welcome-center ${playingIntro ? 'intro-anim' : ''}`}>
        <div className="welcome-hero">
          <DeenflowLogo size={64} />
          <p className="welcome-tagline">
            Anchor your day around <strong style={{ color: 'var(--accent-lime)' }}>salah</strong> &amp; steady habits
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
  )
}
