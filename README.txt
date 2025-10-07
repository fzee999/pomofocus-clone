FocusLab — Pomodoro + Stopwatch clone (LocalStorage)
=====================================================

Features implemented:
- Analog clock showing current New York time (America/New_York) using canvas.
- Two slots: Work and Break. Each slot can be independently set to 'Timer' or 'Stopwatch'.
- Timer mode: configurable minutes, auto-saves session when timer finishes.
- Stopwatch mode: Start/Pause/Stop/Reset; saves session when stopped.
- Sessions stored in localStorage under key 'fl_sessions'.
- Reports view: recent sessions, bar chart for last 5 buckets of daily/weekly/monthly/yearly aggregates.
- Stats: total time displayed, best max/min work session, daily streak count.

How to use:
- Open index.html in a browser. No build step required.
- Use the Work / Break selectors to choose Timer or Stopwatch.
- When a Timer finishes it auto-saves a session. For Stopwatch, press Stop to save the session.
- Reports view aggregates and displays last 5 buckets.

Notes & suggestions:
- This app is a client-only demo. For production: use backend, user accounts, secure storage.
- Charting can be enhanced with Chart.js or D3 for interactivity and tooltips.
- Streak logic: counts consecutive days with at least one 'work' session.
- Timezone handling is approximate for drawing analog hands; digital NY time shown via Intl API.

Files:
- index.html — main UI
- style.css — styling
- app.js — application logic (vanilla JS)
- README.txt — this file

Enjoy!