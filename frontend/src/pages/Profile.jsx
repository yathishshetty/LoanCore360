import React from 'react';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../utils/constants';

const Profile = () => {
  const { user, customerId } = useAuth();

  if (!user) return null;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">My Profile</h1>
      </div>

      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 24, marginBottom: 24 }}>
          <div
            style={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #1e3a8a, #3b82f6)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 36,
              fontWeight: 700,
            }}
          >
            {user.username?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 style={{ marginBottom: 4 }}>{user.username}</h2>
            <p className="text-muted">{ROLE_LABELS[user.role] || user.role}</p>
          </div>
        </div>

        <div className="form-row">
          <div>
            <p className="text-muted" style={{ fontSize: 12 }}>User ID</p>
            <p><strong>#{user.userId ?? '-'}</strong></p>
          </div>
          <div>
            <p className="text-muted" style={{ fontSize: 12 }}>Username</p>
            <p><strong>{user.username}</strong></p>
          </div>
          <div>
            <p className="text-muted" style={{ fontSize: 12 }}>Role</p>
            <p><strong>{ROLE_LABELS[user.role] || user.role}</strong></p>
          </div>
          {customerId != null && (
            <div>
              <p className="text-muted" style={{ fontSize: 12 }}>Customer ID</p>
              <p><strong>#{customerId}</strong></p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
