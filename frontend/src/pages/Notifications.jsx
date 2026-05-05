import React, { useEffect, useState } from 'react';
import { notificationApi } from '../api/reportsApi';
import Loader from '../components/common/Loader';
import Badge from '../components/common/Badge';
import EmptyState from '../components/common/EmptyState';
import { formatDateTime } from '../utils/helpers';
import { toast } from 'react-toastify';

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetch = async () => {
    try {
      const data = await notificationApi.getAll();
      setNotifications(data || []);
    } catch {
      // handled
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch();
  }, []);

  const markRead = async (id) => {
    try {
      await notificationApi.markAsRead(id);
      fetch();
    } catch {
      // handled
    }
  };

  const markAllRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      toast.success('All marked as read');
      fetch();
    } catch {
      // handled
    }
  };

  if (loading) return <Loader />;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">Your alerts and updates</p>
        </div>
        {notifications.some((n) => n.status !== 'Read') && (
          <button className="btn btn-outline" onClick={markAllRead}>
            Mark All as Read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState icon="🔔" title="No notifications" />
      ) : (
        <div className="card">
          {notifications.map((n) => (
            <div
              key={n.notificationId}
              style={{
                padding: 16,
                borderBottom: '1px solid #e2e8f0',
                background: n.status === 'Read' ? 'transparent' : '#eff6ff',
                cursor: 'pointer',
                borderRadius: 6,
                marginBottom: 8,
              }}
              onClick={() => n.status !== 'Read' && markRead(n.notificationId)}
            >
              <div className="flex-between mb-4">
                <Badge status="Initiated" label={n.category} />
                <small className="text-muted">{formatDateTime(n.createdDate)}</small>
              </div>
              <p>{n.message}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Notifications;
