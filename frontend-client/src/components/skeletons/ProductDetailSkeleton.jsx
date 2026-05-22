import React from 'react';

const ProductDetailSkeleton = () => {
  return (
    <div className="marketplace-body bg-gray-50 flex flex-col min-h-screen">
      <div className="flex-1 container py-8 px-4">
        {/* Breadcrumb Skeleton */}
        <div className="mb-8 flex items-center gap-2">
          <div className="h-4 w-16 skeleton-pulse rounded"></div>
          <span className="text-gray-300">/</span>
          <div className="h-4 w-24 skeleton-pulse rounded"></div>
          <span className="text-gray-300">/</span>
          <div className="h-4 w-32 skeleton-pulse rounded"></div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start mb-16">
          {/* Left Column - Image Skeleton */}
          <div className="relative bg-white p-8 rounded-[40px] shadow-2xl shadow-gray-200/50 border border-white overflow-hidden">
            <div className="aspect-square skeleton-pulse rounded-2xl w-full"></div>
          </div>

          {/* Right Column - Info Skeleton */}
          <div className="flex flex-col">
            <div className="mb-8">
              <div className="h-3 w-24 skeleton-pulse rounded mb-3"></div>
              <div className="h-12 w-full skeleton-pulse rounded mb-4"></div>
              <div className="h-12 w-2/3 skeleton-pulse rounded mb-6"></div>
              <div className="flex items-center gap-4">
                <div className="h-4 w-32 skeleton-pulse rounded"></div>
                <div className="h-4 w-24 skeleton-pulse rounded"></div>
              </div>
            </div>

            {/* Price Box Skeleton */}
            <div className="mb-10 bg-white p-6 lg:p-8 rounded-[32px] shadow-lg shadow-gray-100 border border-gray-100">
              <div className="h-16 w-48 skeleton-pulse rounded mb-8"></div>
              <div className="h-8 w-32 skeleton-pulse rounded-full mb-8"></div>
              
              <div className="space-y-8">
                <div>
                  <div className="h-3 w-32 skeleton-pulse rounded mb-4"></div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="h-20 skeleton-pulse rounded-2xl"></div>
                    <div className="h-20 skeleton-pulse rounded-2xl"></div>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-4 pt-6">
                  <div className="h-16 w-full sm:w-48 skeleton-pulse rounded-2xl"></div>
                  <div className="h-16 flex-1 skeleton-pulse rounded-2xl"></div>
                </div>
              </div>
            </div>

            {/* Specs Skeleton */}
            <div className="bg-white p-6 lg:p-8 rounded-[32px] shadow-lg shadow-gray-100 border border-gray-100">
              <div className="h-3 w-48 skeleton-pulse rounded mb-6"></div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {[...Array(4)].map((_, i) => (
                  <div key={i}>
                    <div className="h-3 w-20 skeleton-pulse rounded mb-2"></div>
                    <div className="h-4 w-32 skeleton-pulse rounded"></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailSkeleton;
