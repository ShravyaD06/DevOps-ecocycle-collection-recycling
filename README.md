# EcoCycle | E-Waste Collection & Recycling Management System

A full-stack DevOps subject project aligned with **UN SDG 12: Responsible Consumption and Production**. It helps users submit e-waste collection requests and track progress while administrators manage collection and recycling workflows.

## Problem statement

Electronic waste from phones, computers, batteries, chargers and appliances is often discarded without safe collection. People may not know where to take unwanted devices, and collection requests can be difficult to coordinate or track. Improper disposal can contribute to pollution and loss of recoverable materials.

EcoCycle provides a centralized web application where users can register, submit pickup requests, receive a unique tracking ID and follow request progress. Administrators can review requests, update collection status and monitor basic operational statistics.

## Objectives

- Make responsible e-waste collection easier to request.
- Maintain a digital record of collection requests.
- Provide transparent request status tracking.
- Help administrators coordinate pickup and recycling stages.
- Promote reuse, repair, safe handling and responsible recycling.
- Demonstrate a practical CI/CD and containerization workflow.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js, Express.js, REST API |
| Database | SQLite via better-sqlite3 |
| Authentication | JWT and bcrypt password hashing |
| Security basics | Helmet, CORS, rate limiting, input validation |
| DevOps | Git, GitHub Actions, Docker, Docker Compose |
| Testing | Node.js built-in test runner |

## Features

### User
- Create account and log in.
- Submit a pickup request with category, device, quantity, condition, address, PIN code and preferred date.
- Receive a unique tracking code.
- View previous requests and their current statuses.
- Track a request by tracking code.
- Log out.

### Administrator
- Dedicated administrator role.
- View request totals, pending items, collected devices and recycled requests.
- Search by tracking code, customer or device.
- Filter requests by status.
- Update status: Pending, Approved, Pickup Scheduled, Collected, Recycled or Rejected.
- Add an administrator note.

### Platform
- Responsive landing page and dashboard.
- SQLite persistent storage.
- Password hashing and signed JWT authentication.
- Health-check endpoint.
- Rate limiting and security headers.
- Docker container and persistent Docker volume.
- GitHub Actions test workflow.

## Project structure

```text
ewaste-collection-recycling/
├── .github/workflows/ci.yml
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
├── scripts/init-db.js
├── src/
│   ├── db.js
│   ├── middleware/auth.js
│   └── routes/
│       ├── auth.js
│       ├── requests.js
│       └── admin.js
├── tests/health.test.js
├── data/                 # created automatically; database is not committed
├── .env.example
├── Dockerfile
├── docker-compose.yml
├── package.json
├── server.js
└── README.md
```

## Run locally

Requirements: Node.js 20 or later and npm.

1. Extract the ZIP and open the project folder in VS Code.
2. Open a terminal in the project folder.
3. Install packages:

   ```bash
   npm install
   ```

4. Create your environment file:

   **Windows CMD**
   ```cmd
   copy .env.example .env
   ```

   **PowerShell / macOS / Linux**
   ```bash
   cp .env.example .env
   ```

5. Edit `.env` and replace `JWT_SECRET` with a long random secret. Keep `.env` private.
6. Start the application:

   ```bash
   npm start
   ```

7. Open `http://localhost:3000`.

The SQLite database is created automatically in `data/ewaste.db`.

### Demo administrator

- Email: `admin@ecocycle.demo`
- Password: `Admin@12345`

Change this demo credential and the JWT secret before any real deployment. For a classroom demo, register a normal user account to test the user workflow.

## Docker run

Docker Desktop must be installed and running.

1. Copy `.env.example` to `.env` and set a strong `JWT_SECRET`.
2. From the project directory:

   ```bash
   docker compose up --build -d
   ```

3. Visit `http://localhost:3000`.
4. View logs:

   ```bash
   docker compose logs -f
   ```

5. Stop:

   ```bash
   docker compose down
   ```

The named Docker volume `ewaste-data` persists the SQLite database when the container is recreated.

## API reference

All request and response bodies use JSON. Protected routes require:

`Authorization: Bearer <JWT_TOKEN>`

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| POST | `/api/auth/register` | Public | Create account |
| POST | `/api/auth/login` | Public | Log in |
| GET | `/api/auth/me` | User | Current profile |
| POST | `/api/requests` | User | Create pickup request |
| GET | `/api/requests/mine` | User | List own requests |
| GET | `/api/requests/track/:code` | Owner | Track own request |
| GET | `/api/admin/stats` | Admin | Dashboard statistics |
| GET | `/api/admin/requests` | Admin | Search/filter all requests |
| PATCH | `/api/admin/requests/:id` | Admin | Update status and note |

### Example request body

```json
{
  "category": "Mobile Phones",
  "device_name": "Old Android phone",
  "quantity": 1,
  "condition": "Damaged",
  "address": "Example street, Example area",
  "city": "Bengaluru",
  "postal_code": "560001",
  "pickup_date": "2026-12-01",
  "notes": "Screen is damaged"
}
```

## Testing

```bash
npm test
```

The included automated test checks that the health endpoint returns a successful service response.

## DevOps workflow demonstrated

1. Developer makes changes locally.
2. Source code is committed and pushed to GitHub.
3. GitHub Actions checks out the repository, installs dependencies and runs tests.
4. A passing workflow provides a basic quality gate before merge.
5. Docker packages the application and runtime into a repeatable container.
6. Docker Compose runs the app with persistent database storage.

### Suggested viva explanation

"EcoCycle is a full-stack e-waste collection and recycling management system. The frontend is developed using HTML, CSS and JavaScript. Node.js and Express provide REST APIs, and SQLite stores users and collection requests. JWT is used for authentication and bcrypt hashes passwords. For DevOps, we use Git and GitHub for version control, GitHub Actions for continuous integration and automated testing, and Docker with Docker Compose for containerization and deployment."

## Important scope and production notes

This is a classroom-ready prototype, not a live waste-collection service. It does not connect to actual recycling partners, verify recycler licenses, send SMS/email notifications, process payments, or dispatch vehicles. The public impact figures should be based on verified collection data before being used as real-world claims. The demo admin account must be secured before deployment.

For a production release, add stronger admin provisioning, CSRF protection if cookie authentication is introduced, audit logs, database backups, HTTPS, secret management, stricter validation, monitoring, and a verified recycler/collection-partner integration.
