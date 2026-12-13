import React from 'react'
import { Download, Share, PlusSquare, X } from 'lucide-react'

interface PwaInstallBannerProps {
  visible: boolean
  isIos: boolean
  canPromptNatively: boolean
  showGuide: boolean
  onInstall: () => void
  onDismiss: () => void
}

export const PwaInstallBanner: React.FC<PwaInstallBannerProps> = ({
  visible,
  isIos,
  canPromptNatively,
  showGuide,
  onInstall,
  onDismiss,
}) => {
  if (!visible) return null

  return (
    <aside
      className="pwa-install-banner"
      role="dialog"
      aria-label="Install DeenFlow app"
    >
      <div className="pwa-banner-top">
        <img
          src="/icon-192.png"
          alt="Deenflow"
          className="pwa-banner-icon"
          width={46}
          height={46}
        />
        <div className="pwa-banner-copy">
          <strong>Install DeenFlow</strong>
          <span>
            {showGuide
              ? isIos
                ? 'Add to your iPhone Home Screen in 2 taps'
                : 'Install from your browser menu for instant access'
              : 'Get faster launches, offline access & daily prayer flow'}
          </span>
        </div>
        <button
          type="button"
          className="pwa-banner-close"
          onClick={onDismiss}
          aria-label="Dismiss install prompt"
        >
          <X size={16} />
        </button>
      </div>

      {showGuide ? (
        <div className="pwa-guide-steps">
          {isIos ? (
            <>
              <div className="pwa-guide-step">
                <Share size={15} />
                <span>
                  1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar
                </span>
              </div>
              <div className="pwa-guide-step">
                <PlusSquare size={15} />
                <span>
                  2. Scroll down and tap <strong>Add to Home Screen</strong>
                </span>
              </div>
            </>
          ) : (
            <div className="pwa-guide-step">
              <Download size={15} />
              <span>
                Open your browser menu (<strong>⋮</strong> or <strong>Install icon</strong> in the address bar) and choose <strong>Install DeenFlow</strong>.
              </span>
            </div>
          )}
          <button
            type="button"
            className="pwa-later-btn"
            style={{ width: '100%', marginTop: 4 }}
            onClick={onDismiss}
          >
            Got it
          </button>
        </div>
      ) : (
        <div className="pwa-banner-actions">
          <button
            type="button"
            className="pwa-later-btn"
            onClick={onDismiss}
          >
            Later
          </button>
          <button
            type="button"
            className="pwa-install-btn"
            onClick={onInstall}
          >
            <Download size={15} strokeWidth={2.3} />
            <span>{canPromptNatively ? 'Install app' : 'Add to Home'}</span>
          </button>
        </div>
      )}
    </aside>
  )
}
