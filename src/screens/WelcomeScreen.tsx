import React from 'react'
import { BookOpen, Calendar, Sparkles } from 'lucide-react'
import { DeenflowLogo } from '../components/DeenflowLogo'

interface WelcomeScreenProps {
  onGetStarted: () => void
  onSignIn: () => void
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({
  onGetStarted,
  onSignIn,
}) => (
  <div className="welcome-screen container-md">
    <div className="welcome-hero">
      <DeenflowLogo size={62} />
      <p className="welcome-tagline">Faith Meets Productivity</p>
    </div>

    <div className="row g-3 my-4 w-100">
      <div className="col-12 col-md-4">
        <div className="feature-card h-100">
          <div className="feature-icon-circle">
            <Calendar size={22} strokeWidth={2} />
          </div>
          <div>
            <h2 className="feature-title">Plan around prayer</h2>
            <p className="feature-desc">
              Daily schedules built around your salah times
            </p>
          </div>
        </div>
      </div>

      <div className="col-12 col-md-4">
        <div className="feature-card h-100">
          <div className="feature-icon-circle">
            <BookOpen size={22} strokeWidth={2} />
          </div>
          <div>
            <h2 className="feature-title">Quran goals</h2>
            <p className="feature-desc">Set reading goals you can actually keep</p>
          </div>
        </div>
      </div>

      <div className="col-12 col-md-4">
        <div className="feature-card h-100">
          <div className="feature-icon-circle">
            <Sparkles size={22} strokeWidth={2} />
          </div>
          <div>
            <h2 className="feature-title">AI guide</h2>
            <p className="feature-desc">Break goals into small, realistic steps</p>
          </div>
        </div>
      </div>
    </div>

    <div className="welcome-actions">
      <button type="button" className="btn-lime-full" onClick={onGetStarted}>
        Get started
      </button>
      <button type="button" className="btn-text-subtle" onClick={onSignIn}>
        I already have an account
      </button>
    </div>
  </div>
)
