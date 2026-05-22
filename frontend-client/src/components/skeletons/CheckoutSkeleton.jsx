import React from 'react';

const CheckoutSkeleton = () => {
  return (
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content Skeleton (Left) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Section 1: Reservation */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="h-16 w-full skeleton-pulse mb-1"></div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="h-14 w-full skeleton-pulse rounded-xl"></div>
              <div className="h-14 w-full skeleton-pulse rounded-xl"></div>
            </div>
          </div>

          {/* Section 2: Summary */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="h-16 w-full skeleton-pulse mb-1"></div>
            <div className="p-6 space-y-4">
              <div className="h-8 w-48 skeleton-pulse rounded mb-6"></div>
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-24 w-full skeleton-pulse rounded-2xl"></div>
              ))}
            </div>
          </div>

          {/* Section 4: Address */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="h-16 w-full skeleton-pulse mb-1"></div>
            <div className="p-6 space-y-6">
              <div className="h-14 w-full skeleton-pulse rounded-xl"></div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="h-14 w-full skeleton-pulse rounded-xl"></div>
                <div className="h-14 w-full skeleton-pulse rounded-xl"></div>
              </div>
              <div className="h-14 w-full skeleton-pulse rounded-xl"></div>
            </div>
          </div>
        </div>

        {/* Sticky Summary Skeleton (Right) */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-3xl shadow-xl border border-gray-100 p-8 space-y-8">
            <div className="space-y-4">
              <div className="flex justify-between">
                <div className="h-4 w-20 skeleton-pulse rounded"></div>
                <div className="h-4 w-24 skeleton-pulse rounded"></div>
              </div>
              <div className="flex justify-between">
                <div className="h-4 w-20 skeleton-pulse rounded"></div>
                <div className="h-4 w-24 skeleton-pulse rounded"></div>
              </div>
            </div>
            <div className="pt-6 border-t border-gray-100 flex justify-between">
              <div className="h-6 w-24 skeleton-pulse rounded"></div>
              <div className="h-8 w-32 skeleton-pulse rounded"></div>
            </div>
            <div className="h-16 w-full skeleton-pulse rounded-2xl"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckoutSkeleton;
