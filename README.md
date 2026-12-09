# MoodMate – Mood and Wellness Journal

MoodMate is a private mood and wellness journaling application designed for students and adults. It allows users to record their daily moods, write personal journal entries, and reflect on their emotional patterns through AI-powered insights.

## Features

- **User Authentication:** Secure user sign-up and login using Firebase Authentication.
- **Daily Mood Tracking:** Record and monitor daily moods.
- **Personal Journaling:** Write and save private journal entries.
- **AI-Powered Reflection:** Generate personalized mood insights using the Google Gemini API.
- **Weekly Insights:** Reflect on mood patterns over time.
- **Responsive Design:** Accessible through desktop and mobile devices.
- **Cloud Database:** Firebase Firestore for storing application data.

## Technology Stack

**Frontend**
- React
- TypeScript
- Vite

**Backend**
- Node.js
- Express.js

**Database and Authentication**
- Firebase Authentication
- Cloud Firestore

**AI Integration**
- Google Gemini API

**Deployment**
- Render
- GitHub

## How AI Works

MoodMate integrates the Google Gemini API to generate personalized reflections based on users' mood-related information.

The frontend sends mood signals to the backend. The backend securely communicates with the Gemini API and returns generated insights to the application.

The application does not provide medical diagnoses or replace professional support.

## Live Demo

https://moodmate-backend-i53r.onrender.com

## Getting Started

1. Clone the repository:
   `git clone YOUR_GITHUB_REPOSITORY_URL`

2. Navigate to the project directory.

3. Install dependencies:
   `npm install --legacy-peer-deps`

4. Configure the required Firebase settings and backend environment variables.

5. Add your Gemini API key as `GEMINI_API_KEY` in the backend environment. Never expose this key in frontend code or commit it to GitHub.

6. Start the development server using the configured project scripts.

## Project Objective

The objective of MoodMate is to encourage consistent self-reflection and help users understand their mood patterns through a simple, private, and user-friendly digital platform.

---

**Developed as a student project.**
