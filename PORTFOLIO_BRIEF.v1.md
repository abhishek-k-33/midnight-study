# Project Brief: "The Midnight Study" — Portfolio Website

## Who I am
I'm Abhishek, a **full-stack web developer who is design-first**. This is my personal portfolio. It must feel like an Awwwards-level, scroll-driven, interactive experience, not a template. It should reflect my five interests: **cats, chess, learning languages, reading books, and music**.

GitHub: https://github.com/abhishek-k-33

---

## The Core Concept
The whole site is **one warm, lamp-lit room at night** (my study). The visitor scrolls and the camera slowly moves through this room. Every object in the room shows a different side of me.

**My cat is the guide.** It walks ahead to whatever section comes next, so visitors always know where to look. The cat appears throughout the entire site and ties everything together.

---

## Sections (in scroll order)

### 1. Hero — The Cat Wakes Up 🐱
- The site opens on the room at night. The cat is **asleep on my keyboard**.
- As the user starts scrolling, the cat **wakes up and stretches**, and the camera **pushes in toward the desk**.
- The greeting text **cycles through "Hello" in different languages/scripts**: Hello, こんにちは, नमस्ते, Bonjour, Hola, 안녕하세요, etc.

### 2. About — The Bookshelf 📚
- A **bookshelf** where each **book spine is one chapter of my story**:
  - "Origins"
  - "Education"
  - "Experience"
  - "What I believe about design"
- **Clicking a book** makes it **slide out of the shelf** and open with a **page-flip animation** showing that chapter's content.
- One book on the shelf is the **"Currently Reading"** book — it **glows** and shows live data (see Live Data section).

### 3. Projects — The Chessboard ♟️ (the centrepiece)
- Projects are displayed as **pieces on a chessboard**. Each piece type represents a kind of project:
  - **Queen** → my biggest / flagship full-stack project
  - **Knights** → creative or experimental work (they make "tricky moves")
  - **Rooks** → solid backend or system projects
  - **Pawns** → small tools and experiments
- **Hovering a piece** shows its **legal moves highlighted** on the board (real chess movement rules for that piece type).
- **Clicking a piece** makes it **move**, then the **board flips around** to reveal that project's **case study**.
- Project titles can be named after **chess openings** (e.g. "The Sicilian", "Queen's Gambit") as a playful touch.
- A small **scoresheet** near the board shows my **Lichess rating and last game** (live data).

### 4. Skills — Languages I Speak 🌏
- My tech stack is presented **as languages I speak**, with fluency levels, for example:
  - "JavaScript — Native"
  - "React — Fluent (C1)"
  - "Rust — Beginner (N5)"
- (Use a mix of CEFR levels like A1–C2 / Native and JLPT levels like N5–N1 for fun.)
- Skills are shown as a **stack of flashcards** that **flip when clicked**.
- A **sticky note** on the desk shows my **language-learning streak** counter (live data).

### 5. Music — The Record Player 🎵 (atmosphere, present across the site)
- A **record player sits on the desk**.
- **Clicking it** starts **optional lo-fi ambient music** (off by default; must be user-initiated).
- The **vinyl spins faster when the visitor scrolls faster** — spin speed is tied to scroll velocity.
- The record player shows my **Spotify "Now Playing"** (live data).

### 6. Contact — "Your Move." ✉️
- The **cat walks over to an envelope** on the desk.
- Heading: **"Your move."**
- Main button: **"Offer a draw (let's collaborate)"** → opens the contact form / email.

---

## Cat Behaviours (site-wide)
- **Paw prints follow the cursor** as a trail.
- If the visitor **stops moving for a while (idle)**, the cat **knocks a pen off the desk**, like a real cat would.
- **Easter egg:** typing **"meow"** anywhere on the page makes the cat react.
- The cat **walks ahead to the next section** as the user scrolls (acts as the guide).

---

## The "Full Stack" Part — Live Data
The room must be filled with **real live data** to prove backend skills, not just animations:

| Object in room | Live data | Source |
|---|---|---|
| Scoresheet near chessboard | Lichess rating + last game | Lichess public API |
| Record player | Spotify "Now Playing" | Spotify Web API (OAuth refresh token, server-side) |
| Glowing book on shelf | "Currently Reading" book | My own database (editable via admin) |
| Sticky note on desk | Language-learning streak | My own database (editable via admin) |

- Build a **small admin panel** (protected, only for me) to update: currently reading book, language streak, projects, and About chapters.
- All API keys/secrets stay **server-side** (environment variables). Never expose them to the client.
- Cache external API responses (e.g. revalidate every few minutes) and show a graceful fallback if an API is down.

---

## Design Direction
- **Colours:**
  - Midnight navy (background / night)
  - Warm lamp amber (light, highlights, accents)
  - Cream paper (books, pages, cards)
  - A **subtle checkerboard pattern** as a recurring motif across the site
- **Fonts:**
  - An elegant **serif** for the "book" feeling — e.g. **Fraunces** or **Instrument Serif**
  - A **monospace** font for **chess notation and code**
- **Visual style:** a **2.5D illustrated room** — flat layered illustrations with depth/parallax — **not full 3D**. It should load fast, feel **hand-crafted**, and suit a design-first portfolio.
- Mood: cozy, warm, quiet, a little playful.

---

## Tech Stack
- **Next.js** (App Router) + TypeScript
- **GSAP + ScrollTrigger** for scroll-driven animations (camera movement, cat walking, section transitions)
- **Lenis** for smooth scrolling
- **Framer Motion** (optional) for small UI interactions (flashcard flips, hover states)
- A database for the admin-editable content (e.g. PostgreSQL/Supabase or SQLite + Prisma — choose something simple)
- API routes / server actions for Lichess, Spotify, and admin data

---

## Quality Requirements
- **Performance:** fast first load; lazy-load heavy illustrations; optimise images (SVG/WebP).
- **Responsive:** must work well on mobile. On small screens, simplify the camera movement and the chessboard interaction (tap instead of hover) but keep the room concept.
- **Accessibility:** respect `prefers-reduced-motion` (reduce/disable heavy scroll animations), keyboard navigation for books/chess pieces/flashcards, alt text, good contrast.
- **Audio:** never autoplay; music only starts when the user clicks the record player, with a clear mute control.
- **SEO:** proper meta tags, Open Graph image of the room.

---

## Suggested Build Order
1. Project setup (Next.js, TypeScript, GSAP, Lenis), design tokens (colours, fonts), and the base room layout with placeholder illustrations.
2. Hero: sleeping cat, wake-up on scroll, camera push-in, multilingual "Hello".
3. Bookshelf About section with slide-out + page-flip.
4. Chessboard Projects section: pieces, legal-move highlights on hover, move + board-flip into case study.
5. Skills flashcards with fluency levels.
6. Record player with optional music and scroll-speed-linked spin.
7. Contact section ("Your move." + "Offer a draw").
8. Cat behaviours site-wide: guide walking, paw-print cursor trail, idle pen knock, "meow" easter egg.
9. Backend: database, admin panel, Lichess + Spotify integrations, live data in the room.
10. Polish: responsiveness, reduced motion, accessibility, performance, SEO.

Use **placeholder illustrations and placeholder content** where my real assets/content aren't ready, and keep them easy to swap later. Ask me before making any major change to this concept.
