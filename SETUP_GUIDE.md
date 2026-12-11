# Setup Guide — EventBook

Follow these steps to run both the backend (`server/`) and frontend (`client/`) locally.

---

## Prerequisites

- **Node.js** v18+ (tested on v26.14.0)
- **npm** v9+
- **MongoDB** (MongoDB Atlas cluster or local MongoDB Community Server)
- **Gmail App Password** (for sending account & booking OTP emails via Nodemailer)

---

## 1. Backend Setup (`server/`)

1. Navigate to the server folder and install dependencies:
   ```bash
   cd server
   npm install
   ```

2. Create a `.env` file in `server/` (you can copy `.env.example`):
   ```env
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/event-booking
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASS=your-gmail-app-password
   JWT_SECRET=your-strong-random-jwt-secret
   ```
   > **MongoDB Atlas Note:** If using `mongodb+srv://...`, make sure your current IP address is whitelisted in **MongoDB Atlas → Network Access** (`0.0.0.0/0` for development or your current IP).

3. Start the backend server:
   ```bash
   # Development (with nodemon)
   npm run dev

   # Production
   npm start
   ```
   You should see:
   - `Server is running on port 5000`
   - `MongoDB connected`

---

## 2. Frontend Setup (`client/`)

1. Open a new terminal, navigate to `client/`, and install dependencies:
   ```bash
   cd client
   npm install
   ```

2. Optional: create `client/.env` if your backend runs on a custom host/port (by default `vite.config.js` proxies `/auth` and `/api` to `http://localhost:5000`):
   ```env
   VITE_API_URL=http://localhost:5000
   ```

3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   Open **http://localhost:5173** in your browser.

4. Build for production:
   ```bash
   npm run build
   ```

---

## 3. Creating an Admin User

User registration (`POST /auth/register`) always creates accounts with `role: "user"`. To promote an account to admin for accessing `/admin` and event/booking management:

1. Register and verify the account via `/register` and `/verify-otp`.
2. Update the user document in MongoDB:
   ```js
   db.users.updateOne(
     { email: "your-admin@example.com" },
     { $set: { role: "admin", isVerified: true } }
   )
   ```
3. Sign out and sign back in on the frontend so the new JWT contains `role: "admin"`.

---

## 4. Testing with Postman

Import `eventbooking-postman_collection` into Postman. Set the `baseUrl` collection variable (`http://localhost:5000`) and run the requests in order:
1. `Auth → Register` → check email for OTP → `Auth → Verify OTP` (or `Auth → Login`).
2. Copy the returned `token` into the `token` (user) or `adminToken` (admin) collection variable.
3. Create an event as admin, send booking OTP as user, book the event, and confirm the booking as admin.
