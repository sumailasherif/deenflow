import React from 'react'

interface LogoProps {
  size?: number
  showWordmark?: boolean
  className?: string
}

export const DeenflowMark: React.FC<{ size?: number; className?: string }> = ({
  size = 44,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="Deenflow logo mark"
  >
    {/* Mosque dome arch + upper flowing ribbon */}
    <path
      d="M42 46V39C42 29 51 22 61 13C71 22 80 29 80 39V46C80 51.5 76 55 70 55H29C20.5 55 13 60 8 68C10 53 20 46 33 46H70V39C70 33.5 66 29.5 61 25C56 29.5 52 33.5 52 39V46H42Z"
      fill="#DAF037"
    />
    {/* 4-point star inside dome */}
    <path
      d="M61 29.5C61.8 33.4 63.4 35 67.3 35.8C63.4 36.6 61.8 38.2 61 42.1C60.2 38.2 58.6 36.6 54.7 35.8C58.6 35 60.2 33.4 61 29.5Z"
      fill="#DAF037"
    />
    {/* Middle sweeping ribbon from right into U-turn on left */}
    <path
      d="M91 39C94.5 49 90 61 77 65C73 66.2 68.5 66.5 63 66.5H33C24 66.5 18 72.5 18 81.5C18 90.5 24 96.5 33 96.5H85C90 96.5 94 99 95.5 104C94 107.5 91.5 110.5 89 113C90 107 87 104.5 81 104.5H33C19.5 104.5 10 95 10 81.5C10 68 19.5 58.5 33 58.5H64C76.5 58.5 85 52 86.5 41.5L91 39Z"
      fill="#DAF037"
    />
    {/* Inner lower S-ribbon */}
    <path
      d="M35 76H77C91.5 76 101 84.5 101 98C101 103.5 98.5 109 94.5 113.5C96.5 106 94 99.5 87.5 96.5C85 95.3 81.8 94.8 77.5 94.8H35C29.8 94.8 26 91 26 85.4C26 79.8 29.8 76 35 76ZM35 84C33.8 84 33 84.6 33 85.4C33 86.2 33.8 86.8 35 86.8H77.5C84.5 86.8 90 89.2 93 93.5C92.2 87.5 86.8 84 77 84H35Z"
      fill="#DAF037"
    />
  </svg>
)

export const DeenflowLogo: React.FC<LogoProps> = ({
  size = 54,
  showWordmark = true,
  className = '',
}) => (
  <div
    className={className}
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: Math.round(size * 0.24),
    }}
  >
    <DeenflowMark size={size} />
    {showWordmark && (
      <span
        style={{
          fontSize: Math.round(size * 0.62),
          fontWeight: 800,
          letterSpacing: '-0.03em',
          color: '#FFFFFF',
          lineHeight: 1,
        }}
      >
        Deenflow
      </span>
    )}
  </div>
)
