import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROLES } from '../../utils/constants';
import './Sidebar.css';

const MENU_BY_ROLE = {
  [ROLES.CUSTOMER]: [
    { path: '/customer/dashboard', label: 'Dashboard', icon: '🏠' },
    { path: '/customer/apply', label: 'Apply for Loan', icon: '📝' },
    { path: '/customer/applications', label: 'My Applications', icon: '📋' },
    { path: '/customer/loans', label: 'My Loans', icon: '💰' },
    { path: '/customer/repayments', label: 'Repayments', icon: '💳' },
  ],
  [ROLES.BRANCH_OFFICER]: [
    { path: '/branch/dashboard', label: 'Dashboard', icon: '🏠' },
    { path: '/branch/customers', label: 'Customers', icon: '👥' },
    { path: '/branch/applications', label: 'Applications', icon: '📋' },
    { path: '/branch/new-application', label: 'New Application', icon: '➕' },
    { path: '/branch/documents', label: 'Documents', icon: '📄' },
  ],
  [ROLES.APPROVER]: [
    { path: '/approver/dashboard', label: 'Dashboard', icon: '🏠' },
    { path: '/approver/pending', label: 'Pending Approvals', icon: '⏳' },
    { path: '/approver/appraisal', label: 'Credit Appraisal', icon: '📊' },
    { path: '/approver/history', label: 'Decision History', icon: '📚' },
  ],
  [ROLES.OPERATIONS]: [
    { path: '/operations/dashboard', label: 'Dashboard', icon: '🏠' },
    { path: '/operations/accounts', label: 'Loan Accounts', icon: '💼' },
    { path: '/operations/disbursements', label: 'Disbursements', icon: '💸' },
    { path: '/operations/repayments', label: 'Repayments', icon: '💳' },
    { path: '/operations/accruals', label: 'Interest Accrual', icon: '📈' },
  ],
  [ROLES.COLLECTIONS]: [
    { path: '/collections/dashboard', label: 'Dashboard', icon: '🏠' },
    { path: '/collections/overdue', label: 'Overdue Accounts', icon: '⚠️' },
    { path: '/collections/buckets', label: 'Buckets', icon: '📊' },
    { path: '/collections/actions', label: 'Action Log', icon: '📞' },
    { path: '/collections/sync-status', label: 'Sync DPD Status', icon: '🔄' },
  ],
  [ROLES.ADMIN]: [
    { path: '/admin/dashboard', label: 'Dashboard', icon: '🏠' },
    { path: '/admin/products', label: 'Loan Products', icon: '🏦' },
    { path: '/admin/interest-rules', label: 'Interest Rules', icon: '📈' },
    { path: '/admin/charges', label: 'Charges', icon: '💵' },
    { path: '/admin/users', label: 'Users & Roles', icon: '👤' },
    { path: '/admin/reports', label: 'Reports', icon: '📊' },
    { path: '/admin/audit-logs', label: 'Audit Logs', icon: '🔍' },
  ],
};

const Sidebar = () => {
  const { user } = useAuth();
  const menuItems = (user && MENU_BY_ROLE[user.role]) || [];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-logo">L</div>
        <div>
          <div className="brand-name">LoanCore360</div>
          <div className="brand-tag">Banking Suite</div>
        </div>
      </div>
      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `nav-item ${isActive ? 'active' : ''}`
            }
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
