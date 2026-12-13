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
  <img
    src="/deenflow-mark.png"
    alt="Deenflow"
    width={size}
    height={size}
    className={className}
    draggable={false}
    style={{
      width: size,
      height: size,
      objectFit: 'contain',
      display: 'block',
    }}
  />
)

export const DeenflowLogo: React.FC<LogoProps> = ({
  size = 64,
  showWordmark = true,
  className = '',
}) => {
  if (!showWordmark) {
    return <DeenflowMark size={size} className={className} />
  }

  return (
    <img
      src="/deenflow-logo-full.png"
      alt="Deenflow"
      className={className}
      draggable={false}
      style={{
        height: size,
        width: 'auto',
        maxWidth: '100%',
        objectFit: 'contain',
        display: 'block',
      }}
    />
  )
}
