import React from 'react'

export interface DeenflowIconProps {
  size?: number
  strokeWidth?: number
  filled?: boolean
  className?: string
}

/**
 * Home icon — subtle arched doorway silhouette that nods to DeenFlow's mihrab mark
 * without feeling generic or over-decorated.
 */
export const HomeArchIcon: React.FC<DeenflowIconProps> = ({
  size = 20,
  strokeWidth = 1.85,
  filled = false,
  className,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {filled ? (
      <>
        <path
          d="M12 3.2L4.2 9.4C3.75 9.76 3.5 10.3 3.5 10.88V19.1C3.5 20.15 4.35 21 5.4 21H9.25V15.4C9.25 13.85 10.48 12.6 12 12.6C13.52 12.6 14.75 13.85 14.75 15.4V21H18.6C19.65 21 20.5 20.15 20.5 19.1V10.88C20.5 10.3 20.25 9.76 19.8 9.4L12 3.2Z"
          fill="currentColor"
        />
      </>
    ) : (
      <>
        <path
          d="M4 10.5L12 4L20 10.5V19C20 19.83 19.33 20.5 18.5 20.5H5.5C4.67 20.5 4 19.83 4 19V10.5Z"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M9.5 20.5V15.5C9.5 14.12 10.62 13 12 13C13.38 13 14.5 14.12 14.5 15.5V20.5"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    )}
  </svg>
)

/**
 * Schedule icon — architectural calendar frame with a single prayer-anchor mark.
 */
export const ScheduleIcon: React.FC<DeenflowIconProps> = ({
  size = 20,
  strokeWidth = 1.85,
  filled = false,
  className,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {filled ? (
      <>
        <path
          d="M7.5 3V5.5M16.5 3V5.5"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M5.75 5.25C4.51 5.25 3.5 6.26 3.5 7.5V18.25C3.5 19.49 4.51 20.5 5.75 20.5H18.25C19.49 20.5 20.5 19.49 20.5 18.25V7.5C20.5 6.26 19.49 5.25 18.25 5.25H5.75ZM5.5 10.25H18.5V18C18.5 18.28 18.28 18.5 18 18.5H6C5.72 18.5 5.5 18.28 5.5 18V10.25Z"
          fill="currentColor"
        />
        <rect x="7.75" y="12.5" width="4.5" height="2" rx="1" fill="currentColor" />
        <rect x="7.75" y="15.5" width="8.5" height="1.75" rx="0.875" fill="currentColor" opacity="0.55" />
      </>
    ) : (
      <>
        <rect
          x="3.75"
          y="5.25"
          width="16.5"
          height="15"
          rx="3"
          stroke="currentColor"
          strokeWidth={strokeWidth}
        />
        <path
          d="M8 3.25V6.25M16 3.25V6.25M3.75 9.75H20.25"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        <path
          d="M8 13.75H12M8 16.75H15.5"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      </>
    )}
  </svg>
)

/**
 * Qur'an icon — open Mushaf with crisp spine and subtle ribbon bookmark.
 */
export const QuranIcon: React.FC<DeenflowIconProps> = ({
  size = 20,
  strokeWidth = 1.85,
  filled = false,
  className,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {filled ? (
      <>
        <path
          d="M3.5 6.4C3.5 5.35 4.35 4.5 5.4 4.5H8.5C10.1 4.5 11.4 5.45 11.8 6.85V19.25C11.15 18.45 10.1 17.95 8.85 17.95H5.2C4.26 17.95 3.5 17.19 3.5 16.25V6.4Z"
          fill="currentColor"
        />
        <path
          d="M20.5 6.4C20.5 5.35 19.65 4.5 18.6 4.5H15.5C13.9 4.5 12.6 5.45 12.2 6.85V19.25C12.85 18.45 13.9 17.95 15.15 17.95H18.8C19.74 17.95 20.5 17.19 20.5 16.25V6.4Z"
          fill="currentColor"
        />
      </>
    ) : (
      <>
        <path
          d="M12 6.75C10.95 5.4 9.35 4.75 7.25 4.75H5C4.31 4.75 3.75 5.31 3.75 6V16.75C3.75 17.44 4.31 18 5 18H7.5C9.45 18 11 18.65 12 19.75C13 18.65 14.55 18 16.5 18H19C19.69 18 20.25 17.44 20.25 16.75V6C20.25 5.31 19.69 4.75 19 4.75H16.75C14.65 4.75 13.05 5.4 12 6.75Z"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12 6.75V19.5"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      </>
    )}
  </svg>
)

/**
 * Ramadan icon — balanced geometric crescent with clean optical weight.
 */
export const CrescentIcon: React.FC<DeenflowIconProps> = ({
  size = 20,
  strokeWidth = 1.85,
  filled = false,
  className,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {filled ? (
      <path
        d="M19.5 14.4A7.75 7.75 0 0 1 9.6 4.5a7.75 7.75 0 1 0 9.9 9.9Z"
        fill="currentColor"
      />
    ) : (
      <path
        d="M19.5 14.4A7.75 7.75 0 0 1 9.6 4.5a7.75 7.75 0 1 0 9.9 9.9Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    )}
  </svg>
)

/**
 * Guide / Planning Companion icon — replaces generic AI sparkles with a calm,
 * purposeful compass/dialogue mark that fits a faith-grounded daily planner.
 */
export const GuideCompassIcon: React.FC<DeenflowIconProps> = ({
  size = 20,
  strokeWidth = 1.85,
  filled = false,
  className,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {filled ? (
      <>
        <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.18" />
        <circle
          cx="12"
          cy="12"
          r="8.75"
          stroke="currentColor"
          strokeWidth={strokeWidth}
        />
        <path
          d="M15.4 8.6L13.65 13.65L8.6 15.4L10.35 10.35L15.4 8.6Z"
          fill="currentColor"
        />
      </>
    ) : (
      <>
        <circle
          cx="12"
          cy="12"
          r="8.75"
          stroke="currentColor"
          strokeWidth={strokeWidth}
        />
        <path
          d="M15.3 8.7L13.55 13.55L8.7 15.3L10.45 10.45L15.3 8.7Z"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
        <circle cx="12" cy="12" r="1" fill="currentColor" />
      </>
    )}
  </svg>
)

/**
 * Minimal dialogue icon for the floating planning companion button —
 * calm, tactile, zero sparkles.
 */
export const CompanionChatIcon: React.FC<DeenflowIconProps> = ({
  size = 22,
  strokeWidth = 1.9,
  className,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M5.5 6.75C5.5 5.51 6.51 4.5 7.75 4.5H16.25C17.49 4.5 18.5 5.51 18.5 6.75V14.25C18.5 15.49 17.49 16.5 16.25 16.5H10.6L6.6 19.35C6.11 19.7 5.5 19.35 5.5 18.75V6.75Z"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinejoin="round"
    />
    <path
      d="M9 9.5H15M9 12.75H12.75"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
    />
  </svg>
)
