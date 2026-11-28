# Ask Nafeesa

A Muslimah daily companion mobile application built with React Native, Expo, and Supabase—designed to support daily worship, fiqh-aware menstrual cycle tracking, Islamic event schedules, and AI-assisted consultation with live admin escalation.

## Features

- **Location-Based Prayer Times & Tracking:** Automatic 5-daily prayer schedules based on device coordinates, countdown timer, daily prayer check-ins, and customizable local adzan reminders.
- **Fiqh-Aware Menstrual & Nifas Cycle Calendar:** Interactive cycle logging with daily blood tracking, typical cycle configuration, and automated H-2 and end-of-cycle reminders.
- **Islamic Events & Kajian:** Browse upcoming events, view details, and set personal H-1 and 1-hour local reminders.
- **AI & Admin Consultation:** Interactive consultation chat powered by AI with seamless escalation to human admins, complete with a dedicated admin dashboard for managing chats, events, and users.
- **Push & Local Notifications:** Hybrid notification system combining local scheduled alarms and remote push notifications via Expo Push API, Firebase Cloud Messaging (FCM V1), and Supabase Edge Functions, with per-category toggles in the profile settings.

## Tech Stack

- **Framework:** React Native, Expo (SDK 58), Expo Router
- **Language:** TypeScript
- **Styling:** NativeWind v4, Tailwind CSS
- **Backend & Database:** Supabase (Auth, PostgreSQL, Row Level Security, Edge Functions, Database Webhooks)
- **State & Data Fetching:** TanStack React Query, Zustand
- **Notifications:** `expo-notifications`, Firebase Cloud Messaging (FCM V1)

## Project Structure

```text
ask-nafeesa/
├── assets/                 # App icons, splash screen, and static images
├── src/
│   ├── app/                # File-based routing (auth, user tabs, admin)
│   ├── components/         # Reusable UI components
│   ├── constants/          # Theme and app constants
│   ├── features/           # Feature modules (auth, buddy, chat, cycle, events, prayer, profile, users)
│   ├── hooks/              # Custom hooks including notification listeners
│   ├── lib/                # Supabase client initialization
│   └── services/           # Notification scheduling and preference management
├── supabase/
│   └── functions/          # Supabase Edge Functions (push-notifications)
├── app.json                # Expo configuration
├── eas.json                # EAS Build profiles
└── schema.sql              # Database schema reference