import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import Logo from './Logo';

interface SplashScreenProps {
  onComplete: () => void;
}

const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  useEffect(() => {
    const timer = setTimeout(onComplete, 2000); // Reduced from 3+ seconds to 2 seconds
    return () => clearTimeout(timer);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 bg-gradient-to-br from-purple-900 via-purple-800 to-purple-700 flex items-center justify-center z-50"
    >
      <div className="text-center">
        {/* Logo */}
        <div className="mb-6 flex justify-center">
          <Logo size="xl" />
        </div>

        {/* App Name */}
        <div className="text-white mb-6">
          <h1 className="text-4xl font-bold mb-2">Music Request</h1>
          <p className="text-purple-200 text-lg">Your music, your way</p>
        </div>

        {/* Simple loading spinner */}
        <div className="flex justify-center">
          <motion.div
            className="w-8 h-8 border-2 border-white border-t-transparent rounded-full"
            animate={{ rotate: 360 }}
            transition={{
              duration: 1,
              repeat: Infinity,
              ease: "linear"
            }}
          />
        </div>
      </div>
    </motion.div>
  );
};

export default SplashScreen;
