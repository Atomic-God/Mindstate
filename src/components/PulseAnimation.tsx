import React from 'react';

interface PulseAnimationProps {
  size?: 'sm' | 'md' | 'lg';
  color?: 'primary' | 'secondary' | 'success' | 'warning' | 'error';
  duration?: number;
}

const PulseAnimation: React.FC<PulseAnimationProps> = ({
  size = 'md',
  color = 'primary',
  duration = 2000,
}) => {
  const sizeClasses = {
    sm: 'w-2 h-2',
    md: 'w-3 h-3',
    lg: 'w-4 h-4',
  };

  const colorClasses = {
    primary: 'bg-therapeutic-500',
    secondary: 'bg-deep-obsidian-400',
    success: 'bg-green-500',
    warning: 'bg-yellow-500',
    error: 'bg-red-500',
  };

  return (
    <div className="relative flex items-center">
      <div
        className={`${sizeClasses[size]} ${colorClasses[color]} rounded-full animate-pulse`}
        style={{
          animationDuration: `${duration}ms`,
        }}
      />
      <div
        className={`absolute ${sizeClasses[size]} ${colorClasses[color]} rounded-full animate-ping opacity-75`}
        style={{
          animationDuration: `${duration}ms`,
        }}
      />
    </div>
  );
};

export default PulseAnimation;
