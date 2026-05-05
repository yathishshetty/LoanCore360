import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS } from '../../utils/constants';
import { notificationApi } from '../../api/reportsApi';
import './Topbar.css';

const Topbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);
  const [showMenu, setShowMenu] = useState(false);

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const data = await notificationApi.getUnreadCount();
        setUnreadCount(data?.count || 0);
      } catch {
        // silent fail
      }
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <h2 className="topbar-greeting">
          Welcome back, {user?.name?.split(' ')[0]} 👋
        </h2>
        <span className="topbar-role">{ROLE_LABELS[user?.role]}</span>
      </div>
      <div className="topbar-right">
        <button className="icon-btn" onClick={() => navigate('/notifications')}>
          🔔
          {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
        </button>
        <div className="user-menu">
          <button
            className="user-btn"
            onClick={() => setShowMenu(!showMenu)}
          >
            <div className="user-avatar">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="user-info">
              <div className="user-name">{user?.name}</div>
              <div className="user-email">{user?.email}</div>
            </div>
            <span style={{ fontSize: '12px' }}>▼</span>
          </button>
          {showMenu && (
            <div className="user-dropdown">
              <button onClick={() => { setShowMenu(false); navigate('/profile'); }}>
                👤 Profile
              </button>
              <button onClick={() => { setShowMenu(false); navigate('/change-password'); }}>
                🔑 Change Password
              </button>
              <hr />
              <button onClick={handleLogout} className="logout">
                🚪 Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Topbar;
