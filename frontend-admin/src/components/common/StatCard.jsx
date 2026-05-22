import React from 'react';

const StatCard = ({ title, value, icon, color = "brand" }) => {
    // Map colors to semantic Tailwind palette
    const colorStyles = {
        brand: { bg: "bg-brand-50", text: "text-brand-600" },
        blue: { bg: "bg-blue-50", text: "text-blue-600" },
        purple: { bg: "bg-purple-50", text: "text-purple-600" },
        green: { bg: "bg-emerald-50", text: "text-emerald-600" },
        emerald: { bg: "bg-emerald-50", text: "text-emerald-600" },
        orange: { bg: "bg-amber-50", text: "text-amber-600" },
        amber: { bg: "bg-amber-50", text: "text-amber-600" },
        red: { bg: "bg-rose-50", text: "text-rose-600" },
        rose: { bg: "bg-rose-50", text: "text-rose-600" },
    };

    const selectedStyle = colorStyles[color] || colorStyles.brand;

    return (
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-soft transition-all duration-200 hover:-translate-y-1 hover:shadow-lg flex items-center justify-between group">
            <div>
                <h3 className="text-sm font-medium text-slate-500 mb-1 tracking-wide">{title}</h3>
                <p className="text-3xl font-bold text-slate-900 font-display">
                    {value}
                </p>
            </div>
            <div className={`w-14 h-14 rounded-full flex items-center justify-center text-2xl ${selectedStyle.bg} ${selectedStyle.text} transition-transform duration-300 group-hover:scale-110`}>
                {icon}
            </div>
        </div>
    );
};

export default StatCard;
