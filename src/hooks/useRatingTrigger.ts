"use client";

import { useState, useEffect } from 'react';
import { useAuth } from '@/app/context/auth';

export const useRatingTrigger = () => {
  const [hasActiveTrigger, setHasActiveTrigger] = useState(false);
  const [triggerClassId, setTriggerClassId] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const { user } = useAuth();

  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

  const checkForActiveTrigger = async () => {
    if (!user?.class_id) return;

    setIsChecking(true);
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${api}/ratings/trigger/${user.class_id}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setHasActiveTrigger(data.has_active_trigger);
        if (data.has_active_trigger) {
          setTriggerClassId(user.class_id);
        } else {
          setTriggerClassId(null);
        }
      }
    } catch (error) {
      console.error('Error checking rating trigger:', error);
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    if (user?.class_id) {
      checkForActiveTrigger();
      
      // Check every 30 seconds for new triggers
      const interval = setInterval(checkForActiveTrigger, 30000);
      return () => clearInterval(interval);
    }
  }, [user?.class_id]);

  const dismissTrigger = () => {
    setHasActiveTrigger(false);
    setTriggerClassId(null);
  };

  return {
    hasActiveTrigger,
    triggerClassId,
    isChecking,
    checkForActiveTrigger,
    dismissTrigger,
  };
};
