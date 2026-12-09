import React from 'react';

interface DeenFlowLogoProps {
  size?: number;
  showWordmark?: boolean;
  showTagline?: boolean;
}

export const DeenFlowLogo: React.FC<DeenFlowLogoProps> = ({
  size = 36,
  showWordmark = true,
  showTagline = false,
}) => {
  return (
    <div className="brand-lockup">
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 104"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Deenflow logo mark"
      >
        {/* Mosque Dome Arch */}
        <path
          d="M31 40V31C31 20.5 41 14 50 6C59 14 69 20.5 69 31V40"
          stroke="#DDF43A"
          strokeWidth="9.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* 4-point star inside dome */}
        <path
          d="M50 20L52.6 26.8L59.4 29.4L52.6 32L50 38.8L47.4 32L40.6 29.4L47.4 26.8L50 20Z"
          fill="#DDF43A"
        />
        {/* Flowing ribbon path */}
        <path
          d="M12 52C17 44 25 40 36 40H65C78 40 86 46.5 86 55C86 63.5 78 70 65 70H32C20 70 13 76 13 84C13 92 20 98 32 98H67C77 98 83 100 86 104"
          stroke="#DDF43A"
          strokeWidth="9.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showWordmark && (
        <div>
          <div className="brand-wordmark">Deenflow</div>
          {showTagline && <div className="brand-tagline">Faith Meets Productivity</div>}
        </div>
      )}
    </div>
  );
};
