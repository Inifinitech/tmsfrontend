'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Clock } from 'lucide-react';

interface InactivityModalProps {
  isOpen: boolean;
  onContinue: () => void;
  onLogout: () => void;
  countdownSeconds?: number;
}

export default function InactivityModal({ 
  isOpen, 
  onContinue, 
  onLogout, 
  countdownSeconds = 30 
}: InactivityModalProps) {
  const [timeLeft, setTimeLeft] = useState(countdownSeconds);

  useEffect(() => {
    if (isOpen) {
      setTimeLeft(countdownSeconds);
      
      const timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            onLogout(); // Auto logout when timer reaches 0
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [isOpen, countdownSeconds, onLogout]);

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={() => {}} modal>
      <DialogContent className="sm:max-w-md">{/* Prevent closing by removing onOpenChange */}
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-orange-600">
            <AlertTriangle className="h-5 w-5" />
            Session Timeout Warning
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-3">
              <Clock className="h-8 w-8 text-orange-500" />
              <span className="text-3xl font-bold text-orange-600">{timeLeft}</span>
            </div>
            <p className="text-gray-600">
              You have been inactive for too long. Your session will expire automatically in{' '}
              <span className="font-semibold text-orange-600">{timeLeft} seconds</span>.
            </p>
          </div>
          
          <div className="bg-orange-50 p-4 rounded-lg">
            <p className="text-sm text-orange-800">
              <strong>What would you like to do?</strong>
            </p>
            <ul className="text-sm text-orange-700 mt-2 space-y-1">
              <li>• <strong>Continue Session:</strong> Stay logged in and reset the timer</li>
              <li>• <strong>Logout:</strong> End your session and return to login page</li>
            </ul>
          </div>
          
          <div className="flex gap-3 pt-2">
            <Button 
              onClick={onContinue}
              className="flex-1 bg-green-600 hover:bg-green-700"
            >
              Continue Session
            </Button>
            <Button 
              onClick={onLogout}
              variant="outline"
              className="flex-1 border-red-300 text-red-600 hover:bg-red-50"
            >
              Logout Now
            </Button>
          </div>
          
          <div className="text-xs text-center text-gray-500">
            Session will automatically logout if no action is taken
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
