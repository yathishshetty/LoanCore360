import React from 'react';
import {
  Inbox,
  Users,
  Briefcase,
  Send,
  AlertTriangle,
  Landmark,
  Clock,
  Wallet,
  Search,
  Receipt,
  TrendingUp,
  BarChart3,
  CheckCircle2,
  BookOpen,
  ClipboardList,
  FilePlus,
  FileText,
  Bell,
} from 'lucide-react';

// Same emoji → Lucide map as StatCard, kept local so the two components stay
// independent (different default sizes / colors).
const EMOJI_MAP = {
  '👥': Users,
  '💼': Briefcase,
  '💸': Send,
  '⚠️': AlertTriangle,
  '🏦': Landmark,
  '⏳': Clock,
  '💰': Wallet,
  '🔍': Search,
  '💵': Receipt,
  '📈': TrendingUp,
  '📊': BarChart3,
  '✅': CheckCircle2,
  '📚': BookOpen,
  '📋': ClipboardList,
  '📝': FilePlus,
  '📄': FileText,
  '🔔': Bell,
  '📭': Inbox,
};

/**
 * Empty-state placeholder.
 *
 * `icon` accepts:
 *   - a Lucide / React node (preferred)
 *   - a legacy emoji string (auto-mapped to a Lucide icon via EMOJI_MAP)
 *   - nothing → falls back to <Inbox>
 */
const EmptyState = ({ icon, title = 'No data found', message }) => {
  const visual = renderVisual(icon);
  return (
    <div
      style={{
        textAlign: 'center',
        padding: '56px 20px',
        color: '#64748b',
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 64,
          height: 64,
          borderRadius: 16,
          background: '#f1f5f9',
          color: '#94a3b8',
          marginBottom: 16,
        }}
      >
        {visual}
      </div>
      <h3 style={{ fontSize: 16, color: '#1e293b', margin: 0 }}>{title}</h3>
      {message && (
        <p style={{ fontSize: 14, marginTop: 6, maxWidth: 420, marginInline: 'auto' }}>
          {message}
        </p>
      )}
    </div>
  );
};

const renderVisual = (icon) => {
  if (!icon) return <Inbox size={28} strokeWidth={1.6} />;
  if (typeof icon !== 'string') return icon;
  const LucideIcon = EMOJI_MAP[icon];
  if (LucideIcon) return <LucideIcon size={28} strokeWidth={1.6} />;
  // Unknown glyph — render small, never giant.
  return <span style={{ fontSize: 20, lineHeight: 1 }}>{icon}</span>;
};

export default EmptyState;
