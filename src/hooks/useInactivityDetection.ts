'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

interface UseInactivityDetectionProps {
  inactivityTimeout: number; // in milliseconds
  warningTimeout: number; // in milliseconds
  onInactive: () => void;
  onWarning: () => void;
  onActive: () => void;
}

export const useInactivityDetection = ({
  inactivityTimeout,
  warningTimeout,
  onInactive,
  onWarning,
  onActive
}: UseInactivityDetectionProps) => {
  const [isActive, setIsActive] = useState(true);
  const [showWarning, setShowWarning] = useState(false);
  const inactivityTimer = useRef<NodeJS.Timeout | null>(null);
  const warningTimer = useRef<NodeJS.Timeout | null>(null);

  const resetTimers = useCallback(() => {
    if (inactivityTimer.current) {
      clearTimeout(inactivityTimer.current);
    }
    if (warningTimer.current) {
      clearTimeout(warningTimer.current);
    }
  }, []);

  const startInactivityTimer = useCallback(() => {
    resetTimers();
    
    inactivityTimer.current = setTimeout(() => {
      setShowWarning(true);
      onWarning();
      
      // Start warning countdown timer
      warningTimer.current = setTimeout(() => {
        setShowWarning(false);
        setIsActive(false);
        onInactive();
      }, warningTimeout);
    }, inactivityTimeout);
  }, [inactivityTimeout, warningTimeout, onWarning, onInactive, resetTimers]);

  const handleActivity = useCallback(() => {
    if (!isActive) {
      setIsActive(true);
      onActive();
    }
    
    if (showWarning) {
      setShowWarning(false);
    }
    
    startInactivityTimer();
  }, [isActive, showWarning, startInactivityTimer, onActive]);

  const continueSession = useCallback(() => {
    setShowWarning(false);
    handleActivity();
  }, [handleActivity]);

  const logoutNow = useCallback(() => {
    setShowWarning(false);
    setIsActive(false);
    resetTimers();
    onInactive();
  }, [onInactive, resetTimers]);

  useEffect(() => {
    const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
    
    const handleUserActivity = () => {
      handleActivity();
    };

    // Add event listeners
    events.forEach(event => {
      document.addEventListener(event, handleUserActivity, true);
    });

    // Start initial timer
    startInactivityTimer();

    return () => {
      // Cleanup
      events.forEach(event => {
        document.removeEventListener(event, handleUserActivity, true);
      });
      resetTimers();
    };
  }, [handleActivity, startInactivityTimer, resetTimers]);

  return {
    isActive,
    showWarning,
    continueSession,
    logoutNow
  };
};
