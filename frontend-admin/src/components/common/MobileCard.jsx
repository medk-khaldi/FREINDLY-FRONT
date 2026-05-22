import React from 'react';

const MobileCard = ({ children, className = '' }) => {
  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-4 ${className}`}>
      {children}
    </div>
  );
};

export const MobileCardField = ({ label, value, icon }) => {
  return (
    <div className="flex items-start justify-between py-2">
      <div className="flex items-center space-x-2">
        {icon && <span className="text-lg">{icon}</span>}
        <span className="text-sm text-gray-600">{label}</span>
      </div>
      <span className="text-sm font-medium text-gray-900 text-right">{value}</span>
    </div>
  );
};

export const MobileCardActions = ({ children }) => {
  return (
    <div className="flex flex-wrap gap-2 pt-3 mt-3 border-t border-gray-200">
      {children}
    </div>
  );
};

export default MobileCard;
