# Namma-Kelsa

A full-stack local labor marketplace mobile application built using React, Capacitor, Express, and SQLite.

Namma-Kelsa helps customers connect with local skilled workers such as plumbers, electricians, painters, carpenters, drivers, gardeners, and more.

---

# Features

## Authentication System

* User registration and login
* JWT-based authentication
* OTP verification flow
* Password reset functionality
* Secure password hashing using bcrypt

## Worker Marketplace

* Worker profile creation
* Skill-based worker listing
* Availability management
* Worker onboarding flow
* Profile image upload support

## Customer Features

* Browse available workers
* View worker profiles
* Hire workers
* Create job requests
* Track job request status

## Job Management

* Create and manage job requests
* Accept/reject job requests
* Mark jobs as completed
* Job scheduling support

## Reviews & Ratings

* Customer reviews for workers
* Worker ratings system
* Review history

## Mobile App Support

* Android application using Capacitor
* Responsive UI design
* Native Android deployment support

## Security Features

* Helmet security middleware
* Rate limiting
* CORS protection
* JWT authentication
* Request validation
* File upload validation

---

# Tech Stack

## Frontend

* React
* TypeScript
* Vite
* Tailwind CSS
* Capacitor
* React Router
* Lucide Icons

## Backend

* Node.js
* Express.js
* SQLite
* JWT Authentication
* Multer
* bcryptjs

## Mobile

* Android Studio
* Capacitor Android

---

# Project Structure

```bash
Namma-Kelsa/
│
├── android/                # Android project files
├── src/                    # Frontend source code
├── components/             # Shared components
├── uploads/                # Uploaded worker images
├── server.ts               # Express backend server
├── package.json            # Project dependencies
├── capacitor.config.ts     # Capacitor configuration
├── vite.config.ts          # Vite configuration
└── README.md
```

---

# Installation & Setup

## 1. Clone the Repository

```bash
git clone https://github.com/your-username/Namma-Kelsa.git
cd Namma-Kelsa
```

## 2. Install Dependencies

```bash
npm install
```

## 3. Create Environment Variables

Create a `.env` file in the project root.

Example:

```env
JWT_SECRET=your_secret_key
VITE_API_BASE_URL=http://YOUR_LOCAL_IP:3000/api
```

---

# Running the Project

## Start Backend + Frontend

```bash
npm run dev
```

Server runs on:

```bash
http://localhost:3000
```

---

# Android App Setup

## Sync Capacitor

```bash
npx cap sync android
```

## Run Android App

```bash
npx cap run android
```

---

# Google Maps Setup

1. Create a Google Cloud project
2. Enable:

   * Maps SDK for Android
3. Create an API key
4. Add Android package restrictions
5. Add SHA-1 fingerprint

---

# API Endpoints

## Authentication

* `/api/auth/register`
* `/api/auth/login`
* `/api/auth/verify-register-otp`
* `/api/auth/forgot-password`
* `/api/auth/reset-password`

## Workers

* `/api/workers`
* `/api/workers/me`

## Job Requests

* `/api/job-requests`
* `/api/job-requests/worker`
* `/api/job-requests/customer`

## Reviews

* `/api/reviews`

---

# Screenshots

Add your project screenshots inside a `screenshots` folder and reference them here.

Example:

```md
![Login Screen](screenshots/login.png)
![Home Screen](screenshots/home.png)
![Worker List](screenshots/workers.png)
```

---

# Future Improvements

* Real-time chat system
* Push notifications
* Online payment integration
* Live worker tracking
* Admin dashboard
* PostgreSQL migration
* Cloud deployment

---

# Author

**Sujan S P**

Computer and Communication Engineering

K S Institute of Technology

---

# License

This project is developed for educational and internship purposes.
