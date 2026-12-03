# Kintra — Workplace Hub & Employee Directory (Frontend)

A modern, responsive **frontend-only** employee management and workplace social network web application built with **React + Vite**, **React Router**, **plain CSS with CSS variables**, **Recharts**, **Lucide React**, and **Axios**.

Designed to run standalone in **Demo mode** right away and switch cleanly to your own **Node.js + Express + MongoDB** backend by changing a single environment variable.

---

## Features

- **Authentication**: Split-screen Register & Login pages, show/hide password, password strength meter, inline validation, optional avatar upload, remember me, protected routes, and automatic `401` session expiration handling.
- **Dashboard**: 8 workspace KPI stat cards with trend badges, online/offline employee session table (durations computed strictly from timestamps), interactive Recharts analytics with Daily / Weekly / Monthly and date range filters, and recent activity feed.
- **Employees Directory**: Full searchable, sortable, filterable (role, status, registration date range) and paginated directory with an employee profile & activity slide-over drawer.
- **Social Feed**: 3-column desktop / single-column mobile workplace feed with post composer + image upload preview, author-only edit/delete menus, confirmation dialogs, likes, full comment CRUD, saved posts, trending topics, and load-more pagination.
- **My Profile**: Editable employee profile (name, title, department, bio, optional photo), stats (posts, likes received, total session time), and recent posts list.
- **Analytics**: Expanded reporting with period summary KPIs, larger trend charts, Team Presence by Department horizontal bar chart, and one-click CSV export.
- **Notifications**: Navbar bell dropdown with unread counter and All/Unread tabs, plus a full `/notifications` inbox with category filtering (`liked`, `commented`, `new_employee`, `shared`) and real-time badge sync.
- **Settings**: Profile editing, change password form with strength meter, notification preference toggles, Light/Dark theme picker, and session logout confirmation.
- **Theme & Accessibility**: Light/Dark theme toggle persisted in `localStorage`, keyboard navigation, accessible labels, skeleton loaders, empty states, error retry banners, and toast notifications.

---

## Quick Start

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   By default, `VITE_USE_MOCK=true` runs the app in **Demo mode** (with a visible "Demo mode" badge in the navbar).

3. **Start the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

### Demo Mode Credentials
- **Email**: `elena.vance@kintra.io`
- **Password**: `Password123!`  
*(Or click **"Use demo credentials"** on the Login page.)*

---

## Connecting Your Express + MongoDB Backend

1. Build your Express API following [`API_CONTRACT.md`](./API_CONTRACT.md).
2. Enable CORS with credentials on your Express server (`origin: 'http://localhost:3000'`, `credentials: true`).
3. Update `.env`:
   ```env
   VITE_USE_MOCK=false
   VITE_API_BASE_URL=http://localhost:5000
   ```
4. Restart the Vite dev server (`npm run dev`).

### Switching Auth from HttpOnly Cookies to JWT
The Axios client (`src/services/api.js`) uses `withCredentials: true` (HttpOnly cookies) by default. To switch to Bearer JWT tokens:
1. Change `export const AUTH_STRATEGY = 'cookie';` to `'jwt'` in `src/services/api.js`.
2. Return `{ user, token }` from `POST /api/auth/login`.

---

## Project Architecture

```text
src/
├── components/   # Navbar, Sidebar, AppLayout, StatCard, DashboardCharts, UserTable,
│                 # EmployeeDrawer, ActivityList, CreatePost, PostCard,
│                 # NotificationPanel, Toast, ConfirmDialog, Skeleton, Logo, etc.
├── context/      # AuthContext, ThemeContext, ToastContext
├── hooks/        # useAuth, useTheme, useToast
├── mocks/        # Sample data + mock service handlers (used when VITE_USE_MOCK=true)
├── pages/        # Login, Register, Dashboard, Employees, SocialFeed, Analytics,
│                 # Profile, Notifications, Settings, NotFound
├── services/     # endpoints.js, api.js, authService.js, dashboardService.js,
│                 # employeeService.js, postService.js, notificationService.js
├── styles/       # CSS variable tokens & modular stylesheets (no UI framework)
└── utils/        # validation, formatDate, formatDuration, tableHelpers,
                  # feedHelpers, analyticsHelpers (+ unit tests)
```

---

## Scripts & Verification

```bash
# Run unit tests for validation, formatters, table, feed, and analytics helpers
npx tsx --test src/utils/*.test.js

# Type-check / lint
npm run lint

# Build production bundle
npm run build
```
