import React from 'react';

const StatCard = ({ label, value, change, type = 'default', icon }) => (
  <div className={`stat-card ${type}`}>
    <div className="flex-between">
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {change && <div className="stat-change">{change}</div>}
      </div>
      {icon && <div style={{ fontSize: 32 }}>{icon}</div>}
    </div>
  </div>
);

export default StatCard;
