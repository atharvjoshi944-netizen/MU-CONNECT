import React from 'react';

interface LogoProps {
  className?: string;
  showText?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const Logo: React.FC<LogoProps> = ({
  className = '',
  showText = true,
  size = 'md'
}) => {
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12'
  };

  const textSizeClasses = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-2xl'
  };

  return (
    <div className={`flex items-center space-x-2 ${className}`}>
      {/* Logo Icon */}
      <div className={`${sizeClasses[size]} relative`}>
        <svg
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
        >
          {/* Outer circle with gradient */}
          <circle
            cx="20"
            cy="20"
            r="18"
            fill="url(#logoGradient)"
            stroke="url(#logoStroke)"
            strokeWidth="2"
          />

          {/* Inner connection nodes */}
          <circle cx="15" cy="15" r="3" fill="white" />
          <circle cx="25" cy="15" r="3" fill="white" />
          <circle cx="20" cy="25" r="3" fill="white" />

          {/* Connection lines */}
          <line
            x1="15"
            y1="15"
            x2="25"
            y2="15"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1="15"
            y1="15"
            x2="20"
            y2="25"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1="25"
            y1="15"
            x2="20"
            y2="25"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Center learning icon */}
          <path
            d="M18 22 L20 20 L22 22 L20 24 Z"
            fill="white"
          />

          {/* Gradients */}
          <defs>
            <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#000000" />
              <stop offset="100%" stopColor="#333333" />
            </linearGradient>
            <linearGradient id="logoStroke" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1a1a1a" />
              <stop offset="100%" stopColor="#555555" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Logo Text */}
      {showText && (
        <span className={`${textSizeClasses[size]} font-bold text-black`}>
          MuConnect
        </span>
      )}
    </div>
  );
};

export default Logo;