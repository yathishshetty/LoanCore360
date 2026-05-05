import React from 'react';

const EmptyState = ({ icon = '📭', title = 'No data found', message }) => (
  <div style={{ textAlign: 'center', padding: '60px 20px', color: '#64748b' }}>
    <div style={{ fontSize: 48, marginBottom: 12 }}>{icon}</div>
    <h3 style={{ fontSize: 18, color: '#1e293b', marginBottom: 8 }}>{title}</h3>
    {message && <p style={{ fontSize: 14 }}>{message}</p>}
  </div>
);

export default EmptyState;
