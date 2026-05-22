import React from 'react';

const DashboardOverviewSkeleton = () => {
  return (
    <div className="space-y-8 animate-fade-in">
      {/* Stats Cards Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="dashboard-card p-6 h-32 skeleton-pulse"></div>
        ))}
      </div>

      {/* Chart Section Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 dashboard-card p-6 h-[400px] skeleton-pulse"></div>
        <div className="dashboard-card p-6 h-[400px] skeleton-pulse"></div>
      </div>

      {/* Bottom Grid Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="dashboard-card p-6 h-[300px] skeleton-pulse"></div>
        <div className="dashboard-card p-6 h-[300px] skeleton-pulse"></div>
      </div>
    </div>
  );
};

export default DashboardOverviewSkeleton;
