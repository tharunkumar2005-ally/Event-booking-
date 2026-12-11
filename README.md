# EventBook — Full-Stack Event Booking Platform

A full-stack **MERN** event discovery and OTP-verified ticket booking application. Users can browse events, verify accounts via email OTP, reserve seats with booking OTP verification, and manage reservations, while admins can create/update/delete events and confirm bookings.

---

## Tech Stack

- **Backend (`server/`)**: Node.js, Express 5, MongoDB + Mongoose 9, JWT (`jsonwebtoken`), `bcryptjs`, `nodemailer`, `cors`, `dotenv`
- **Frontend (`client/`)**: React 19, Vite 6, React Router 7, Axios, Lucide React

---

## Project Structure

```text
event booking/
├── client/                          # React + Vite frontend
│   ├── src/
│   │   ├── api/client.js            # Axios client & API helpers
│   │   ├── components/              # Navbar, EventCard, ProtectedRoute
│   │   ├── context/                 # AuthContext, ToastContext
│   │   ├── pages/                   # Events, EventDetail, Auth, MyBookings, AdminDashboard
│   │   ├── styles/index.css         # Application styles
│   │   ├── utils/format.js          # Date, currency, and fallback helpers
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js               # Dev proxy for /auth and /api
├── server/                          # Express + Mongoose backend
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── bookingController.js
│   │   └── eventController.js
│   ├── middleware/auth.js           # JWT protect & admin guards
│   ├── models/
│   │   ├── Bookings.js
│   │   ├── Event.js
│   │   ├── OTP.js                   # 5-minute TTL OTP records
│   │   └── User.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── booking.js
│   │   └── events.js
│   ├── utils/email.js               # Nodemailer Gmail SMTP helpers
│   ├── .env.example
│   ├── index.js
│   └── package.json
├── eventbooking-postman_collection  # Postman v2.1 API collection
├── SETUP_GUIDE.md                   # Step-by-step setup & testing guide
└── .gitignore
```

---

## Features

- **OTP Email Verification**: 6-digit expiring OTPs (5-minute TTL) for account registration and event booking requests.
- **Role-Based Access Control**:
  - **User**: Browse/filter events, request booking OTP, book events, view personal bookings, and cancel bookings.
  - **Admin**: Create, edit, and delete events; view all bookings; mark payment status (`paid` / `non_paid`) and confirm bookings (automatically decrements `availableSeats` and emails the attendee).
- **Seat Inventory Integrity**: Automatically decrements `availableSeats` upon admin confirmation and restores `availableSeats` when a confirmed booking is cancelled.

---

## API Endpoints

### Auth (`/auth`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/auth/register` | Public | Register a new user & send verification OTP |
| `POST` | `/auth/verifyotp` | Public | Verify email OTP and return JWT |
| `POST` | `/auth/login` | Public | Authenticate user (resends OTP if unverified) |

### Events (`/api/events`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/events` | Public | List events (optional `?category=` and `?ticketPrice=`) |
| `GET` | `/api/events/:id` | Public | Get single event details |
| `POST` | `/api/events` | Admin | Create an event |
| `PUT` | `/api/events/:id` | Admin | Update an event |
| `DELETE` | `/api/events/:id` | Admin | Delete an event |

### Bookings (`/api/bookings`)
| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/bookings/send-otp` | Auth | Send 6-digit booking OTP to logged-in user |
| `POST` | `/api/bookings` | Auth | Create a pending booking (`{ eventId, otp }`) |
| `GET` | `/api/bookings/my` | Auth | Get current user's bookings |
| `GET` | `/api/bookings` | Admin | Get all bookings across users |
| `PUT` | `/api/bookings/:id/confirm` | Admin | Confirm booking (`{ paymentStatus }`) & email attendee |
| `DELETE` | `/api/bookings/:id` | Owner / Admin | Cancel booking & restore seat if confirmed |

---

## Quick Start

See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for full environment configuration, MongoDB Atlas setup, and run commands.
