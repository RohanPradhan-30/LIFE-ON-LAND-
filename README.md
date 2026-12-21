# Life on Land – Environmental Protection System

A modern, responsive environmental protection platform built with **React**, **TypeScript**, **Tailwind CSS**, **Recharts**, and **Firebase (Firestore & Authentication)** for community tree plantation tracking, conservation awareness, and real-time reforestation progress monitoring.

## Core Modules

1. **Tree Plantation Tracking** – Authenticated members can submit new tree plantation records (tree name, location, date, count, notes, and photo), preview local photo uploads, search/filter submissions, edit pending records, delete their own entries, and manage their own profile information.
2. **Environmental Awareness** – Curated editorial guides covering forest protection, biodiversity, tree planting benefits, deforestation risks, wildlife conservation, practical protection tips, and sustainable living.
3. **Progress Monitoring Dashboard** – Interactive Recharts visualizations and summary tables fed directly from verified Firestore records (registered members, total trees planted, monthly progress bar chart, species breakdown chart, individual user contributions, and recent approved activities).
4. **Administrator Console** – Role-protected dashboard to review, approve, reject, or delete plantation records, suspend or restore member accounts, publish/manage awareness articles, load starter community records, review activity logs, and export plantation records to CSV.

## Authentication Setup

- **Google Sign-In** is enabled and works out of the box.
- **Email & Password Registration / Reset** is built into the sign-in screen. To enable Email/Password login alongside Google Sign-In, open your **Firebase Console → Authentication → Sign-in method** and enable **Email/Password**.
- Email verification is required before creating or editing database records so security rules block spoofed accounts.

## Data Collections (`firebase-blueprint.json`)

- `/users/{userId}` – Private profile records (`email`, `mobile`, `role`, `accountStatus`) restricted strictly to the account owner and verified administrators.
- `/publicContributors/{userId}` – Non-PII public member index used for registered user counts and contributor attribution.
- `/admins/{userId}` – Trusted administrator lookup registry.
- `/plantations/{plantationId}` – Tree plantation records with `pending` / `approved` / `rejected` moderation workflow.
- `/awareness/{contentId}` – Published environmental awareness guides.
- `/activityLogs/{activityId}` – Immutable audit timeline of account, plantation, and moderation events.

## Security Rules

Firestore rules are defined in `firestore.rules` and audited with `@firebase/eslint-plugin-security-rules`:

```bash
npx eslint firestore.rules
```

## Development & Build

```bash
npm install
npm run lint
npm run build
```

Deploy directly via AI Studio Publish to obtain a live HTTPS URL.
given live link is here:https://life-on-land-d3uh.onrender.com
