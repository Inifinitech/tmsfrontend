'use client';

import { useAuth } from '@/app/context/auth';
import { useInactivityDetection } from '@/hooks/useInactivityDetection';
import InactivityModal from './inactivity-modal';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

interface InactivityWrapperProps {
  children: React.ReactNode;
}

export default function InactivityWrapper({ children }: InactivityWrapperProps) {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Session ended due to inactivity');
      router.push('/login');
    } catch (error) {
      console.error('Logout error:', error);

      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      router.push('/login');
    }
  };

  const handleWarning = () => {
    console.log('User inactive - showing warning modal');
  };

  const handleActive = () => {
    console.log('User active again');
  };

  const {
    showWarning,
    continueSession,
    logoutNow
  } = useInactivityDetection({
    inactivityTimeout: 15 * 60 * 1000, // 1 minute for testing
    warningTimeout: 30 * 1000, // 30 seconds
    onInactive: handleLogout,
    onWarning: handleWarning,
    onActive: handleActive
  });

  // Only show inactivity detection for logged-in users
  if (!user) {
    return <>{children}</>;
  }

  return (
    <>
      {children}
      <InactivityModal
        isOpen={showWarning}
        onContinue={continueSession}
        onLogout={logoutNow}
        countdownSeconds={30}
      />
    </>
  );
}
