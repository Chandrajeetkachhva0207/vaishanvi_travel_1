# Vaishnavi Travels — Full-Stack Duty & Fleet Management

A full-stack digital duty, fleet, driver, customer, and expense management application built with **React 19 + TanStack Start + TypeScript** on the frontend, **Node.js + Express 5 + TypeScript** on the backend, and **MySQL 8.0** (`project_db`) as the primary relational database.

---

## Architecture Overview

- **Frontend (`src/`)**: TanStack Start / TanStack Router, React 19, TanStack Query, Radix UI, Tailwind CSS v4, `signature_pad`, `jspdf`, Sonner.
- **Backend (`server/src/`)**: Express 5 RESTful API using a layered MVC architecture (`config/`, `db/`, `middleware/`, `validators/`, `services/`, `controllers/`, `routes/`).
- **Database (`database/schema.sql`)**: MySQL 8.0 relational schema (`project_db`) with 9 normalized tables, foreign keys, unique constraints, check constraints, and indexes.
- **Authentication & RBAC**: JWT bearer authentication (`jsonwebtoken`) + bcrypt password hashing (`bcryptjs`) with role-based access control (`admin` and `driver`).

---

## MySQL Database Schema (`project_db`)

| Table                 | Purpose                                                                            |
| --------------------- | ---------------------------------------------------------------------------------- |
| `users`               | Authenticated user accounts (`admin`, `driver`) with bcrypt password hashes        |
| `customers`           | Company/customer directory records                                                 |
| `drivers`             | Driver profiles, license numbers, active status, optional link to `users.id`       |
| `vehicles`            | Fleet vehicles, unique registration numbers, fuel type, category, seating capacity |
| `duties`              | Duty assignments, schedule, route, odometer readings, timestamps, status           |
| `fuel_transactions`   | Fuel entries linked to duties and vehicles with receipt URLs                       |
| `duty_expenses`       | Parking, toll, and other expenses linked to duties with receipt URLs               |
| `customer_signatures` | Customer approval signature image data (`data:image/png;base64,...`) per duty      |
| `duty_slips`          | Generated sequential digital duty slip records (`VS-YYYY-XXXX`)                    |

---

## Setup & Installation

### 1. Prerequisites

- Node.js `>= 20` and npm
- MySQL Server `8.0+` running on `localhost:3306`

### 2. Install Dependencies

```sh
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env` in the project root and set your MySQL `root` password and a strong `JWT_SECRET`:

```sh
copy .env.example .env
```

`.env` values:

```env
PORT=4000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_root_password
DB_NAME=project_db

JWT_SECRET=replace_with_a_secure_random_32_plus_character_secret
JWT_EXPIRES_IN=7d

VITE_API_BASE_URL=/api
```

### 4. Create Database & Seed Initial Data

Run the schema migration and seed script (reads credentials from `.env`):

```sh
npm run db:setup
```

Or run individually:

```sh
npm run db:migrate
npm run db:seed
```

You can also run `database/schema.sql` directly in MySQL Workbench or the `mysql` CLI:

```sh
mysql -u root -p < database/schema.sql
```

### 5. Run the Application

Start both the Express API server (`http://localhost:4000`) and Vite frontend (`http://localhost:8080` or `http://localhost:5173`, check the URL printed by Vite):

```sh
npm run dev:all
```

Or start them in separate terminals:

```sh
# Terminal 1 - Backend API
npm run dev:backend

# Terminal 2 - Frontend Web App
npm run dev:frontend
```

### 6. Access the Application

Open the local URL printed by Vite in your browser (typically `http://localhost:8080` or `http://localhost:5173`).

Seeded development accounts:

- **Admin**: `admin@vaishnavitravels.com` / `Admin@123`
- **Driver**: `rajesh@vaishnavitravels.com` / `Driver@123`

You can also register new driver accounts at `/register`.

---

## REST API Documentation

Base URL: `http://localhost:4000/api` (or `/api` via Vite dev proxy).
All protected routes require `Authorization: Bearer <jwt_token>`.

### Health & Authentication

| Method | Endpoint             | Access        | Description                                                       |
| ------ | -------------------- | ------------- | ----------------------------------------------------------------- |
| `GET`  | `/api/health`        | Public        | Verifies API and MySQL database connectivity                      |
| `POST` | `/api/auth/register` | Public        | Registers a new `driver` account and creates/links driver profile |
| `POST` | `/api/auth/login`    | Public        | Authenticates user and returns JWT + user profile                 |
| `GET`  | `/api/auth/me`       | Authenticated | Returns current authenticated user                                |
| `POST` | `/api/auth/logout`   | Authenticated | Signs out current session                                         |

### Directories (Drivers, Vehicles, Customers)

| Method   | Endpoint             | Access        | Description                                             |
| -------- | -------------------- | ------------- | ------------------------------------------------------- |
| `GET`    | `/api/drivers`       | Authenticated | Admin: all drivers; Driver: own profile                 |
| `POST`   | `/api/drivers`       | Admin         | Create driver                                           |
| `PUT`    | `/api/drivers/:id`   | Admin         | Update driver                                           |
| `DELETE` | `/api/drivers/:id`   | Admin         | Delete driver (blocked with 409 if assigned to duties)  |
| `GET`    | `/api/vehicles`      | Authenticated | List vehicles                                           |
| `POST`   | `/api/vehicles`      | Admin         | Create vehicle (unique registration enforced)           |
| `PUT`    | `/api/vehicles/:id`  | Admin         | Update vehicle                                          |
| `DELETE` | `/api/vehicles/:id`  | Admin         | Delete vehicle (blocked with 409 if assigned to duties) |
| `GET`    | `/api/customers`     | Admin         | List customers                                          |
| `POST`   | `/api/customers`     | Admin         | Create customer                                         |
| `PUT`    | `/api/customers/:id` | Admin         | Update customer                                         |
| `DELETE` | `/api/customers/:id` | Admin         | Delete customer (blocked with 409 if linked to duties)  |

### Duties & Workflow

| Method   | Endpoint                              | Access                  | Description                                                     |
| -------- | ------------------------------------- | ----------------------- | --------------------------------------------------------------- |
| `GET`    | `/api/duties`                         | Authenticated           | Admin: all duties; Driver: assigned duties only                 |
| `GET`    | `/api/duties/next-code`               | Admin                   | Suggest next `VT-YYYY-XXXX` duty ID                             |
| `GET`    | `/api/duties/:id`                     | Admin / Assigned Driver | Get full duty details, fuel, expenses, signature, slip          |
| `POST`   | `/api/duties`                         | Admin                   | Create an upcoming duty                                         |
| `PUT`    | `/api/duties/:id`                     | Admin                   | Edit an upcoming duty                                           |
| `POST`   | `/api/duties/:id/cancel`              | Admin                   | Cancel an upcoming duty                                         |
| `DELETE` | `/api/duties/:id`                     | Admin                   | Delete an upcoming or cancelled duty                            |
| `POST`   | `/api/duties/:id/start`               | Admin / Assigned Driver | Start duty with starting odometer (`km`)                        |
| `POST`   | `/api/duties/:id/stop`                | Admin / Assigned Driver | Stop ongoing duty with ending odometer (`km >= startKm`)        |
| `POST`   | `/api/duties/:id/fuel`                | Admin / Assigned Driver | Add fuel transaction to ongoing duty                            |
| `DELETE` | `/api/duties/:id/fuel/:fuelId`        | Admin / Assigned Driver | Remove fuel transaction from ongoing duty                       |
| `POST`   | `/api/duties/:id/expenses`            | Admin / Assigned Driver | Add parking/toll/other expense to ongoing duty                  |
| `DELETE` | `/api/duties/:id/expenses/:expenseId` | Admin / Assigned Driver | Remove expense from ongoing duty                                |
| `PUT`    | `/api/duties/:id/signature`           | Admin / Assigned Driver | Save/replace customer PNG signature on ongoing duty             |
| `POST`   | `/api/duties/:id/complete`            | Admin / Assigned Driver | Complete stopped & signed duty and generate `duty_slips` record |

### Reports & Uploads

| Method | Endpoint                          | Access        | Description                                            |
| ------ | --------------------------------- | ------------- | ------------------------------------------------------ |
| `GET`  | `/api/reports/expenses?from=&to=` | Admin         | Aggregated MySQL expense report filtered by start date |
| `POST` | `/api/uploads`                    | Authenticated | Upload receipt image (PNG/JPEG/WebP, max 5 MB)         |
| `GET`  | `/api/uploads/:filename`          | Authenticated | Serve uploaded receipt image securely                  |

---

## Testing & Verification Commands

```sh
npm test            # Frontend unit & routing tests (Vitest)
npm run test:api    # Backend API & MySQL integration tests (Supertest + Vitest)
npm run lint        # ESLint check
npx tsc --noEmit    # Frontend TypeScript check
npx tsc -p server/tsconfig.json --noEmit  # Backend TypeScript check
npm run build       # Production frontend build
```
