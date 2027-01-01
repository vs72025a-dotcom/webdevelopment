# 🎬 Kathachitra — Cinematic AI Filmmaking Studio

**कथाचित्र · An interactive studio that turns a story into a complete cinematic AI film.**

Built from the *Universal Cinematic AI Filmmaking — Master Prompt*: seven strictly gated phases, bilingual Hindi + English communication, 140–150 WPM runtime math, production-ready character / scene / video prompts, and continuity checks — all in pure HTML, CSS and JavaScript. No build step, no dependencies, no account.

---

## ✨ What it does

**🎯 Phase 1 — Intake**
A respectful bilingual greeting and the only two questions that matter: the main topic / story / idea, and the estimated duration. Optional context (film language, genre — *only if the story requires it*, pasted source material, visual-style note). Duration presets 5 / 10 / 15 / 20 / 23 / 30 min with the matching word-count target shown live.

**🪝 Phase 2 — Hook, Prologue & Story Architecture**
- 13 opening devices from the prompt (imagination hook, consequence-first, mystery, contradiction…)
- Hook builder with the seven ingredients: Curiosity + Mystery + Contrast + Emotion + Stakes + Scale + Narrative Promise
- Prologue builder with the 7 things the audience must be able to do, plus the "why / how" question and the transition into the past / origin
- Story architecture: premise, logline, emotional core, central conflict, character journeys, major story beats, act structure, climax, emotional payoff

**📜 Phase 3 — Complete Master Script**
- Section-based narration (OPENING HOOK + PROLOGUE, PART 1, PART 2, CLIMAX, ENDING — renameable, addable)
- Live word count, estimated runtime at 140 WPM and 150 WPM, target range from the duration, and a visual word bar with the target zone marked
- Narration do / avoid lists and the "no artificial word filling" rule

**🎞️ Phase 4 — Detailed Scene-by-Scene Screenplay**
- Scene cards with the prompt's exact format: `दृश्य 1: [Title] | [Time] | [Duration]`, स्थान, दृश्य विवरण, नरेशन, संवाद, ध्वनि / वातावरण, संक्रमण
- Live timecode (start → end per scene), total screen time vs target, and a consistency warning when the timings drift

**🧑‍🎨 Phase 5 — Character & Environment Design**
- Character bible: age, face, skin, eyes, hair, body, distinguishing features, personality, costume, materials, colours, jewellery, footwear, cultural detail, props, lighting, camera
- Environment bible: architecture, geography, materials, vegetation, weather, lighting, palette, cultural detail, atmosphere, continuity rules
- Every character and location automatically gets production-ready English image prompts — characters one, locations the four mandatory shots (Establishing Wide, Medium Narrative, Close-Up Detail, Dynamic Cinematic Shot)
- Reference image upload (auto-compressed, stored in the browser) and a gallery of all references

**🖼️ Phase 6 — Scene-by-Scene Image Prompts**
- One prompt per shot, built from the approved screenplay, characters and environments
- Structured fields: character, action / performance, environment, cinematography (shot type, camera position, angle, lens, composition, foreground / background, depth), lighting, colour / rendering, output parameters
- The prompt quality rule (WHO + WHERE + WHAT + EMOTION + POSE + CAMERA + LENS + LIGHTING + ATMOSPHERE + COLOR + COMPOSITION + RENDERING STYLE), the lens map and 16:9 / Midjourney parameters
- Scene image upload slot per shot

**🎥 Phase 7 — Image-to-Video Prompts**
- Character / facial / body / camera / environmental / atmospheric movement, emotional performance, timing, ending frame
- Conditional dialogue rule per shot: **Visual only** · **Narration** · **Character dialogue**
- "ONE PRIMARY ACTION + SUBTLE SECONDARY MOTION" and the do-not-change list baked into every prompt
- 14-point continuity checklist (identity, age, face, hairstyle, costume, props, location, architecture, lighting, weather, time, emotional state, chronology, visual continuity)

**📦 Production package**
- Full production bible export as Markdown (`.md`), project JSON export / import, print-to-PDF, "copy all prompts"
- **Subtitles (.srt)** timed from scene durations, and a **shot list (.csv)** with every prompt
- Runtime, scene, shot and approval summary

---

## 🚀 Advanced tools

**🎞️ Multi-film workspace**
Every film is its own project: create, duplicate, rename, switch and delete from the menu. Projects autosave independently and survive reloads.

**↶ Undo / redo**
40-step undo history across the whole studio — `Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`, `Ctrl/Cmd+Y`, or the ↶ ↷ buttons. Typing inside a field keeps the browser's native undo.

**🎚️ Pacing engine**
Every scene is measured against the words that fit its duration at 145 WPM (the middle of 140–150). Each scene gets an *On pace / Too fast / Too slow / No words* verdict, a bar against its capacity, plus narration coverage ("how much of the master script is actually placed in scenes") and timing drift against the target duration.

**⚡ Auto shot list**
One click builds shots from the screenplay — 1, 2 or 3 per scene — pulling the shot type, lens, composition, environment lighting and any character names found in the scene text. Scenes that already have shots are skipped.

**✨ AI image generation**
Every character, environment and shot image slot has a **Generate** button that sends its live prompt to an image model and drops the result straight into the slot:
- **Pollinations** — free, no key, works out of the box
- **OpenAI-compatible endpoint** — paste any base URL, model and key (OpenAI, Azure, OpenRouter, local vLLM…)

Keys stay in your browser and are never exported with the project.

**📜 Master Prompt reference**
The complete source prompt, rendered in-app with copy / download buttons — every gate and rule in the studio traces back to it.

---

## 🔒 Approval gates (never skipped)

Each of Phases 2–7 ends with a bilingual approval gate using the exact question from the Master Prompt. The next phase stays **locked** until you approve — and if you edit approved content afterwards, the gate flips to *Needs re-approval*. A **director override** toggle in the menu unlocks everything for demos only.

---

## 🛠️ Prompt builders

Prompts are assembled live from your fields — no prompt is written twice. They always include the Core Visual Aesthetic (hyper-realistic cinematic mythological realism, Unreal Engine 5 / Octane-quality render, 16:9), the scene's lighting and lens, and the approved character references for continuity. Every prompt has a one-tap **Copy** button.

---

## 🚀 Run

No install needed — serve the folder:

```bash
cd webdevelopment
python3 -m http.server 8000
# open http://localhost:8000
```

Or open `index.html` directly in a browser. Everything is stored in `localStorage` (`kathachitra_v1`) and works offline apart from the Google Fonts stylesheet.

---

## 🗂️ Structure

```
index.html      → app shell: top bar, phase rail, menu drawer, modal, toasts
styles.css      → cinematic design system (dark + daylight themes, responsive, print)
js/data.js      → phases, gates, opening devices, aesthetic fragments, continuity,
                  the Master Prompt reference text, default + demo state
js/app.js       → state, routing, rendering, prompt builders, runtime math,
                  exports, image handling, persistence
docs/universal-cinematic-ai-filmmaking-master-prompt.md
                → the source prompt as clean Markdown (same text the in-app
                  reference view renders)
```

---

## 🧪 Try this

1. Open the app → **✨ Load demo film** → walk through all seven phases
2. Change the duration in Phase 1 → watch the Phase 3 word target and runtime bar move
3. Edit the hook in Phase 2 → the approval gate flips to *Needs re-approval*
4. Add a character in Phase 5 → its image prompt writes itself; upload a reference image
5. Add a shot in Phase 6 → pick characters and an environment → the shot prompt assembles
6. In Phase 4, watch the pacing card: every demo scene sits *on pace* and narration coverage reads 100%
7. In Phase 6, clear the shots and hit **⚡ Generate shot list** to rebuild them from the screenplay
8. In Phase 5, press **✨ Generate** on a character to create its reference image
9. Approve Phase 7 → **📦 Export & Continuity** unlocks → download the production bible, `.srt` subtitles or the shot-list `.csv`
10. Menu → **New film** to start a second project; use ↶ ↷ (or Ctrl+Z) to step back through edits
11. Switch the header to **हिं** or **दोनों** — every label, question and gate is bilingual

---

## ⌨️ Shortcuts

- `Ctrl/Cmd + S` — save now
- `Ctrl/Cmd + Z` / `Ctrl/Cmd + Shift + Z` — undo / redo
- `Esc` — close menu / rail
- `EN · हिं · दोनों` — switch the interface between English, Hindi and both

---

## 📜 The Master Prompt rules implemented

- Agent → user communication is always **Hindi + English**; the film's own narration / dialogue follows the language you choose
- Every story is treated independently — genres are never assumed
- Phase 2 designs the strongest opening, hook, prologue and architecture before any script is written
- Phase 3 targets **140–150 spoken words per minute** and must be the actual story, not a summary
- Phase 4 converts the approved narration without rewriting it
- Phase 5 generates the character references and stops for approval
- Phase 6 writes and generates every shot, then stops for approval
- Phase 7 preserves the approved image exactly and prefers one primary action plus subtle secondary motion
- Source material you paste is treated as the primary source and never silently simplified

See the in-app **📜 Master Prompt** view for the full text.