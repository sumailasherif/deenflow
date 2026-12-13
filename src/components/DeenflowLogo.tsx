import React from 'react'

export type LogoVariant = 'auto' | 'dark' | 'light'

interface LogoProps {
  size?: number
  showWordmark?: boolean
  variant?: LogoVariant
  className?: string
}

export const DeenflowMark: React.FC<{
  size?: number
  variant?: LogoVariant
  className?: string
}> = ({ size = 44, variant = 'auto', className = '' }) => {
  const markColor =
    variant === 'dark'
      ? '#DAF037'
      : variant === 'light'
        ? '#064E3B'
        : 'var(--brand-mark-color)'

  return (
    <span
      role="img"
      aria-label="Deenflow"
      className={`deenflow-mark-mask ${className}`.trim()}
      style={{
        width: size,
        height: size,
        display: 'inline-block',
        flexShrink: 0,
        backgroundColor: markColor,
        WebkitMaskImage: "url('/deenflow-mark.png')",
        maskImage: "url('/deenflow-mark.png')",
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: 'center',
        maskPosition: 'center',
        WebkitMaskSize: 'contain',
        maskSize: 'contain',
      }}
    />
  )
}

export const DeenflowLogo: React.FC<LogoProps> = ({
  size = 64,
  showWordmark = true,
  variant = 'auto',
  className = '',
}) => {
  if (!showWordmark) {
    return <DeenflowMark size={size} variant={variant} className={className} />
  }

  const wordmarkColor =
    variant === 'dark'
      ? '#FFFFFF'
      : variant === 'light'
        ? '#04231B'
        : 'var(--brand-wordmark-color)'

  const markSize = Math.round(size * 0.88)
  const fontSize = Math.round(size * 0.56)

  return (
    <span
      className={`deenflow-logo-lockup ${className}`.trim()}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: Math.max(8, Math.round(size * 0.2)),
        lineHeight: 1,
        userSelect: 'none',
      }}
    >
      <DeenflowMark size={markSize} variant={variant} />
      <span
        style={{
          fontFamily: 'var(--font-sans)',
          fontSize,
          fontWeight: 800,
          letterSpacing: '-0.03em',
          color: wordmarkColor,
          lineHeight: 1,
        }}
      >
        Deenflow
      </span>
    </span>
  )
}
