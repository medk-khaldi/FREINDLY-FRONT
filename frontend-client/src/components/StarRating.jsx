import React, { useState } from 'react';

const StarRating = ({ 
  rating = 0, 
  size = 'md', 
  interactive = false, 
  onRate, 
  count 
}) => {
  const [hovered, setHovered] = useState(0);

  const sizes = {
    sm: 'w-3 h-3',
    md: 'w-5 h-5',
    lg: 'w-8 h-8'
  };

  const gap = {
    sm: 'gap-0.5',
    md: 'gap-1',
    lg: 'gap-2'
  };

  const renderStar = (index) => {
    const filled = interactive ? (hovered || rating) >= index : rating >= index;
    const active = interactive && hovered >= index;

    return (
      <svg
        key={index}
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        className={`${sizes[size]} transition-all duration-200 ${
          interactive ? 'cursor-pointer' : ''
        } ${
          filled ? 'text-amber-400' : 'text-gray-300'
        } ${
          active ? 'scale-125' : ''
        }`}
        strokeWidth={2}
        onMouseEnter={() => interactive && setHovered(index)}
        onMouseLeave={() => interactive && setHovered(0)}
        onClick={() => interactive && onRate && onRate(index)}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
        />
      </svg>
    );
  };

  return (
    <div className="flex items-center gap-2">
      <div className={`flex ${gap[size]}`}>
        {[1, 2, 3, 4, 5].map(renderStar)}
      </div>
      {count !== undefined && (
        <span className={`${size === 'sm' ? 'text-[10px]' : 'text-xs'} font-black text-gray-400`}>
          ({count})
        </span>
      )}
    </div>
  );
};

export default StarRating;
