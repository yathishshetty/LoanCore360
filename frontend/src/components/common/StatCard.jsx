import React from 'react';
import {
  Users,
  Briefcase,
  Send,
  AlertTriangle,
  AlertCircle,
  Landmark,
  Clock,
  Wallet,
  Search,
  Receipt,
  TrendingUp,
  BarChart3,
  CheckCircle2,
  XCircle,
  BookOpen,
  ClipboardList,
  FilePlus,
  Upload,
  FileText,
  Bell,
  Gem,
  Circle,
  Inbox,
} from 'lucide-react';

/**
 * Legacy emoji → Lucide icon map. Lets every dashboard tile that still uses
 * `icon="👥"` render a real stroke icon without editing the call site.
 * Add more mappings here if you find a stray emoji.
 */
const EMOJI_MAP = {
  '👥': Users,
  '💼': Briefcase,
  '💸': Send,
  '⚠️': AlertTriangle,
  '🚨': AlertCircle,
  '🏦': Landmark,
  '⏳': Clock,
  '💰': Wallet,
  '🔍': Search,
  '💵': Receipt,
  '📈': TrendingUp,
  '📊': BarChart3,
  '✅': CheckCircle2,
  '❌': XCircle,
  '📚': BookOpen,
  '📋': ClipboardList,
  '📝': FilePlus,
  '📤': Upload,
  '📄': FileText,
  '🔔': Bell,
  '💎': Gem,
  '🟡': Circle,
  '🔴': Circle,
  '🟢': Circle,
  '📭': Inbox,
};

const renderIcon = (icon, color) => {
  if (!icon) return null;
  if (typeof icon !== 'string') return icon; // already a React node
  const LucideIcon = EMOJI_MAP[icon];
  if (LucideIcon) {
    return <LucideIcon size={22} strokeWidth={1.7} color={color} />;
  }
  // Unknown emoji — render small, no oversized stickers.
  return <span style={{ fontSize: 16, lineHeight: 1 }}>{icon}</span>;
};

const TYPE_COLOR = {
  default: '#475569',
  success: '#059669',
  warning: '#d97706',
  danger:  '#dc2626',
};

/**
 * Compact KPI tile used across all role dashboards.
 *
 * `icon` accepts either a Lucide / React node (preferred) or a legacy emoji
 * string (auto-mapped to a Lucide icon via EMOJI_MAP).
 */
const StatCard = ({ label, value, change, type = 'default', icon }) => {
  const color = TYPE_COLOR[type] || TYPE_COLOR.default;
  return (
    <div className={`stat-card ${type}`}>
      <div className="flex-between">
        <div>
          <div className="stat-label">{label}</div>
          <div className="stat-value">{value}</div>
          {change && <div className="stat-change">{change}</div>}
        </div>
        {icon && (
          <div
            aria-hidden="true"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: 44,
              height: 44,
              borderRadius: 12,
              background: `${color}1A`, // ~10% alpha tint of the type color
              color,
              flexShrink: 0,
            }}
          >
            {renderIcon(icon, color)}
          </div>
        )}
      </div>
    </div>
  );
};

export default StatCard;
