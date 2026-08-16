# Sage — AI Listening Companion

This is a project I built to practice full-stack development with an AI API — React on the
frontend, Node/Express on the backend, talking to OpenAI. I wanted something a bit more
interesting than a to-do app, so I went with a mental-health-adjacent chat companion, since it
forces you to actually think about UX and safety instead of just wiring up an API call.

**Quick disclaimer (important, not just legal cover-my-back stuff):** Sage is NOT a real
therapist and I'm not claiming it is one. It's an AI chat companion for listening/venting, and
it's built to constantly nudge people toward actual professional help and crisis lines if
things get serious. I put in two separate safety layers for this (more below) because I didn't
want to just slap a disclaimer in the README and call it done.

## What it's built with
- **Frontend:** React + Vite. Custom CSS (no Tailwind/component library) — went for a calm
  "quiet room" vibe with deep indigo, parchment, rose/sage/gold colours, and Fraunces + Work
  Sans fonts. Also added a little 4-7-8 guided breathing overlay because it felt like a nice
  feature that actually fits the theme instead of just being decoration.
- **Backend:** Node + Express, calls OpenAI's `gpt-4o-mini`. Keeps chat history per session
  in memory (so no database — good enough for a demo, wouldn't survive a server restart).
- **Safety stuff:** the system prompt tells the model not to diagnose/prescribe and to point
  people to real help. On top of that there's a basic keyword check that catches self-harm
  language and ALWAYS shows crisis line info (988 in the US/Canada, Samaritans in the UK),
  regardless of what the model would've said. Figured it's better not to rely purely on the
  model getting it right every time.

## How to run it

### 1. Backend
```bash
cd server
npm install
cp .env.example .env   # then paste your OPENAI_API_KEY in .env
npm run dev             # http://localhost:3001
```

### 2. Frontend
```bash
cd client
npm install
npm run dev              # http://localhost:5173, proxies /api calls to the backend
```

Then just open http://localhost:5173 in the browser.

## Things I'd add if I kept working on this
- Swap the in-memory session store for something like Redis or Postgres so chats don't
  disappear on restart
- Mood check-ins (rate your day 1-5) with a little chart over time
- More grounding exercises beyond just the breathing thing (5-4-3-2-1 technique etc.)
- Rate limiting on `/api/chat` so one person can't rack up a huge OpenAI bill
- Might write up the two-layer safety approach as its own short doc — feels like the kind of
  thing that's worth explaining properly rather than burying in a README

## Disclaimer
Built for uni/portfolio purposes, not a real clinical tool. Hasn't been reviewed by anyone
with actual mental health qualifications, so please don't deploy this as an actual service
without a lot more thought around data protection, legal stuff, and proper oversight. It also
sends whatever's typed into the chat to OpenAI's API, worth keeping in mind.
