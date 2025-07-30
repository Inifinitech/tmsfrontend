import React from 'react';
import Lottie from 'lottie-react';
import loading from '../../../public/animations/loading.json'

export default function Loading() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-white space-y-6">
      <Lottie animationData={loading} loop className="w-40 h-40" />
    </div>
  );
};
