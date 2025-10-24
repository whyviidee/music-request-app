import React from 'react';
import { motion } from 'framer-motion';
import Logo from './Logo';

interface LogoAnimationProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  delay?: number;
}

const LogoAnimation: React.FC<LogoAnimationProps> = ({ 
  size = 'md', 
  className = '',
  delay = 0
}) => {
  return (
    <motion.div
      initial={{ scale: 0, rotate: -180 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ 
        duration: 0.8, 
        delay,
        ease: "easeOut",
        type: "spring",
        stiffness: 100
      }}
      className={className}
    >
      <Logo size={size} />
    </motion.div>
  );
};

export default LogoAnimation;
