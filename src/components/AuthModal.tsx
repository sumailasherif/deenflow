import React, { useState } from 'react'
import { ArrowLeft, Check, X } from 'lucide-react'
import { DeenflowLogo } from './DeenflowLogo'
import { supabase } from '../lib/supabase'
import { upsertUserProfile } from '../lib/deenflowDb'

export type AuthModalMode = 'step1' | 'step2' | 'signin' | 'success'

export interface AuthUserProfile {
  id?: string
  name: string
  email: string
  focusAreas: string[]
}

interface AuthModalProps {
  initialMode: 'step1' | 'signin'
  onClose: () => void
  onComplete: (profile: AuthUserProfile) => void
}

const FOCUS_OPTIONS = [
  'Studies',
  'Work',
  'Quran reading',
  'Family',
  'Health',
  'Ramadan prep',
]

const GoogleGIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
)

export const AuthModal: React.FC<AuthModalProps> = ({
  initialMode,
  onClose,
  onComplete,
}) => {
  const [mode, setMode] = useState<AuthModalMode>(initialMode)
  const [name, setName] = useState('')
  const [focusAreas, setFocusAreas] = useState<string[]>(['Studies', 'Quran reading'])
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [userId, setUserId] = useState<string | undefined>(undefined)
  const [successNote, setSuccessNote] = useState<string>(
    'Your day is ready to flow around salah.'
  )
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const toggleFocus = (item: string) => {
    setFocusAreas((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    )
  }

  const resolvedName = (name.trim() || email.split('@')[0] || 'Friend').trim()

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!name.trim()) {
      setError('Please enter your name to personalize your flow.')
      return
    }
    setMode('step2')
  }

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const trimmedEmail = email.trim()
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setError('Password should be at least 6 characters.')
      return
    }

    if (!supabase) {
      setMode('success')
      return
    }

    setLoading(true)
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            display_name: resolvedName,
            focus_areas: focusAreas,
          },
        },
      })

      if (signUpError) {
        setError(signUpError.message)
        return
      }

      if (data.user) {
        setUserId(data.user.id)
        if (data.session) {
          await upsertUserProfile(data.user.id, resolvedName, focusAreas)
          setSuccessNote('Your day is ready to flow around salah.')
        } else {
          setSuccessNote(
            'Account created! Check your inbox to confirm your email, or continue exploring your day.'
          )
        }
      }
      setMode('success')
    } catch {
      setError('Could not reach authentication server. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const trimmedEmail = email.trim()
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter your account email.')
      return
    }
    if (password.length < 4) {
      setError('Please enter your password.')
      return
    }

    if (!supabase) {
      setMode('success')
      return
    }

    setLoading(true)
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      })

      if (signInError) {
        setError(signInError.message)
        return
      }

      if (data.user) {
        setUserId(data.user.id)
        const metaName = data.user.user_metadata?.display_name as string | undefined
        if (metaName && !name.trim()) {
          setName(metaName)
        }
      }
      setSuccessNote('Welcome back — your day is ready to flow around salah.')
      setMode('success')
    } catch {
      setError('Could not sign in right now. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleGoogleContinue = async () => {
    setError(null)
    if (!supabase) {
      if (!name.trim()) setName('Amina')
      if (!email.trim()) setEmail('amina08@gmail.com')
      setMode('success')
      return
    }

    setLoading(true)
    try {
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/#home`,
        },
      })
      if (oauthError) {
        setError(
          oauthError.message.includes('provider')
            ? 'Google sign-in is not enabled in Supabase Auth yet — use email & password above.'
            : oauthError.message
        )
      }
    } catch {
      setError('Google sign-in could not start. Please use email & password.')
    } finally {
      setLoading(false)
    }
  }

  const handleFinish = () => {
    onComplete({
      id: userId,
      name: resolvedName,
      email: email.trim() || 'amina08@gmail.com',
      focusAreas,
    })
  }

  return (
    <div
      className="auth-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="DeenFlow authentication"
    >
      <div className="auth-modal-backdrop" onClick={onClose} />

      <div className="auth-modal-card">
        {/* Top bar */}
        <div className="auth-modal-top">
          {mode === 'step2' ? (
            <button
              type="button"
              className="auth-icon-btn"
              onClick={() => {
                setError(null)
                setMode('step1')
              }}
              aria-label="Back to step 1"
            >
              <ArrowLeft size={18} strokeWidth={2.2} />
            </button>
          ) : (
            <div className="auth-mini-logo">
              <DeenflowLogo size={20} />
            </div>
          )}

          <button
            type="button"
            className="auth-icon-btn"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={18} strokeWidth={2.2} />
          </button>
        </div>

        {/* STEP 1 OF 2 */}
        {mode === 'step1' && (
          <form onSubmit={handleStep1Next} className="auth-modal-body">
            <h2 className="auth-heading">Let&apos;s set up your flow</h2>
            <p className="auth-subheading">Step 1 of 2 · What fills your days?</p>

            <label className="auth-label" htmlFor="auth-name">
              Your name
            </label>
            <input
              id="auth-name"
              type="text"
              className="auth-input"
              placeholder="Amina Rahman"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
            />

            <p className="auth-label" style={{ marginTop: 18 }}>
              Balance faith with
            </p>
            <div className="auth-chip-grid" role="group" aria-label="Focus areas">
              {FOCUS_OPTIONS.map((option) => {
                const selected = focusAreas.includes(option)
                return (
                  <button
                    key={option}
                    type="button"
                    className={`auth-chip ${selected ? 'selected' : ''}`}
                    onClick={() => toggleFocus(option)}
                    aria-pressed={selected}
                  >
                    {option}
                  </button>
                )
              })}
            </div>

            {error && <p className="auth-error">{error}</p>}

            <button
              type="submit"
              className="btn-lime-full"
              style={{ height: 50, marginTop: 20 }}
            >
              Next
            </button>

            <button
              type="button"
              className="btn-text-subtle"
              style={{ marginTop: 10 }}
              onClick={() => {
                setError(null)
                setMode('signin')
              }}
            >
              I already have an account
            </button>
          </form>
        )}

        {/* STEP 2 OF 2 */}
        {mode === 'step2' && (
          <form onSubmit={handleCreateAccount} className="auth-modal-body">
            <h2 className="auth-heading">Create your account</h2>
            <p className="auth-subheading">Step 2 of 2 · Save your plan</p>

            <label className="auth-label" htmlFor="auth-email">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              className="auth-input"
              placeholder="amina08@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
            />

            <label className="auth-label" htmlFor="auth-password" style={{ marginTop: 14 }}>
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              className="auth-input"
              placeholder="••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            {error && <p className="auth-error">{error}</p>}

            <button
              type="submit"
              className="btn-lime-full"
              style={{ height: 50, marginTop: 18 }}
              disabled={loading}
            >
              {loading ? 'Creating account...' : 'Create account'}
            </button>

            <div className="auth-divider">
              <span>or</span>
            </div>

            <button
              type="button"
              className="auth-google-btn"
              onClick={handleGoogleContinue}
              disabled={loading}
            >
              <GoogleGIcon />
              <span>Continue with Google</span>
            </button>

            <button
              type="button"
              className="btn-text-subtle"
              style={{ marginTop: 12 }}
              onClick={() => {
                setError(null)
                setMode('signin')
              }}
            >
              I already have an account
            </button>
          </form>
        )}

        {/* SIGN IN */}
        {mode === 'signin' && (
          <form onSubmit={handleSignIn} className="auth-modal-body">
            <h2 className="auth-heading">Welcome back</h2>
            <p className="auth-subheading">Sign in to continue your daily flow</p>

            <label className="auth-label" htmlFor="signin-email">
              Email
            </label>
            <input
              id="signin-email"
              type="email"
              className="auth-input"
              placeholder="amina08@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoFocus
            />

            <label className="auth-label" htmlFor="signin-password" style={{ marginTop: 14 }}>
              Password
            </label>
            <input
              id="signin-password"
              type="password"
              className="auth-input"
              placeholder="••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            {error && <p className="auth-error">{error}</p>}

            <button
              type="submit"
              className="btn-lime-full"
              style={{ height: 50, marginTop: 18 }}
              disabled={loading}
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>

            <div className="auth-divider">
              <span>or</span>
            </div>

            <button
              type="button"
              className="auth-google-btn"
              onClick={handleGoogleContinue}
              disabled={loading}
            >
              <GoogleGIcon />
              <span>Continue with Google</span>
            </button>

            <button
              type="button"
              className="btn-text-subtle"
              style={{ marginTop: 12 }}
              onClick={() => {
                setError(null)
                setMode('step1')
              }}
            >
              New to DeenFlow? Get started
            </button>
          </form>
        )}

        {/* SUCCESS SCREEN */}
        {mode === 'success' && (
          <div className="auth-success-body">
            <div className="auth-success-check">
              <Check size={28} strokeWidth={2.8} />
            </div>
            <h2 className="auth-heading" style={{ textAlign: 'center', marginTop: 18 }}>
              Assalamu Alaikum, {resolvedName}
            </h2>
            <p className="auth-subheading" style={{ textAlign: 'center', marginBottom: 24 }}>
              {successNote}
            </p>
            <button
              type="button"
              className="btn-lime-full"
              style={{ height: 50 }}
              onClick={handleFinish}
            >
              Continue
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
