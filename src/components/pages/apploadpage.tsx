'use client';

import React from 'react';
import Lottie from 'lottie-react';
import bookLoader from '../../../public/animations/book-loader.json';

export default function AppLoad() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-white space-y-1">
      <Lottie animationData={bookLoader} loop className="w-40 h-40 -mb-2" style={{ objectFit: 'contain' }} />
      <p className="text-2xl font-extrabold tracking-tight text-gray-900">Newark TMS</p>
    </div>
  );
}
