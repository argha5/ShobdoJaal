# ShobdoJaal (শব্দজাল)

Smart BCS Memorization & Spaced Repetition Web App built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Recharts**, and optional **Supabase** cloud sync.

## Source Material Extraction Summary

All **58 study material images** were inspected and extracted:
- **3,518** raw extracted entries
- **3,420** unique study items
- **98** duplicates automatically detected & flagged (preserved in Library)
- **13** unclear entries flagged for manual review (instead of guessing)

### Automatically Discovered Topics (9)
1. **Idioms, Phrases & Proverbs** (236 unique)
2. **One-Word Substitution & Root Words** (357 unique)
3. **English Vocabulary & Synonyms/Antonyms** (14 unique)
4. **বাংলা বাগধারা** (698 unique)
5. **এক কথায় প্রকাশ** (606 unique)
6. **বাংলা বিপরীত শব্দ** (701 unique)
7. **বাংলা সমার্থক শব্দ** (171 unique)
8. **প্রায় সমোচ্চারিত শব্দ (Homophones)** (173 unique)
9. **পারিভাষিক শব্দ (A–Z)** (464 unique)

## Features
- **First-Visit Goal Setup**: Configure total days, daily target (20/30/40), start date, and reminder with automatic feasibility warnings & suggestions.
- **SM-2 Spaced Repetition**: Tracks `new`, `learning`, `needs_revision`, `almost_mastered`, and `mastered` (requires multiple successful recalls across separate days).
- **Cumulative Examination System**: Daily practice test, 2-day cumulative test, weekly revision test, full-topic exam, and final comprehensive exam (must be explicitly submitted).
- **Interactive Practice Interface**: Active recall card, Show Answer, I Know It / Don't Know / Easy, English pronunciation (Web Speech API), keyboard shortcuts, and immediate retry queue for missed items.
- **Dashboard & Analytics**: Streak, remaining days, daily progress chart, topic-wise accuracy chart, and dedicated **Weak Items** collector.
- **Library / OCR Editor**: Search, filter unclear/duplicates, add/edit/delete entries, and JSON Export/Import backup.
- **Bilingual UI & Theme**: Primary Bengali UI with English toggle (`বাং / EN`) and Light/Dark mode.
- **Persistence**: Works out-of-the-box with persistent browser storage, and includes a ready-to-use `supabase/schema.sql` for cross-device cloud sync on Vercel.

## Quick Start

```bash
npm install
npm run dev
```

## Vercel & Supabase Deployment
1. Push this repository to GitHub (raw `*.jpg` study images are excluded via `.gitignore`).
2. Import into Vercel and deploy.
3. *(Optional)* Create a Supabase project, run `supabase/schema.sql` in the SQL Editor, and add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in Vercel Environment Variables.
