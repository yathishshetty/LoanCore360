import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { notificationApi } from '../api/notificationApi';
import Loader from '../components/common/Loader';
import Badge from '../components/common/Badge';
import EmptyState from '../components/common/EmptyState';
import { formatDateTime } from '../utils/helpers';

const Notifications = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!user?.userId) {
      setLoading(false);
      return;
    }
    try {
      const data = await notificationApi.getByUser(user.userId);
      setNotifications(data || []);
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [user?.userId]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const markRead = async (id) => {
    try {
      await notificationApi.markRead(id);
      fetchAll();
    } catch {
      // handled
    }
  };

  if (loading) return <Loader />;

  const isUnread = (n) =>
    !(n.readStatus === true || n.isRead === true || n.read === true);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">Your alerts and updates</p>
        </div>
      </div>

      {notifications.length === 0 ? (
        <EmptyState icon="🔔" title="No notifications" />
      ) : (
        <div className="card">
          {notifications.map((n) => (
            <div
              key={n.id || n.notificationId}
              style={{
                padding: 16,
                borderBottom: '1px solid #e2e8f0',
                background: isUnread(n) ? '#eff6ff' : 'transparent',
                cursor: isUnread(n) ? 'pointer' : 'default',
                borderRadius: 6,
                marginBottom: 8,
              }}
              onClick={() => isUnread(n) && markRead(n.id || n.notificationId)}
            >
              <div className="flex-between mb-4">
                {n.category && <Badge status="SUBMITTED" label={n.category} />}
                <small className="text-muted">{formatDateTime(n.createdAt || n.createdDate)}</small>
              </div>
              <p>{n.message}</p>
              {isUnread(n) && (
                <small className="text-muted" style={{ fontSize: 11 }}>Click to mark as read</small>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;
