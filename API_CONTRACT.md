# Kintra Frontend API Contract

This document specifies every HTTP endpoint expected by the Kintra React frontend so you can implement your Node.js + Express + MongoDB backend to match seamlessly.

All endpoint paths are centralized in `src/services/endpoints.js`. Every service function uses the exact same signature in both Demo mode (`VITE_USE_MOCK=true`) and Live mode (`VITE_USE_MOCK=false`).

---

## 1. Base Configuration, Auth & CORS

- **Default Base URL**: `http://localhost:5000` (configured via `VITE_API_BASE_URL` in `.env`)
- **Default Auth Strategy**: HttpOnly cookie (`axios` sends `withCredentials: true` on every request)
- **Switching to Bearer JWT**:
  1. Open `src/services/api.js` and change `export const AUTH_STRATEGY = 'cookie';` to `'jwt'`.
  2. Return `{ user, token }` from `POST /api/auth/login`. The frontend stores `token` and automatically attaches `Authorization: Bearer <token>` on subsequent requests.

### Recommended Express CORS Setup (for HttpOnly cookies)
```js
app.use(
  cors({
    origin: 'http://localhost:3000',
    credentials: true,
  })
);
```

### Standard Error Response Shape
When returning any `4xx` or `5xx` error, use:
```json
{
  "message": "Human-readable error explanation",
  "code": "OPTIONAL_MACHINE_CODE",
  "fieldErrors": {
    "email": "Optional per-field validation message"
  }
}
```

- Any `401 Unauthorized` response on protected routes automatically clears the client auth state and redirects the user to `/login`.
- Timestamps should be ISO-8601 strings (e.g. `"2026-11-30T13:45:00.000Z"`). The frontend computes session durations strictly from backend timestamps (`loginAt`, `lastActiveAt`, `endedAt`).

---

## 2. Authentication Endpoints

### `POST /api/auth/register`
Creates a new employee account. The frontend **never** sends `confirmPassword`.

- **Request (`application/json` when no profile image is attached)**:
```json
{
  "name": "Elena Vance",
  "email": "elena.vance@kintra.io",
  "password": "Password123!"
}
```
- **Request (`multipart/form-data` when an optional profile photo is selected)**:
  - `name` (string, required)
  - `email` (string, required)
  - `password` (string, required)
  - `avatar` (file, optional — image/jpeg, image/png, image/webp)

- **Response (`201 Created`)**:
```json
{
  "message": "Account created successfully.",
  "user": {
    "id": "emp_01",
    "name": "Elena Vance",
    "email": "elena.vance@kintra.io",
    "role": "Employee",
    "department": "General",
    "title": "Team Member",
    "bio": "",
    "avatarUrl": "",
    "status": "offline",
    "createdAt": "2026-11-30T10:00:00.000Z",
    "lastLoginAt": null,
    "lastActiveAt": null,
    "totalLoginSeconds": 0
  }
}
```
- **Errors**: `400 Bad Request` (validation), `409 Conflict` (duplicate email).

---

### `POST /api/auth/login`
Authenticates an employee, sets the HttpOnly session cookie (or returns `token` in JWT mode), and records a new session login timestamp.

- **Request (`application/json`)**:
```json
{
  "email": "elena.vance@kintra.io",
  "password": "Password123!",
  "rememberMe": true
}
```
- **Response (`200 OK`)**:
```json
{
  "message": "Signed in successfully.",
  "user": {
    "id": "emp_01",
    "name": "Elena Vance",
    "email": "elena.vance@kintra.io",
    "role": "Admin",
    "department": "People Operations",
    "title": "VP of Workplace Experience",
    "bio": "Building calm, transparent internal systems.",
    "avatarUrl": "",
    "status": "online",
    "createdAt": "2025-02-14T09:30:00.000Z",
    "lastLoginAt": "2026-11-30T13:50:00.000Z",
    "lastActiveAt": "2026-11-30T13:50:00.000Z",
    "totalLoginSeconds": 482400,
    "postsCount": 18,
    "likesReceived": 146
  }
}
```
*(Optional: include `"token": "<jwt>"` if using JWT strategy.)*
- **Errors**: `401 Unauthorized` (invalid email or password).

---

### `POST /api/auth/logout`
Clears the HttpOnly auth cookie, marks the active session ended, and sets employee status to `offline`.

- **Request**: Empty body.
- **Response (`200 OK`)**:
```json
{
  "message": "Signed out successfully."
}
```

---

### `GET /api/auth/me`
Returns the currently authenticated employee for session rehydration on page reload.

- **Response (`200 OK`)**:
```json
{
  "user": {
    "id": "emp_01",
    "name": "Elena Vance",
    "email": "elena.vance@kintra.io",
    "role": "Admin",
    "department": "People Operations",
    "title": "VP of Workplace Experience",
    "bio": "Building calm, transparent internal systems.",
    "avatarUrl": "",
    "status": "online",
    "createdAt": "2025-02-14T09:30:00.000Z",
    "lastLoginAt": "2026-11-30T13:50:00.000Z",
    "lastActiveAt": "2026-11-30T13:50:00.000Z",
    "totalLoginSeconds": 482400,
    "postsCount": 18,
    "likesReceived": 146
  }
}
```
- **Errors**: `401 Unauthorized` when not signed in.

---

### Optional Account Endpoints (Graceful "Needs Backend" Handling)
If these two routes are not implemented yet, the frontend displays a clear `"Needs backend endpoint"` alert instead of failing silently.

- **`PATCH /api/auth/me`** — Updates profile fields (`name`, `title`, `department`, `bio`, optional `avatar` via `multipart/form-data` or `removeAvatar: true` in JSON). Returns `{ "message": "...", "user": { ... } }`.
- **`PATCH /api/auth/password`** — Updates password. Request JSON: `{ "currentPassword": "...", "newPassword": "..." }` (never sends `confirmPassword`). Returns `{ "message": "Password updated successfully." }`.

---

## 3. Dashboard & Analytics Endpoints

### `GET /api/dashboard/stats`
Returns metrics for the 8 dashboard KPI cards.

- **Response (`200 OK`)**:
```json
{
  "totalUsers": {
    "value": 128,
    "changePercent": 8.4,
    "description": "Registered workspace accounts"
  },
  "currentlyActiveUsers": {
    "value": 34,
    "changePercent": 14.2,
    "description": "Active in the last 15 minutes"
  },
  "loggedInToday": {
    "value": 91,
    "changePercent": 6.8,
    "description": "Unique sign-ins since midnight"
  },
  "newUsersToday": {
    "value": 7,
    "changePercent": 16.7,
    "description": "New accounts created today"
  },
  "totalPosts": {
    "value": 342,
    "changePercent": 11.3,
    "description": "Published updates in the feed"
  },
  "totalComments": {
    "value": 1284,
    "changePercent": 9.5,
    "description": "Replies across team discussions"
  },
  "averageSessionDuration": {
    "valueSeconds": 3420,
    "changePercent": 4.1,
    "description": "Mean duration per active session"
  },
  "activeSessions": {
    "value": 41,
    "changePercent": -2.4,
    "description": "Open authenticated browser sessions"
  }
}
```

---

### `GET /api/dashboard/registrations`
Returns time-series registration counts for charts.

- **Query Parameters**:
  - `period`: `"daily" | "weekly" | "monthly"` (default `"daily"`)
  - `startDate`: optional `YYYY-MM-DD`
  - `endDate`: optional `YYYY-MM-DD`
- **Response (`200 OK`)**:
```json
{
  "period": "daily",
  "series": [
    {
      "label": "Nov 29",
      "isoDate": "2026-11-29T00:00:00.000Z",
      "registrations": 4
    },
    {
      "label": "Nov 30",
      "isoDate": "2026-11-30T00:00:00.000Z",
      "registrations": 7
    }
  ]
}
```

---

### `GET /api/dashboard/activity`
Returns time-series active users, logins, feed engagement (likes + comments), and the recent activity stream.

- **Query Parameters**:
  - `period`: `"daily" | "weekly" | "monthly"`
  - `startDate`: optional `YYYY-MM-DD`
  - `endDate`: optional `YYYY-MM-DD`
- **Response (`200 OK`)**:
```json
{
  "period": "daily",
  "series": [
    {
      "label": "Nov 30",
      "isoDate": "2026-11-30T00:00:00.000Z",
      "activeUsers": 91,
      "logins": 148,
      "likes": 224,
      "comments": 72
    }
  ],
  "recentActivity": [
    {
      "id": "act_01",
      "type": "post",
      "actorId": "emp_03",
      "actorName": "Priya Nair",
      "actorDepartment": "Product Design",
      "message": "published a design system update in the workplace feed.",
      "createdAt": "2026-11-30T13:48:00.000Z"
    }
  ]
}
```
*(Supported `recentActivity[].type` values: `"post" | "comment" | "like" | "login" | "registration"`.)*

---

### `GET /api/dashboard/sessions`
Returns employee online/offline session list with backend timestamps for duration calculation.

- **Query Parameters**:
  - `status`: `"all" | "online" | "offline"` (optional, default `"all"`)
- **Response (`200 OK`)**:
```json
{
  "sessions": [
    {
      "id": "sess_emp_01",
      "userId": "emp_01",
      "name": "Elena Vance",
      "email": "elena.vance@kintra.io",
      "role": "Admin",
      "department": "People Operations",
      "avatarUrl": "",
      "status": "online",
      "loginAt": "2026-11-30T08:15:00.000Z",
      "lastActiveAt": "2026-11-30T13:52:00.000Z",
      "endedAt": null
    }
  ],
  "summary": {
    "online": 8,
    "offline": 6,
    "total": 14
  }
}
```

---

## 4. Employee Directory Endpoints

### `GET /api/employees`
Returns paginated, searchable, filterable, and sortable employees.

- **Query Parameters**:
  - `search`: string (matches name, email, department, or title)
  - `role`: `"all" | "Admin" | "Manager" | "Employee"`
  - `status`: `"all" | "online" | "offline"`
  - `dateFrom`: optional `YYYY-MM-DD` (registration date >=)
  - `dateTo`: optional `YYYY-MM-DD` (registration date <=)
  - `sortBy`: `"name" | "role" | "createdAt" | "status" | "lastLoginAt" | "totalLoginSeconds"`
  - `sortOrder`: `"asc" | "desc"`
  - `page`: number (default `1`)
  - `limit`: number (default `8`)
- **Response (`200 OK`)**:
```json
{
  "employees": [
    {
      "id": "emp_01",
      "name": "Elena Vance",
      "email": "elena.vance@kintra.io",
      "role": "Admin",
      "department": "People Operations",
      "title": "VP of Workplace Experience",
      "bio": "Building calm, transparent internal systems.",
      "avatarUrl": "",
      "status": "online",
      "createdAt": "2025-02-14T09:30:00.000Z",
      "lastLoginAt": "2026-11-30T08:15:00.000Z",
      "lastActiveAt": "2026-11-30T13:52:00.000Z",
      "totalLoginSeconds": 482400,
      "postsCount": 18,
      "likesReceived": 146
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 8,
    "total": 14,
    "totalPages": 2,
    "hasNext": true,
    "hasPrev": false
  }
}
```

---

### `GET /api/employees/:id`
Returns a single employee's full profile details.

- **Response (`200 OK`)**:
```json
{
  "employee": {
    "id": "emp_01",
    "name": "Elena Vance",
    "email": "elena.vance@kintra.io",
    "role": "Admin",
    "department": "People Operations",
    "title": "VP of Workplace Experience",
    "bio": "Building calm, transparent internal systems.",
    "avatarUrl": "",
    "status": "online",
    "createdAt": "2025-02-14T09:30:00.000Z",
    "lastLoginAt": "2026-11-30T08:15:00.000Z",
    "lastActiveAt": "2026-11-30T13:52:00.000Z",
    "totalLoginSeconds": 482400,
    "postsCount": 18,
    "likesReceived": 146
  }
}
```
- **Errors**: `404 Not Found`.

---

### `GET /api/employees/:id/activity`
Returns recent activity events for a specific employee (shown in the Employee Details Drawer).

- **Response (`200 OK`)**:
```json
{
  "employeeId": "emp_01",
  "activities": [
    {
      "id": "hist_login_emp_01",
      "type": "login",
      "actorName": "Elena Vance",
      "message": "signed in to Kintra Web Workspace.",
      "createdAt": "2026-11-30T08:15:00.000Z"
    }
  ]
}
```

---

## 5. Social Feed — Posts, Likes & Comments

### `GET /api/posts`
Returns paginated workplace posts sorted newest first.

- **Query Parameters**:
  - `filter`: `"all" | "mine" | "recent" | "saved"` (optional, default `"all"`)
  - `topic`: optional topic string (e.g. `"Engineering"`, `"Company News"`)
  - `page`: number (default `1`)
  - `limit`: number (default `4`)
- **Response (`200 OK`)**:
```json
{
  "posts": [
    {
      "id": "post_01",
      "authorId": "emp_01",
      "author": {
        "id": "emp_01",
        "name": "Elena Vance",
        "role": "Admin",
        "department": "People Operations",
        "avatarUrl": ""
      },
      "text": "Thank you to everyone who joined our Q4 Product & Engineering Summit!",
      "imageUrl": "http://localhost:5000/uploads/summit.jpg",
      "topic": "Company News",
      "likesCount": 5,
      "likedByMe": true,
      "commentsCount": 2,
      "sharesCount": 3,
      "createdAt": "2026-11-30T13:15:00.000Z",
      "updatedAt": null
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 4,
    "total": 7,
    "totalPages": 2,
    "hasNext": true,
    "hasPrev": false
  }
}
```

---

### `POST /api/posts`
Creates a new workplace post.

- **Request (`application/json` when no image is attached)**:
```json
{
  "text": "Excited to share our Q1 roadmap!",
  "topic": "Company News"
}
```
- **Request (`multipart/form-data` when an image is attached)**:
  - `text` (string)
  - `topic` (string, optional)
  - `image` (file — image/jpeg, image/png, image/webp, image/gif)

- **Response (`201 Created`)**:
```json
{
  "post": {
    "id": "post_1733000000000",
    "authorId": "emp_01",
    "author": {
      "id": "emp_01",
      "name": "Elena Vance",
      "role": "Admin",
      "department": "People Operations",
      "avatarUrl": ""
    },
    "text": "Excited to share our Q1 roadmap!",
    "imageUrl": "http://localhost:5000/uploads/roadmap.png",
    "topic": "Company News",
    "likesCount": 0,
    "likedByMe": false,
    "commentsCount": 0,
    "sharesCount": 0,
    "createdAt": "2026-11-30T14:00:00.000Z",
    "updatedAt": null
  }
}
```

---

### `GET /api/posts/:id`
Returns a single post by ID.
- **Response (`200 OK`)**: `{ "post": { ... } }`

---

### `PUT /api/posts/:id`
Updates a post's text. **Author only** (`403 Forbidden` otherwise).
- **Request (`application/json`)**:
```json
{
  "text": "Updated post text."
}
```
- **Response (`200 OK`)**: `{ "post": { ... } }` (with updated `updatedAt` ISO timestamp).

---

### `DELETE /api/posts/:id`
Deletes a post and its associated comments. **Author only** (`403 Forbidden` otherwise).
- **Response (`200 OK`)**:
```json
{
  "message": "Post deleted.",
  "id": "post_01"
}
```

---

### `POST /api/posts/:id/like` and `DELETE /api/posts/:id/like`
Likes or unlikes a post for the authenticated user (idempotent).

- **Response (`200 OK`)**:
```json
{
  "postId": "post_01",
  "likedByMe": true,
  "likesCount": 6
}
```
*(For `DELETE /api/posts/:id/like`, return `"likedByMe": false` and the decremented `"likesCount"`.)*

---

### `GET /api/posts/:id/comments`
Returns comments for a specific post in chronological order.

- **Response (`200 OK`)**:
```json
{
  "comments": [
    {
      "id": "cmt_01",
      "postId": "post_01",
      "authorId": "emp_02",
      "author": {
        "id": "emp_02",
        "name": "Marcus Chen",
        "department": "Engineering",
        "avatarUrl": ""
      },
      "text": "Great summary — thanks for sharing!",
      "createdAt": "2026-11-30T13:28:00.000Z",
      "updatedAt": null
    }
  ]
}
```

---

### `POST /api/posts/:id/comments`
Adds a comment to a post.

- **Request (`application/json`)**:
```json
{
  "text": "Looking forward to the next sprint."
}
```
- **Response (`201 Created`)**:
```json
{
  "comment": {
    "id": "cmt_1733000000001",
    "postId": "post_01",
    "authorId": "emp_01",
    "author": {
      "id": "emp_01",
      "name": "Elena Vance",
      "department": "People Operations",
      "avatarUrl": ""
    },
    "text": "Looking forward to the next sprint.",
    "createdAt": "2026-11-30T14:05:00.000Z",
    "updatedAt": null
  },
  "commentsCount": 3
}
```

---

### `PUT /api/comments/:id`
Edits a comment's text. **Author only** (`403 Forbidden` otherwise).

- **Request (`application/json`)**:
```json
{
  "text": "Edited comment text."
}
```
- **Response (`200 OK`)**: `{ "comment": { ... } }`

---

### `DELETE /api/comments/:id`
Deletes a comment. **Author only** (`403 Forbidden` otherwise).

- **Response (`200 OK`)**:
```json
{
  "id": "cmt_01",
  "postId": "post_01",
  "commentsCount": 2
}
```

---

## 6. Notifications Endpoints

### `GET /api/notifications`
Returns the authenticated user's notifications and current unread count.

- **Response (`200 OK`)**:
```json
{
  "notifications": [
    {
      "id": "notif_01",
      "type": "liked",
      "actorName": "Amina Okafor",
      "message": "liked your post \"Q4 All-Hands & Winter Summit Schedule\".",
      "read": false,
      "createdAt": "2026-11-30T13:45:00.000Z",
      "link": "/feed"
    }
  ],
  "unreadCount": 3
}
```
*(Supported `type` values: `"liked" | "commented" | "new_employee" | "shared"`.)*

---

### `PATCH /api/notifications/:id/read`
Marks a single notification as read.

- **Response (`200 OK`)**:
```json
{
  "notification": {
    "id": "notif_01",
    "type": "liked",
    "actorName": "Amina Okafor",
    "message": "liked your post \"Q4 All-Hands & Winter Summit Schedule\".",
    "read": true,
    "createdAt": "2026-11-30T13:45:00.000Z",
    "link": "/feed"
  },
  "unreadCount": 2
}
```
