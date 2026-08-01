import React from 'react';

const StatCard = ({ icon: Icon, label, value, trend, color = 'from-primary to-secondary' }) => {
  const colorMap = {
    'blue': 'from-blue-500 to-blue-600',
    'indigo': 'from-indigo-500 to-indigo-600',
    'cyan': 'from-cyan-500 to-cyan-600',
    'green': 'from-green-500 to-green-600',
    'purple': 'from-purple-500 to-purple-600',
    'orange': 'from-orange-500 to-orange-600',
    'red': 'from-red-500 to-red-600',
    'pink': 'from-pink-500 to-pink-600',
  };

  const bgGradient = colorMap[color] || color;

  return (
    <div className="stat-card group cursor-default">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">{label}</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white">{value}</p>
          {trend && (
            <p className={`text-sm mt-2 font-medium ${trend > 0 ? 'text-green-500' : 'text-red-500'}`}>
              {trend > 0 ? '+' : ''}{trend}% from last period
            </p>
          )}
        </div>
        <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${bgGradient} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300`}>
          <Icon className="w-7 h-7 text-white" />
        </div>
      </div>
    </div>
  );
};

export default StatCard;
