import React from 'react';

const ProductCardSkeleton = () => {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden flex flex-col h-full relative">
      {/* Image Skeleton */}
      <div className="relative aspect-square bg-gray-100 p-4">
        <div className="w-full h-full skeleton-pulse rounded-xl"></div>
      </div>

      {/* Content Skeleton */}
      <div className="p-4 flex-1 flex flex-col">
        {/* Brand */}
        <div className="h-3 w-20 skeleton-pulse rounded mb-2"></div>
        
        {/* Title */}
        <div className="h-5 w-full skeleton-pulse rounded mb-1"></div>
        <div className="h-5 w-2/3 skeleton-pulse rounded mb-4"></div>

        {/* Rating */}
        <div className="flex items-center gap-1 mb-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="w-3 h-3 rounded-full skeleton-pulse"></div>
          ))}
        </div>

        {/* Price & Action */}
        <div className="mt-auto flex items-center justify-between gap-4 pt-4 border-t border-gray-50">
          <div className="flex flex-col gap-1">
            <div className="h-6 w-24 skeleton-pulse rounded"></div>
          </div>
          <div className="w-10 h-10 rounded-xl skeleton-pulse"></div>
        </div>
      </div>
    </div>
  );
};

export default ProductCardSkeleton;
