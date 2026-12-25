import React from 'react';

interface DecorProps {
  className?: string;
}

export const SparkleStar: React.FC<DecorProps & { color?: string }> = ({
  className = 'w-6 h-6',
  color = '#082B55',
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M16 1C16.9 9.5 22.5 15.1 31 16C22.5 16.9 16.9 22.5 16 31C15.1 22.5 9.5 16.9 1 16C9.5 15.1 15.1 9.5 16 1Z"
      fill={color}
    />
  </svg>
);

export const DrawnHeart: React.FC<DecorProps & { color?: string }> = ({
  className = 'w-10 h-10',
  color = '#082B55',
}) => (
  <svg
    viewBox="0 0 64 56"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M31.8 49.6C31.8 49.6 8.5 34.4 8.5 18.8C8.5 11.4 14.3 6.5 20.6 6.5C25.3 6.5 29.4 9.5 31.8 14.1C34.2 9.5 38.3 6.5 43 6.5C49.3 6.5 55.1 11.4 55.1 18.8C55.1 34.4 31.8 49.6 31.8 49.6Z"
      stroke={color}
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M27.5 16.5C29.8 18.6 30.8 21.8 31.8 25.4C33 21.5 34.6 18.2 37.3 15.9"
      stroke={color}
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      opacity="0.7"
    />
  </svg>
);

export const SplashMarks: React.FC<DecorProps & { color?: string }> = ({
  className = 'w-10 h-8',
  color = '#082B55',
}) => (
  <svg
    viewBox="0 0 56 40"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M8 29C7 22 6 15 11 10"
      stroke={color}
      strokeWidth="4.2"
      strokeLinecap="round"
    />
    <path
      d="M22 30C24 21 28 11 35 6"
      stroke={color}
      strokeWidth="4.2"
      strokeLinecap="round"
    />
    <path
      d="M36 32C41 29 46 25 50 22"
      stroke={color}
      strokeWidth="4.2"
      strokeLinecap="round"
    />
  </svg>
);

export const CurvedUnderline: React.FC<DecorProps & { color?: string }> = ({
  className = 'w-44 h-6',
  color = '#064A91',
}) => (
  <svg
    viewBox="0 0 220 26"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M4 18C62 5 148 3 216 11"
      stroke={color}
      strokeWidth="4.5"
      strokeLinecap="round"
    />
    <path
      d="M28 22C78 13 136 10 190 14"
      stroke="#75A9E8"
      strokeWidth="2.5"
      strokeLinecap="round"
      opacity="0.75"
    />
  </svg>
);

export const HeroWaveTopRight: React.FC<DecorProps> = ({ className = '' }) => (
  <svg
    viewBox="0 0 540 360"
    fill="none"
    preserveAspectRatio="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M150 0C178 96 246 138 352 146C438 152 486 198 540 286V0H150Z"
      fill="#75A9E8"
      fillOpacity="0.48"
    />
    <path
      d="M225 0C210 82 282 118 378 124C466 130 502 184 540 250V0H225Z"
      fill="#064A91"
      fillOpacity="0.92"
    />
    <path
      d="M108 0C128 112 206 168 320 176C420 183 478 232 540 330"
      stroke="#FFFFFF"
      strokeWidth="2.2"
      strokeOpacity="0.82"
      fill="none"
    />
    <path
      d="M196 0C205 90 278 132 372 138C454 143 498 192 540 264"
      stroke="#DCEBFF"
      strokeWidth="1.6"
      strokeOpacity="0.65"
      fill="none"
    />
  </svg>
);

export const HeroWaveBottomLeft: React.FC<DecorProps> = ({ className = '' }) => (
  <svg
    viewBox="0 0 460 280"
    fill="none"
    preserveAspectRatio="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M0 32C78 124 146 172 252 184C346 194 402 226 446 280H0V32Z"
      fill="#75A9E8"
      fillOpacity="0.34"
    />
    <path
      d="M0 112C64 176 128 206 218 214C294 221 344 244 378 280H0V112Z"
      fill="#064A91"
      fillOpacity="0.92"
    />
    <path
      d="M0 84C72 152 150 188 242 198C324 206 376 232 420 280"
      stroke="#FFFFFF"
      strokeWidth="2.2"
      strokeOpacity="0.82"
      fill="none"
    />
  </svg>
);

export const CornerWaveBottomRight: React.FC<DecorProps> = ({ className = '' }) => (
  <svg
    viewBox="0 0 380 220"
    fill="none"
    preserveAspectRatio="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M380 24C284 48 228 118 178 158C128 198 76 212 0 220H380V24Z"
      fill="#75A9E8"
      fillOpacity="0.45"
    />
    <path
      d="M380 68C304 88 250 138 204 176C162 210 116 218 68 220H380V68Z"
      fill="#064A91"
      fillOpacity="0.94"
    />
    <path
      d="M380 48C294 74 238 128 188 168C144 203 94 214 34 220"
      stroke="#FFFFFF"
      strokeWidth="2"
      strokeOpacity="0.8"
      fill="none"
    />
  </svg>
);

export const CornerWaveBottomLeft: React.FC<DecorProps> = ({ className = '' }) => (
  <svg
    viewBox="0 0 340 160"
    fill="none"
    preserveAspectRatio="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M0 18C90 36 164 82 232 124C272 148 308 156 340 160H0V18Z"
      fill="#75A9E8"
      fillOpacity="0.52"
    />
    <path
      d="M0 68C68 84 126 118 178 148C194 156 208 158 224 160H0V68Z"
      fill="#064A91"
      fillOpacity="0.92"
    />
    <path
      d="M0 52C76 70 138 106 198 142C222 156 244 158 264 160"
      stroke="#FFFFFF"
      strokeWidth="1.8"
      strokeOpacity="0.78"
      fill="none"
    />
  </svg>
);
