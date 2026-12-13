import React from 'react'
import { Download, LogOut, Moon, RotateCcw, Sun } from 'lucide-react'
import type { AppTheme } from '../hooks/useTheme'
import {
  CrescentIcon,
  DeenflowIconProps,
  HomeArchIcon,
  IslamicAgentIcon,
  QuranIcon,
  ScheduleIcon,
} from './DeenflowIcons'
import { DeenflowLogo, DeenflowMark } from './DeenflowLogo'
import { NavTab } from '../types'

interface ResponsiveNavProps {
  activeTab: NavTab
  aiOpen: boolean
  isSignedIn: boolean
  theme: AppTheme
  onToggleTheme: () => void
  showInstallAction?: boolean
  onInstallApp?: () => void
  onSelect: (tab: NavTab) => void
  onToggleAi: () => void
  onOpenWelcome: () => void
  onResetDemo: () => void
  onSignOut: () => void
}

const NAV_ITEMS: {
  id: NavTab
  label: string
  shortcut: string
  Icon: React.FC<DeenflowIconProps>
}[] = [
  { id: 'home', label: 'Home', shortcut: '1', Icon: HomeArchIcon },
  { id: 'schedule', label: 'Schedule', shortcut: '2', Icon: ScheduleIcon },
  { id: 'reflect', label: "Qur'an", shortcut: '3', Icon: QuranIcon },
  { id: 'ramadan', label: 'Ramadan', shortcut: '4', Icon: CrescentIcon },
]

export const ResponsiveNav: React.FC<ResponsiveNavProps> = ({
  activeTab,
  aiOpen,
  isSignedIn,
  theme,
  onToggleTheme,
  showInstallAction,
  onInstallApp,
  onSelect,
  onToggleAi,
  onOpenWelcome,
  onResetDemo,
  onSignOut,
}) => (
  <>
    {/* LARGE DEVICES (>= 992px, Bootstrap lg+): Full Left Sidebar */}
    <aside
      className="desktop-sidebar d-none d-lg-flex flex-column justify-content-between"
      aria-label="Desktop navigation"
    >
      <div>
        <button
          type="button"
          className="sidebar-brand-btn"
          onClick={onOpenWelcome}
          title="View Welcome screen"
        >
          <DeenflowLogo size={34} />
        </button>

        <nav className="sidebar-nav d-flex flex-column gap-2 mt-4">
          {NAV_ITEMS.map(({ id, label, shortcut, Icon }) => {
            const isActive = activeTab === id
            return (
              <button
                key={id}
                type="button"
                className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => onSelect(id)}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="d-flex align-items-center gap-3">
                  <Icon size={19} strokeWidth={1.85} filled={isActive} />
                  <span>{label}</span>
                </span>
                <kbd className="nav-kbd">{shortcut}</kbd>
              </button>
            )
          })}
        </nav>
      </div>

      <div className="d-flex flex-column gap-2">
        <button
          type="button"
          className={`sidebar-ai-btn ${aiOpen ? 'active' : ''}`}
          onClick={onToggleAi}
        >
          <IslamicAgentIcon size={18} strokeWidth={1.85} />
          <span>DeenFlow AI</span>
        </button>

        <button
          type="button"
          className="sidebar-reset-btn"
          onClick={onToggleTheme}
          aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
        >
          {theme === 'light' ? <Moon size={14} /> : <Sun size={14} />}
          <span>{theme === 'light' ? 'Dark mode' : 'Light mode'}</span>
        </button>

        {showInstallAction && onInstallApp && (
          <button
            type="button"
            className="sidebar-reset-btn"
            onClick={onInstallApp}
          >
            <Download size={14} />
            <span>Install app</span>
          </button>
        )}

        {isSignedIn ? (
          <button
            type="button"
            className="sidebar-reset-btn"
            onClick={onSignOut}
          >
            <LogOut size={14} />
            <span>Sign out</span>
          </button>
        ) : (
          <button
            type="button"
            className="sidebar-reset-btn"
            onClick={onResetDemo}
          >
            <RotateCcw size={14} />
            <span>Reset demo data</span>
          </button>
        )}
      </div>
    </aside>

    {/* MEDIUM DEVICES (768px–991px, Bootstrap md): Compact Left Icon Rail */}
    <aside
      className="tablet-rail d-none d-md-flex d-lg-none flex-column align-items-center justify-content-between"
      aria-label="Tablet navigation"
    >
      <div className="d-flex flex-column align-items-center gap-3 w-100">
        <button
          type="button"
          className="header-badge"
          onClick={onOpenWelcome}
          title="View Welcome screen"
          aria-label="Open welcome screen"
        >
          <DeenflowMark size={26} />
        </button>

        <nav className="d-flex flex-column align-items-center gap-2 w-100 mt-2">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id
            return (
              <button
                key={id}
                type="button"
                className={`rail-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => onSelect(id)}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={21} strokeWidth={1.85} filled={isActive} />
                <span>{label}</span>
              </button>
            )
          })}
        </nav>
      </div>

      <button
        type="button"
        className={`rail-ai-btn ${aiOpen ? 'active' : ''}`}
        onClick={onToggleAi}
        aria-label="Toggle DeenFlow AI"
        title="DeenFlow AI"
      >
        <IslamicAgentIcon size={20} strokeWidth={1.85} />
      </button>
    </aside>

    {/* SMALL DEVICES (< 768px, Bootstrap xs/sm): Bottom Tab Bar */}
    <nav className="bottom-nav d-grid d-md-none" aria-label="Mobile navigation">
      {NAV_ITEMS.map(({ id, label, Icon }) => {
        const isActive = activeTab === id
        return (
          <button
            key={id}
            type="button"
            className={`nav-item ${isActive ? 'active' : ''}`}
            onClick={() => onSelect(id)}
            aria-current={isActive ? 'page' : undefined}
          >
            <Icon size={21} strokeWidth={isActive ? 2.3 : 1.8} />
            <span>{label}</span>
          </button>
        )
      })}
    </nav>
  </>
)
