import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  animated?: boolean;
  onClick?: () => void;
}

const Logo: React.FC<LogoProps> = ({
  size = 'md',
  className = '',
  animated = false,
  onClick
}) => {
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12', 
    lg: 'w-16 h-16',
    xl: 'w-24 h-24'
  };

  return (
    <div 
      className={`${sizeClasses[size]} ${className} ${onClick ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`}
      onClick={onClick}
    >
      <img 
        src="/logo.png" 
        alt="Music Request Logo" 
        className={`${sizeClasses[size]} ${animated ? 'animate-pulse' : ''}`}
        style={{ objectFit: 'contain' }}
      />
    </div>
  );
};

export default Logo;
