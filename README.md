# PulseWorks AI

A full-stack, role-based workspace task manager built with React, Express, MongoDB/Mongoose, JWT, and bcrypt.

## Run locally

Terminal 1:

```powershell
npm --prefix server run dev
```

Terminal 2:

```powershell
npm --prefix client run dev
```

Open `http://localhost:5173`.

The API uses MongoDB at `mongodb://localhost:27017/pulseworks` by default from `server/.env`. It can fall back to in-memory demo mode only if `MONGO_URI` is removed.

Create a new account through the signup screen. The first account is a `member`; change its role in MongoDB to `admin` to access `/admin`.
