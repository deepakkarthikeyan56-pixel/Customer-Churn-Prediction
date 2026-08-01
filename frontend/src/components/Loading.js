import React from 'react';

export const FullPageLoader = () => (
  <div className="fixed inset-0 bg-white dark:bg-gray-900 flex items-center justify-center z-50">
    <div className="text-center">
      <div className="relative mb-6">
        <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin mx-auto" />
        <div className="absolute inset-0 w-16 h-16 border-4 border-accent/20 border-b-accent rounded-full animate-spin mx-auto" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }} />
      </div>
      <p className="text-gray-500 dark:text-gray-400 font-medium animate-pulse">Loading...</p>
    </div>
  </div>
);

export const InlineLoader = ({ text = 'Processing...' }) => (
  <div className="flex items-center justify-center gap-3 py-8">
    <div className="w-6 h-6 border-3 border-primary/20 border-t-primary rounded-full animate-spin" />
    <span className="text-gray-500 dark:text-gray-400 font-medium">{text}</span>
  </div>
);

export const CardLoader = () => (
  <div className="card animate-pulse">
    <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-4" />
    <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded w-1/2 mb-4" />
    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full mb-2" />
    <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-5/6" />
  </div>
);

export default FullPageLoader;
