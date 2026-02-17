# Wix Contacts Manager Dashboard

## What Is This App?

The **Wix Contacts Manager Dashboard** is a local web tool that lets a Wix site owner view, add, edit, and delete their site's contacts directly from a browser — without ever opening the Wix admin panel.

It connects to the **Wix REST API v4** using a personal API token and communicates through a local proxy server that handles authentication and CORS restrictions.

---

## File Structure

```
Task4-ContactManager/
├── credentials.json                    ← Your Wix API credentials (keep private!)
├── wix-contacts-dashboard.html  ← The dashboard UI (open this in your browser)
├── README.md                           ← This file
└── dummyServer/
    ├── server.js                       ← Local Express proxy server
    ├── package.json                    ← Node.js project config
    ├── tests.js                        ← Automated test suite
    └── run.bat                         ← Double-click to start the server
```

---

## Requirements

- **Node.js** v18 or later — [Download here](https://nodejs.org)
- A **Wix account** with an API token that has "Wix Contacts & Members" permissions
- A modern browser (Chrome, Edge, Firefox)

---

## Setup (First Time Only)

### Step 1 — Install dependencies

Open a terminal inside the `dummyServer` folder and run:

```bash
npm install
```

### Step 2 — Fill in your credentials

Edit `credentials.json` (located in the `Downloads` folder, next to `dummyServer`):

```json
{
  "accountId": "your-wix-account-id",
  "siteId":    "your-wix-site-id",
  "apiToken":  "IST.eyJ..."
}
```

| Field       | Where to find it |
|-------------|-----------------|
| `accountId` | Wix dashboard → Account Settings
| `siteId`    | Wix dashboard URL of Your Site (Wix Studio) → `manage.wix.com/dashboard/{siteId}/...` |
| `apiToken`  | Wix dashboard → Account Settings → API Keys → Create key with "Wix Contacts & Members" scope |

---

## How to Run

### Option A — Double-click
Double-click `dummyServer/run.bat`. A terminal window opens showing:
```
Server listening on port 9514...
Wix API proxy available at http://localhost:9514/wix/*
```

### Option B — Terminal
```bash
cd dummyServer
npm start
```

Then open `wix-contacts-dashboard.html` in your browser. The dashboard connects automatically.

> **Important:** The server must keep running while you use the dashboard. Do not close the terminal window.

---

## How to Use the Dashboard

### Viewing Contacts
The dashboard loads all your Wix site contacts automatically on startup. Each contact shows their name (with avatar initial), email, and phone number.

### Searching
Type in the search box to filter contacts in real time by name, email, or phone.

### Adding a Contact
1. Click **+ Add Contact**
2. Fill in all fields (First Name, Last Name, Email, Phone are all required)
3. Click **Save Contact**
4. The list refreshes automatically after 2 seconds (Wix index delay)

### Editing a Contact
1. Click **Edit** on any contact row
2. Update the fields
3. Click **Save Contact**

### Deleting a Contact
1. Click **Delete** on any contact row
2. Confirm the popup dialog

### Refreshing the List
Click **↺ Refresh** at any time to reload contacts from Wix.

---

## How to Run Tests

With the server already running on port 9514, open a **second terminal** and run:

```bash
cd dummyServer
npm test
```

You will see a report like:

```
═══════════════════════════════════════════
  Wix Contacts Manager — Server Test Suite
═══════════════════════════════════════════

▶  Group 1: Server Availability
  ✅  PASS  Server responds on port 9514

▶  Group 2: CORS Headers
  ✅  PASS  OPTIONS preflight returns 200
  ✅  PASS  Access-Control-Allow-Origin header is present
  ✅  PASS  Access-Control-Allow-Methods includes PATCH and DELETE
  ✅  PASS  Access-Control-Allow-Headers includes wix-account-id and wix-site-id

▶  Group 3: Test Endpoints
  ✅  PASS  GET /test_get_method returns 200 with text body
  ✅  PASS  GET /test_get_method forwards query params
  ✅  PASS  POST /test_post_method returns 201 with JSON body
  ✅  PASS  PUT /test_put_method returns 201 with JSON body
  ✅  PASS  DELETE /test_delete_method returns 201 with JSON body

▶  Group 4: Credentials Endpoint
  ✅  PASS  GET /credentials returns JSON object
  ✅  PASS  GET /credentials returns accountId and siteId when file exists

▶  Group 5: Wix API Proxy
  ✅  PASS  /wix/* route is handled (does not 404 at proxy level)
  ✅  PASS  /wix/* proxy forwards Authorization header

═══════════════════════════════════════════
  Results: 14 passed, 0 failed out of 14 tests
═══════════════════════════════════════════
```

---

## Architecture

```
Browser (file://)
    │
    │  fetch("http://localhost:9514/wix/contacts/v4/...")
    ▼
Express Proxy Server (port 9514)
    │  Adds auth headers, forwards request
    │
    │  HTTPS → www.wixapis.com
    ▼
Wix REST API v4
    │
    └─ Returns JSON → proxy → browser
```

The proxy is needed because browsers block direct requests from `file://` pages to external APIs (CORS policy). The local server acts as a trusted middleman.

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Dashboard stuck on "Connecting..." | Start the server (`npm start` or `run.bat`) |
| 403 Forbidden error | Check that your API token has "Wix Contacts & Members" permission |
| 401 Unauthorized | API token is invalid or expired — generate a new one in Wix dashboard |
| New contact doesn't appear immediately | Wait 2 seconds — Wix search index has a small propagation delay |
| Changes not visible after edit | Hard-refresh the browser: **Ctrl+Shift+R** |
| Port already in use | Kill the old process: open PowerShell and run `Stop-Process -Id (Get-NetTCPConnection -LocalPort 9514).OwningProcess` |

---

*Built with Vibe Coding at Wix · Powered by Claude Code*
