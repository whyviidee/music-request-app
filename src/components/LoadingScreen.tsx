import React from 'react';
import { motion } from 'framer-motion';
import Logo from './Logo';

interface LoadingScreenProps {
  message?: string;
}

const LoadingScreen: React.FC<LoadingScreenProps> = ({ 
  message = "Loading your music experience..." 
}) => {
  return (
    <div className="fixed inset-0 bg-gradient-to-br from-purple-900 via-purple-800 to-purple-700 flex items-center justify-center z-50">
      <div className="text-center">
        {/* Logo */}
        <div className="mb-6 flex justify-center">
          <Logo size="xl" />
        </div>

        {/* Loading message */}
        <div className="text-white mb-6">
          <h2 className="text-2xl font-bold mb-2">Music Request</h2>
          <p className="text-purple-200 text-lg">{message}</p>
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
    </div>
  );
};

export default LoadingScreen;
