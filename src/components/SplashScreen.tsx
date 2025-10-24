import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import Logo from './Logo';

interface SplashScreenProps {
  onComplete: () => void;
}

const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [phase, setPhase] = useState<'logo' | 'text' | 'complete'>('logo');

  useEffect(() => {
    const timer1 = setTimeout(() => setPhase('text'), 1500);
    const timer2 = setTimeout(() => setPhase('complete'), 3000);
    
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, []);

  useEffect(() => {
    if (phase === 'complete') {
      const timer = setTimeout(onComplete, 500);
      return () => clearTimeout(timer);
    }
  }, [phase, onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
      className="fixed inset-0 bg-gradient-to-br from-purple-900 via-purple-800 to-purple-700 flex items-center justify-center z-50"
    >
      <div className="text-center">
        {/* Logo Animation */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="mb-8"
        >
          <Logo size="xl" animated={phase === 'logo'} />
        </motion.div>

        {/* App Name */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: phase === 'text' || phase === 'complete' ? 1 : 0, y: phase === 'text' || phase === 'complete' ? 0 : 20 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="text-white"
        >
          <h1 className="text-4xl font-bold mb-2">Music Request</h1>
          <p className="text-purple-200 text-lg">Your music, your way</p>
        </motion.div>

        {/* Loading indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: phase === 'complete' ? 1 : 0 }}
          transition={{ duration: 0.3 }}
          className="mt-8"
        >
          <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto" />
        </motion.div>
      </div>
    </motion.div>
  );
};

export default SplashScreen;
