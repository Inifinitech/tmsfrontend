'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import logo from '../../public/newark-svg.png';

export default function SplashScreen() {
  const [show, setShow] = useState(true);
  const [showText, setShowText] = useState(false);

  useEffect(() => {
    const logoSpinDuration = 2000;
    const splashDuration = 4000;

    const textTimeout = setTimeout(() => {
      setShowText(true);
    }, logoSpinDuration);

    const splashTimeout = setTimeout(() => {
      setShow(false);
    }, splashDuration);

    return () => {
      clearTimeout(textTimeout);
      clearTimeout(splashTimeout);
    };
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="fixed inset-0 z-50 bg-[#0a1d3f] flex flex-col items-center justify-center"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4, ease: 'easeInOut' }}
        >
          <div className="flex flex-col items-center justify-center">
            <motion.div
              initial={{ scale: 0, rotate: 0 }}
              animate={{ scale: [0, 1.2, 1], rotate: [0, 0, 360] }}
              transition={{
                duration: 2,
                times: [0, 0.5, 1],
                ease: 'easeInOut',
              }}
              className="w-32 h-32 relative"
            >
              <Image
                src={logo}
                alt="Newark Logo"
                fill
                className="object-contain"
                priority
              />
            </motion.div>

            {showText && (
              <>
                <motion.h1
                  className="text-white text-2xl sm:text-3xl font-bold mt-4 text-center"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 1.5, ease: 'easeOut' }}
                >
                  Newark TMS
                </motion.h1>

                <motion.p
                  className="text-white/80 text-sm sm:text-base font-semibold mt-2 w-full px-6 text-center sm:px-0 sm:w-[90vw] md:w-[80vw] lg:w-[60vw]"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 1.8, ease: 'easeOut' }}
                >
                  Financing your dreams, Supporting your growth
                </motion.p>
              </>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
