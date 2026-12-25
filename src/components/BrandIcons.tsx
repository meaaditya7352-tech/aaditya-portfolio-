import React from 'react';
import { SkillSoftwareId } from '../types/portfolio';

export const SoftwareIcon: React.FC<{ id: SkillSoftwareId; className?: string }> = ({
  id,
  className = 'w-16 h-16',
}) => {
  switch (id) {
    case 'photoshop':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="30" fill="#001E36" />
          <circle cx="32" cy="32" r="28" fill="none" stroke="#31A8FF" strokeWidth="1.5" strokeOpacity="0.35" />
          <text
            x="32"
            y="40"
            textAnchor="middle"
            fill="#31A8FF"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="700"
            fontSize="24"
            letterSpacing="-0.5"
          >
            Ps
          </text>
        </svg>
      );

    case 'illustrator':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="30" fill="#330000" />
          <circle cx="32" cy="32" r="28" fill="none" stroke="#FF9A00" strokeWidth="1.5" strokeOpacity="0.35" />
          <text
            x="32"
            y="40"
            textAnchor="middle"
            fill="#FF9A00"
            fontFamily="Plus Jakarta Sans, sans-serif"
            fontWeight="700"
            fontSize="24"
            letterSpacing="-0.5"
          >
            Ai
          </text>
        </svg>
      );
  }
};

export const BehanceIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M9.6 11.2c.9-.5 1.4-1.3 1.4-2.4 0-2.1-1.6-3.1-4.1-3.1H1.5v12.6h5.7c2.7 0 4.5-1.3 4.5-3.7 0-1.6-.8-2.8-2.1-3.4ZM4.1 7.8h2.6c1.1 0 1.7.5 1.7 1.4 0 1-.7 1.4-1.8 1.4H4.1V7.8Zm2.8 8.3H4.1v-3.4h2.9c1.3 0 2 .6 2 1.7 0 1.2-.8 1.7-2.1 1.7ZM19.9 6.6h-5v1.5h5V6.6Zm-2.4 2.5c-2.7 0-4.6 1.9-4.6 4.7 0 2.9 1.8 4.7 4.7 4.7 2.1 0 3.6-1 4.2-2.7h-2.2c-.4.6-1 .9-1.9.9-1.3 0-2.2-.8-2.3-2.1h6.6c.1-.3.1-.7.1-1 0-2.7-1.7-4.5-4.6-4.5Zm-2.1 3.7c.2-1.2 1-1.9 2.1-1.9 1.2 0 2 .7 2.1 1.9h-4.2Z" />
  </svg>
);

export const DribbbleIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" />
    <path d="M8.5 3.1c4.5 5 6.8 10.6 7.8 17.6" />
    <path d="M2.6 11.4c5.9.1 11.4-1.1 15.8-4.8" />
    <path d="M21.2 14.3c-5.5-1.2-10.7.3-15.1 4.8" />
  </svg>
);
