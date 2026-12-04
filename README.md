# 🐍 PyHero — Python Course Platform (Zero se Hero, 45 Days)

**PyHero** ek market-ready, fully static course platform hai — 45 din ka complete Python course
(Hinglish medium) ke saath. Koi backend nahi, koi login nahi — kholo aur seekhna shuru karo.

## ✨ Features

| Feature | Detail |
|---|---|
| 🗺️ **Structured Roadmap** | 8 phases, 45 days — basics se final projects tak |
| 📚 **45 Full Lessons** | Teaching script, board work, live demos, questions, test, homework |
| 📊 **Dashboard** | Progress ring, stats, phase-wise progress, continue-where-you-left |
| ✅ **Progress Tracking** | Lesson checklists + day completion — `localStorage` mein private save |
| 🔍 **Instant Search** | `Ctrl+K` ya `/` — saare 45 lessons ka full-text search |
| 📝 **Quiz Engine** | 6 phase quizzes, instant scoring + explanations, best-score tracking |
| 🏆 **Certificate** | Course complete karo → personalized certificate generate + PNG download |
| 🌙 **Dark / Light Theme** | Formal light-first design, optional dark mode — preference save hoti hai |
| 📱 **PWA + Offline** | Service worker — ek baar khologe toh offline bhi chalega |
| 🚀 **Zero Build Step** | Pure HTML/CSS/JS — koi framework, koi npm install nahi |

## 📁 Structure

```
pyhero-platform/
├── index.html          # Marketing landing page + roadmap
├── dashboard.html      # Progress dashboard (ring, stats, phases)
├── quizzes.html        # Quiz engine (6 tests)
├── certificate.html    # Certificate generator (canvas → PNG)
├── 404.html            # Custom 404
├── lessons/            # 45 day-wise lesson pages (day1.html … day45.html)
├── css/style.css       # Design system v2 (formal, light-first + dark mode)
├── js/
│   ├── main.js         # Platform engine (theme, search, progress, quiz, cert)
│   ├── data.js         # Course metadata (8 phases, 45 lessons)
│   ├── quizzes.js      # Quiz bank
│   └── search-index.js # Full-text search index
├── assets/             # Favicon + cover images
├── manifest.json       # PWA manifest
├── sw.js               # Service worker (offline support)
├── netlify.toml        # Deploy config (Netlify)
├── vercel.json         # Deploy config (Vercel)
└── robots.txt / sitemap.xml
```

## 🚀 Local Run

```bash
cd pyhero-platform
python3 -m http.server 8080
# → http://localhost:8080
```

> Direct file kholna (`file://`) bhi chal jayega, lekin search index fetch aur service worker
> ke liye local server better hai.

## 🌐 Deploy (Free)

**Netlify:** folder drag-drop karo [app.netlify.com/drop](https://app.netlify.com/drop) pe — done.

**GitHub Pages:**
```bash
cd pyhero-platform
git init && git add . && git commit -m "PyHero v1.0"
git branch -M main
git remote add origin https://github.com/<username>/pyhero.git
git push -u origin main
# Settings → Pages → Branch: main → Save
```

**Vercel:** `vercel.json` included hai — `vercel deploy` ya dashboard import.

## 🧑‍🎓 Course Phases

1. **Foundations** (Day 1–8) — variables, loops, patterns, strings, lists
2. **Functions & Clean Code** (Day 9–13)
3. **Errors, Files & Modules** (Day 14–17)
4. **Object Oriented Programming** (Day 18–24) + mini project
5. **Advanced Python** (Day 25–30)
6. **Data Science Libraries** (Day 31–36) — NumPy, Pandas, Matplotlib
7. **Real-World Libraries** (Day 37–42) — APIs, Web, DB, GUI, Automation
8. **Final Projects & Career** (Day 43–45) — Git, capstone project

## 📄 License

Course content © original author. Platform code MIT — jaisi chaho use karo.
