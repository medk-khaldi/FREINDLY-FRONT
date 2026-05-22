import React from 'react';

const ProfileSkeleton = () => {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
      {/* Profile Header Skeleton */}
      <div className="bg-white rounded-3xl shadow-xl border border-gray-100 mb-8 p-8 flex flex-col md:flex-row items-center gap-8">
        <div className="w-32 h-32 rounded-3xl skeleton-pulse"></div>
        <div className="text-center md:text-left flex-1">
          <div className="h-10 w-64 skeleton-pulse rounded mb-4"></div>
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-4">
            <div className="h-4 w-48 skeleton-pulse rounded"></div>
            <div className="h-6 w-32 skeleton-pulse rounded-full"></div>
          </div>
        </div>
        <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 w-24 h-24 skeleton-pulse"></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar Tabs Skeleton */}
        <div className="lg:col-span-1 space-y-2">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-14 w-full skeleton-pulse rounded-2xl"></div>
          ))}
        </div>

        {/* Content Skeleton */}
        <div className="lg:col-span-3 space-y-8">
          <div className="h-10 w-64 skeleton-pulse rounded mb-8"></div>
          <div className="space-y-6">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-32 w-full skeleton-pulse rounded-[32px]"></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileSkeleton;
