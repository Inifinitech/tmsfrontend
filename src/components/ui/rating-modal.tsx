"use client";

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Star, Frown, Smile } from 'lucide-react';
import toast from 'react-hot-toast';

interface RatingModalProps {
  isOpen: boolean;
  onClose: () => void;
  classId: string;
  className: string;
}

export default function RatingModal({ isOpen, onClose, classId, className }: RatingModalProps) {
  const [rating, setRating] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasRated, setHasRated] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

  useEffect(() => {
    if (isOpen && classId) {
      checkExistingRating();
    }
  }, [isOpen, classId]);

  const checkExistingRating = async () => {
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
          setHasRated(true);
          setRating(data.rating.rating);
          setFeedback(data.rating.feedback || '');
        }
      }
    } catch (error) {
      console.error('Error checking existing rating:', error);
    }
  };

  const handleStarClick = (starRating: number) => {
    if (!hasRated) {
      setRating(starRating);
    }
  };

  const handleSubmit = async () => {
    if (rating === 0) {
      toast.error('Please select a rating');
      return;
    }

    setIsSubmitting(true);
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${api}/ratings/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          class_id: classId,
          rating,
          feedback: feedback.trim() || null,
        }),
      });

      if (response.ok) {
        toast.success('Thank you for your feedback!');
        setHasRated(true);
        setCountdown(5);
        
        // Start countdown
        const timer = setInterval(() => {
          setCountdown((prev) => {
            if (prev <= 1) {
              clearInterval(timer);
              onClose();
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      } else {
        const errorData = await response.json();
        toast.error(errorData.detail || 'Failed to submit rating');
      }
    } catch (error) {
      console.error('Error submitting rating:', error);
      toast.error('Failed to submit rating');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStars = () => {
    return Array.from({ length: 5 }, (_, index) => {
      const starNumber = index + 1;
      return (
        <Star
          key={starNumber}
          className={`w-8 h-8 cursor-pointer transition-colors ${
            starNumber <= rating
              ? 'text-yellow-400 fill-yellow-400'
              : 'text-gray-300 hover:text-yellow-200'
          } ${hasRated ? 'cursor-not-allowed' : ''}`}
          onClick={() => handleStarClick(starNumber)}
        />
      );
    });
  };

  const getEmoji = () => {
    if (rating === 0) return null;
    return rating >= 3 ? (
      <Smile className="w-12 h-12 text-green-500" />
    ) : (
      <Frown className="w-12 h-12 text-red-500" />
    );
  };

  const getFeedbackPrompt = () => {
    if (rating === 0) return '';
    return rating >= 3
      ? 'Tell us what you liked about the experience:'
      : 'What didn\'t you quite like about the class/trainer?';
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-center text-xl font-semibold">
            {hasRated ? 'Your Rating' : 'Rate Your Experience'}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          <div className="text-center">
            <p className="text-gray-600 mb-4">
              {hasRated 
                ? `You've rated ${className}` 
                : `Did you like the experience in ${className}?`
              }
            </p>
            
            <div className="flex justify-center space-x-1 mb-4">
              {renderStars()}
            </div>
            
            {rating > 0 && (
              <div className="flex justify-center mb-4">
                {getEmoji()}
              </div>
            )}
          </div>

          {rating > 0 && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                {getFeedbackPrompt()}
              </label>
              <Textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Share your thoughts..."
                className="min-h-[100px]"
                disabled={hasRated}
              />
            </div>
          )}

          {!hasRated && (
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button 
                onClick={handleSubmit} 
                disabled={isSubmitting || rating === 0}
                className="bg-blue-600 hover:bg-blue-700"
              >
                {isSubmitting ? 'Submitting...' : 'Submit Rating'}
              </Button>
            </div>
          )}

          {hasRated && (
            <div className="text-center">
              <p className="text-green-600 font-medium">Thank you for your feedback!</p>
              {countdown > 0 && (
                <p className="text-sm text-gray-500 mt-1">
                  Closing in {countdown} seconds...
                </p>
              )}
              <Button variant="outline" onClick={onClose} className="mt-2">
                Close
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
