import React from 'react';

/** Official-style tilted square Roblox brand logo */
export const RobloxLogoMark: React.FC<{ className?: string }> = ({
  className = 'w-7 h-7',
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M7.84 2.5L29.5 8.16L23.84 29.82L2.18 24.16L7.84 2.5ZM13.62 12.88L12.46 17.34L16.92 18.5L18.08 14.04L13.62 12.88Z"
      fill="currentColor"
    />
  </svg>
);

/** Official-style Roblox wordmark + icon combo */
export const RobloxWordmark: React.FC<{ className?: string }> = ({
  className = 'h-6',
}) => (
  <div className={`inline-flex items-center gap-2 select-none ${className}`}>
    <RobloxLogoMark className="w-6 h-6 text-white shrink-0" />
    <span className="font-extrabold tracking-tight text-white text-[17px] leading-none">
      ROBLOXX
    </span>
  </div>
);

/** Official-style octagonal Robux coin icon */
export const RobuxIcon: React.FC<{ className?: string }> = ({
  className = 'w-5 h-5',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M12 2L20.66 7V17L12 22L3.34 17V7L12 2Z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M12 5.4L17.7 8.7V15.3L12 18.6L6.3 15.3V8.7L12 5.4Z"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <rect x="9.8" y="9.8" width="4.4" height="4.4" rx="0.6" fill="currentColor" />
  </svg>
);

/** Golden hexagonal Robux coin emblem for store headers & tiers */
export const GoldenRobuxIcon: React.FC<{ className?: string }> = ({
  className = 'w-6 h-6',
}) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M14 2L24.39 8V20L14 26L3.61 20V8L14 2Z"
      fill="url(#robuxGoldGrad)"
      stroke="#fde047"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M14 6.2L20.75 10.1V17.9L14 21.8L7.25 17.9V10.1L14 6.2Z"
      stroke="#78350f"
      strokeOpacity="0.45"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <rect
      x="11.2"
      y="11.2"
      width="5.6"
      height="5.6"
      rx="0.9"
      fill="#78350f"
      fillOpacity="0.85"
    />
    <defs>
      <linearGradient
        id="robuxGoldGrad"
        x1="4"
        y1="3"
        x2="24"
        y2="25"
        gradientUnits="userSpaceOnUse"
      >
        <stop stopColor="#fde047" />
        <stop offset="0.55" stopColor="#eab308" />
        <stop offset="1" stopColor="#ca8a04" />
      </linearGradient>
    </defs>
  </svg>
);

/** Roblox Premium hexagon P badge */
export const PremiumBadgeIcon: React.FC<{ className?: string }> = ({
  className = 'w-4 h-4',
}) => (
  <svg
    viewBox="0 0 20 20"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="Robloxx Premium"
  >
    <path
      d="M10 1.5L17.36 5.75V14.25L10 18.5L2.64 14.25V5.75L10 1.5Z"
      fill="#ffffff"
    />
    <path
      d="M7.5 14V6.2H10.6C12.1 6.2 13.1 7.05 13.1 8.45C13.1 9.85 12.1 10.7 10.6 10.7H9.15V14H7.5ZM9.15 9.3H10.4C11.1 9.3 11.5 8.95 11.5 8.45C11.5 7.95 11.1 7.6 10.4 7.6H9.15V9.3Z"
      fill="#111214"
    />
  </svg>
);

/** Procedural SVG mini avatar headshot thumbnail reflecting user's skin & shirt colors */
export const AvatarThumb: React.FC<{
  skinColor?: string;
  shirtColor?: string;
  size?: number;
  className?: string;
}> = ({
  skinColor = '#d4d4d8',
  shirtColor = '#27272a',
  size = 28,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`rounded-full bg-[#2b2d31] shrink-0 overflow-hidden ${className}`}
    aria-hidden="true"
  >
    <rect width="40" height="40" fill="#2b2d31" />
    {/* Torso shoulders */}
    <path
      d="M7 40C7 31.5 12.8 27 20 27C27.2 27 33 31.5 33 40H7Z"
      fill={shirtColor}
    />
    {/* Neck */}
    <rect x="17" y="23" width="6" height="5" fill={skinColor} />
    {/* Classic Roblox cylindrical/rounded blocky head */}
    <rect x="12" y="9" width="16" height="16" rx="4" fill={skinColor} />
    {/* Minimalist eyes + smile */}
    <circle cx="17" cy="16.5" r="1.3" fill="#18181b" />
    <circle cx="23" cy="16.5" r="1.3" fill="#18181b" />
    <path
      d="M17 20.5C18.4 21.8 21.6 21.8 23 20.5"
      stroke="#18181b"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);
