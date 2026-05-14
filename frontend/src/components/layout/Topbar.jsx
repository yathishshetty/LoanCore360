import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS } from '../../utils/constants';
import { notificationApi } from '../../api/notificationApi';
import './Topbar.css';

const Topbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);
  const [showMenu, setShowMenu] = useState(false);

  const fetchUnread = useCallback(async () => {
    if (!user?.userId) return;
    try {
      const list = await notificationApi.getByUser(user.userId);
      const unread = (list || []).filter(
        (n) => n.readStatus !== true && n.isRead !== true && n.read !== true
      ).length;
      setUnreadCount(unread);
    } catch {
      // silent
    }
  }, [user?.userId]);

  useEffect(() => {
    fetchUnread();
    // Periodic poll for new notifications pushed from the backend.
    const interval = setInterval(fetchUnread, 60000);
    // Also refetch when any page in the app dispatches this event
    // (e.g. the Notifications page after marking one as read).
    const onChanged = () => fetchUnread();
    window.addEventListener('notifications-updated', onChanged);
    return () => {
      clearInterval(interval);
      window.removeEventListener('notifications-updated', onChanged);
    };
  }, [fetchUnread]);

  // Refresh the unread count every time the route changes too — visiting the
  // notifications page (or leaving it) should always reflect the latest count.
  useEffect(() => {
    fetchUnread();
  }, [location.pathname, fetchUnread]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const initial = (user?.username || 'U').charAt(0).toUpperCase();

  return (
    <header className="topbar">
      <div className="topbar-left">
        <h2 className="topbar-greeting">Welcome back, {user?.username} 👋</h2>
        <span className="topbar-role">{ROLE_LABELS[user?.role] || user?.role}</span>
      </div>
      <div className="topbar-right">
        <button className="icon-btn" onClick={() => navigate('/notifications')} title="Notifications">
          🔔
          {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
        </button>
        <div className="user-menu">
          <button className="user-btn" onClick={() => setShowMenu(!showMenu)}>
            <div className="user-avatar">{initial}</div>
            <div className="user-info">
              <div className="user-name">{user?.username}</div>
              <div className="user-email">{ROLE_LABELS[user?.role] || user?.role}</div>
            </div>
            <span style={{ fontSize: '12px' }}>▼</span>
          </button>
          {showMenu && (
            <div className="user-dropdown">
              <button onClick={() => { setShowMenu(false); navigate('/profile'); }}>
                👤 Profile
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
