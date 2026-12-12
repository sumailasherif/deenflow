import React from 'react'
import { BookOpen, Calendar, Home, Moon, Sparkles } from 'lucide-react'
import { NavTab } from '../types'

interface BottomNavProps {
  activeTab: NavTab
  onSelect: (tab: NavTab) => void
}

const NAV_ITEMS: { id: NavTab; label: string; Icon: React.FC<{ size?: number; strokeWidth?: number }> }[] = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'schedule', label: 'Schedule', Icon: Calendar },
  { id: 'ai', label: 'AI', Icon: Sparkles },
  { id: 'reflect', label: 'Reflect', Icon: BookOpen },
  { id: 'ramadan', label: 'Ramadan', Icon: Moon },
]

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelect }) => (
  <nav className="bottom-nav" aria-label="Primary navigation">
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
)
