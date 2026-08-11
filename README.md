<h1 align="center">🎮 Gamification Routba</h1>

<p align="center">
  A gamification-driven productivity platform built as a Final Year Project (PFE) for a <em>Licence Professionnelle en Ingénierie Informatique</em>.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-38BDF8?logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Supabase-2-3ECF8E?logo=supabase&logoColor=white" alt="Supabase" />
</p>

---

## 📖 About

**Gamification Routba** is a web application that applies gamification mechanics (XP, levels, achievements, streaks, leaderboards) to daily routines and productivity habits. The goal is to motivate users to build consistent routines through a rewarding, game-like experience.

This project was developed as a **PFE (Projet de Fin d'Études)** for a *Licence Professionnelle en Ingénierie Informatique*.

---

## ✨ Features

- 🏆 **XP & Levelling System** — Earn experience points by completing tasks and routines
- 🔥 **Streak Tracking** — Build daily streaks and never lose your momentum
- 🎯 **Achievements & Badges** — Unlock rewards for reaching milestones
- 📊 **Analytics Dashboard** — Visualize your progress with charts and stats
- 🏅 **Leaderboards** — Compete with other users and rank up
- 📋 **Task & Routine Management** — Create, organize, and prioritize your daily habits
- 🌙 **Dark Mode** — A sleek, modern dark UI out of the box

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 19 + TypeScript |
| Build Tool | Vite 8 |
| Styling | Tailwind CSS v4 |
| Routing | React Router DOM v7 |
| State Management | Zustand |
| Charts | Recharts |
| Animations | Framer Motion |
| Drag & Drop | dnd-kit |
| Icons | Lucide React |
| Backend / Database | Supabase (PostgreSQL + Auth + Realtime) |
| PDF Export | jsPDF + html2canvas |
| Excel Export | XLSX |

---

## 🚀 Getting Started

### Prerequisites

- Node.js ≥ 18
- npm ≥ 9
- A [Supabase](https://supabase.com) project

### 1. Clone the repository

```bash
git clone https://github.com/houssambouktab/gamification-routba.git
cd gamification-routba
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy the example env file and fill in your Supabase credentials:

```bash
cp .env.example .env
```

Open `.env` and set:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key-here
```

> ⚠️ **Never commit your `.env` file.** It is listed in `.gitignore`.

### 4. Run the development server

```bash
npm run dev
```

The app will be available at `http://localhost:5173`.

---

## 📁 Project Structure

```
src/
├── app/          # Router configuration & global providers
├── assets/       # Static assets (images, fonts, icons)
├── components/
│   ├── ui/       # Base UI elements (buttons, inputs, modals, …)
│   ├── layout/   # Shell components (sidebar, topbar, footer)
│   └── [feature]/# Feature-scoped components
├── hooks/        # Custom React hooks
├── lib/          # Utility functions, constants, Supabase client setup
├── pages/        # Route-level page components
├── store/        # Zustand global state stores
├── styles/       # Global CSS & theming
└── types/        # TypeScript interfaces & types
```

---

## 📜 Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the local development server |
| `npm run build` | Build the production bundle |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint |

---

## 📄 License

This project is developed for academic purposes as a **Final Year Project (PFE)**. All rights reserved.

---

<p align="center">Built with ❤️ for a <em>Licence Professionnelle en Ingénierie Informatique</em> PFE</p>
