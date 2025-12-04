"use client";

import { useEffect, useState } from 'react';
import { useAuth } from '@/app/context/auth';
import { useRatingTrigger } from '@/hooks/useRatingTrigger';
import RatingModal from './rating-modal';

interface RatingTriggerWrapperProps {
  children: React.ReactNode;
}

export default function RatingTriggerWrapper({ children }: RatingTriggerWrapperProps) {
  const { user } = useAuth();
  const { hasActiveTrigger, triggerClassId, dismissTrigger } = useRatingTrigger();
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [classes, setClasses] = useState<{ id: string; class_id: string }[]>([]);
  const [hasAlreadyRated, setHasAlreadyRated] = useState(false);

  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

  useEffect(() => {
    if (hasActiveTrigger && triggerClassId && user && (user.role === 'new_trainee' || user.role === 'existing_trainee')) {
      checkIfAlreadyRated(triggerClassId);
    }
  }, [hasActiveTrigger, triggerClassId, user]);

  const checkIfAlreadyRated = async (classId: string) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${api}/ratings/my-rating/${classId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        if (data.has_rated) {
          setHasAlreadyRated(true);
          setShowRatingModal(false);
        } else {
          setHasAlreadyRated(false);
          setShowRatingModal(true);
        }
      }
    } catch (error) {
      console.error('Error checking existing rating:', error);
    }
  };

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${api}/classes/`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });
      
      if (response.ok) {
        const data = await response.json();
        setClasses(data);
      }
    } catch (error) {
      console.error('Error fetching classes:', error);
    }
  };

  const handleCloseRatingModal = () => {
    setShowRatingModal(false);
    dismissTrigger();
  };

  const getClassName = (classId: string) => {
    const classData = classes.find(c => c.id === classId);
    return classData?.class_id || 'Your Class';
  };

  return (
    <>
      {children}
      {showRatingModal && triggerClassId && !hasAlreadyRated && (
        <RatingModal
          isOpen={showRatingModal}
          onClose={handleCloseRatingModal}
          classId={triggerClassId}
          className={getClassName(triggerClassId)}
        />
      )}
    </>
  );
}
