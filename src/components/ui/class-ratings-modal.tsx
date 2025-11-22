"use client";

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Star, User, MessageSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import toast from 'react-hot-toast';

interface Rating {
  id: string;
  rating: number;
  feedback: string;
  created_at: string;
  trainee: {
    full_name: string;
    email: string;
  };
}

interface ClassRatingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  classId: string;
  className: string;
}

export default function ClassRatingsModal({ isOpen, onClose, classId, className }: ClassRatingsModalProps) {
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [loading, setLoading] = useState(false);

  const api = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

  useEffect(() => {
    if (isOpen && classId) {
      fetchRatings();
    }
  }, [isOpen, classId]);

  const fetchRatings = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${api}/ratings/class/${classId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setRatings(data);
      } else {
        toast.error('Failed to fetch ratings');
      }
    } catch (error) {
      console.error('Error fetching ratings:', error);
      toast.error('Failed to fetch ratings');
    } finally {
      setLoading(false);
    }
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, index) => (
      <Star
        key={index}
        className={`w-4 h-4 ${
          index < rating ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300'
        }`}
      />
    ));
  };

  const getAverageRating = (): string => {
    if (ratings.length === 0) return "0.0";
    const sum = ratings.reduce((acc, rating) => acc + rating.rating, 0);
    return (sum / ratings.length).toFixed(1);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center space-x-2">
            <Star className="w-5 h-5 text-yellow-500" />
            <span>Ratings for {className}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto space-y-4 pr-2">
          {loading ? (
            <div className="text-center py-8">Loading ratings...</div>
          ) : (
            <>
              <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg flex-shrink-0">
                <div className="flex items-center space-x-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold">{getAverageRating()}</div>
                    <div className="flex">{renderStars(Math.round(parseFloat(getAverageRating())))}</div>
                  </div>
                  <div className="text-sm text-gray-600">
                    <div>{ratings.length} rating{ratings.length !== 1 ? 's' : ''}</div>
                  </div>
                </div>
              </div>

              {ratings.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  No ratings yet for this class
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {ratings.map((rating) => (
                    <div key={rating.id} className="border rounded-lg p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <User className="w-4 h-4 text-gray-500" />
                          <span className="font-medium">{rating.trainee.full_name}</span>
                          <Badge variant="outline" className="text-xs">
                            {new Date(rating.created_at).toLocaleDateString()}
                          </Badge>
                        </div>
                        <div className="flex">{renderStars(rating.rating)}</div>
                      </div>
                      {rating.feedback && (
                        <div className="flex items-start space-x-2 mt-2">
                          <MessageSquare className="w-4 h-4 text-gray-500 mt-0.5" />
                          <p className="text-sm text-gray-700">{rating.feedback}</p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex justify-end pt-4 flex-shrink-0 border-t">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
