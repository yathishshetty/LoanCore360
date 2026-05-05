# LoanCore360 - Frontend (React)

A complete web-based **Core Banking Loan Management System** frontend built with React and JavaScript.

## 🚀 Features

LoanCore360 covers the complete lifecycle of retail and corporate loans:

- **Loan Origination** — Application capture, document upload, KYC
- **Credit Appraisal** — Risk scoring, approval workflow
- **Disbursement** — Loan account creation and fund transfer
- **Loan Servicing** — EMI scheduling, interest accrual, repayments
- **Collections** — Delinquency tracking, bucket movement, recovery actions
- **Reporting** — Portfolio, NPA, disbursement and delinquency reports
- **Admin** — Product configuration, interest rules, charges, user management

## 👥 User Roles (6 dashboards)

1. **Customer** — Apply for loans, view EMI schedule, make repayments
2. **Branch Officer** — Manage customers, create applications, upload documents
3. **Credit Approver** — Review applications, score credit, approve/reject
4. **Operations** — Create loan accounts, disburse, post accruals
5. **Collections** — Track overdue accounts, record actions, manage buckets
6. **Admin** — Configure products, manage users, view reports & audit logs

## 🛠️ Tech Stack

- **React 18** with JavaScript (JSX)
- **React Router DOM v6** for routing
- **Axios** for REST API calls
- **React Toastify** for notifications
- **Plain CSS** with CSS variables (no UI framework)
- **Context API** for global auth state

## 📄 File Naming Convention

- **`.jsx`** — All React components (anything with JSX markup)
- **`.js`** — Pure JavaScript files (API services, utilities, axios client)
- **`.css`** — Stylesheets

## 📦 Installation

```bash
# Install dependencies
npm install

# Start dev server
npm start
```

The app runs on `http://localhost:3000`

## 🧪 Mock Mode (No Backend Needed!)

The app ships with a **built-in mock backend** that uses `localStorage` to simulate a real API. This lets you test the entire UI immediately without setting up a backend.

**Mock mode is ON by default.** All your data persists across page reloads in the browser.

### Demo Login Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@bank.com | admin123 |
| Branch Officer | branch@bank.com | branch123 |
| Credit Approver | approver@bank.com | approver123 |
| Operations | ops@bank.com | ops123 |
| Collections | collections@bank.com | collections123 |
| Customer | customer@bank.com | customer123 |

(Just click any role button on the login page to auto-fill.)

### Resetting Mock Data

In the browser console, run:
```js
window.resetMockDB()
```
This wipes all data and restores the seed dataset.

### Switching to a Real Backend

Edit `.env`:
```
REACT_APP_USE_MOCK=false
REACT_APP_API_BASE_URL=http://your-backend-url/api/v1
```

Then restart `npm start`. The frontend will hit your real backend instead.

## 📁 Project Structure

```
loancore360/
├── public/
│   └── index.html
├── src/
│   ├── api/                    # Axios + REST API services (.js)
│   │   ├── axiosClient.js      # Axios instance with interceptors
│   │   ├── authApi.js
│   │   ├── customerApi.js
│   │   ├── applicationApi.js
│   │   ├── productApi.js
│   │   ├── approvalApi.js
│   │   ├── loanAccountApi.js
│   │   ├── repaymentApi.js
│   │   ├── collectionsApi.js
│   │   └── reportsApi.js
│   ├── components/
│   │   ├── common/             # Reusable JSX components (Loader, Modal, Badge, StatCard)
│   │   └── layout/             # Sidebar, Topbar, MainLayout (.jsx)
│   ├── context/
│   │   └── AuthContext.jsx     # Global auth state
│   ├── pages/                  # All page components (.jsx)
│   │   ├── auth/               # Login, Register, Unauthorized
│   │   ├── customer/           # Customer portal pages
│   │   ├── branch/             # Branch officer pages
│   │   ├── approver/           # Credit approver pages
│   │   ├── operations/         # Operations pages
│   │   ├── collections/        # Collections pages
│   │   └── admin/              # Admin pages
│   ├── routes/
│   │   └── ProtectedRoute.jsx  # Role-based route guard
│   ├── styles/
│   │   └── global.css          # Global styles + CSS variables
│   ├── utils/                  # Pure JS helpers (.js)
│   │   ├── constants.js        # Roles, statuses, enums
│   │   └── helpers.js          # EMI calc, formatters
│   ├── App.jsx                 # Routes
│   └── index.jsx               # Entry point
├── jsconfig.json
├── .env
└── package.json
```

## 🔌 Backend API Contract

The frontend expects a REST API at `REACT_APP_API_BASE_URL`. Key endpoints:

### Auth
- `POST /auth/login` → `{ token, user: { id, name, email, role } }`
- `POST /auth/register`
- `GET /auth/me`

### Customers, Applications, Products, Loan Accounts
Standard REST CRUD: `GET /resource`, `GET /resource/:id`, `POST /resource`, `PUT /resource/:id`, `DELETE /resource/:id`

### Workflow Endpoints
- `POST /applications/:id/submit`
- `POST /applications/:id/approve` | `/reject` | `/return`
- `POST /loan-accounts/:id/disburse`
- `POST /loan-accounts/:id/repayments`
- `POST /loan-accounts/:id/schedule/generate`
- `POST /loan-accounts/:id/accruals`
- `POST /collections/:id/actions`

### Reports
- `GET /reports/dashboard`
- `GET /reports/disbursements`
- `GET /reports/delinquency`
- `GET /reports/npa`
- `GET /reports/portfolio`

The Axios client automatically attaches the JWT token (`Authorization: Bearer ...`) and handles 401/403/500 globally.

## 🔐 Role Constants

The frontend uses these role strings (must match backend):
```
CUSTOMER, BRANCH_OFFICER, APPROVER, OPERATIONS, COLLECTIONS, ADMIN
```

## 📜 License

Built for LoanCore360 banking project.
