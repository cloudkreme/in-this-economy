# In This Economy (ITE) — Complete Project Handoff for Codex

> **Read this file first before modifying anything.** It contains the complete context, competition requirements, architecture, design system, strict DO/DON'T preferences from the user (Veda Suputra), current state, and exact remaining roadmap.

---

## 1. Competition & Project Context
- **Team / User:** Veda Suputra (`ITE TEAM`, Ming Chi University of Technology) — Top 60 Semifinalist of **GIVA Innovation Challenge (GIC) 2026** (Track 3: Digital Transformation & Social Equity).
- **Hard Deadline:** **27 December 2026, 23:59 WITA (UTC+8)**. (Registration fee: IDR 65,000.)
- **Important Links & Reference Files:**
  - Competition Proposal PDF: `C:\Users\frant\.gemini\antigravity\brain\98e564ec-7ce1-44e1-8dde-d73ca321f3b5\.user_uploaded\media_1797969962766_bfee7681.pdf` (`ITE_Team_GIVA_Competition.pdf`)
  - User's Design Portfolio PDF: `C:\Users\frant\.gemini\antigravity\brain\98e564ec-7ce1-44e1-8dde-d73ca321f3b5\.user_uploaded\media_1797971152404_4aa3c873.pdf` (`Portfolio_All_Subjects.pdf`)
  - Project Google Doc: `https://docs.google.com/document/d/1-fqJg-UqkNiY8U1lTmPSzXb6TEkMiTXX0E13RnSQtz0/edit`
  - Semifinal Guidebook Folder: `https://drive.google.com/drive/folders/1N3bnW5zvvOo4zf6QGmMxKCemVnffvrFM?usp=sharing`
  - Official Submission Form: `https://forms.gle/CYAJrGFKxMPjXL186`
- **3 Core Deliverables:**
  1. **Playable Mobile-First Web App Prototype** (`In This Economy / ITE` — `390×844` phone viewport on desktop, `100dvh` on mobile) + Desktop **Educator Analytics Dashboard** (`/educator`).
  2. **Supabase Integration + Live Vercel Deployment** (student accounts so students can revisit past runs/debriefs, class codes, educator auth, and `GEMINI_API_KEY` for AI debriefs). *(Wait for Veda's confirmation that prototype gameplay is finalized before wiring Supabase.)*
  3. **Chapter 3: Method and Solution Design** for the GIC 2026 Semifinal Full Paper (formatting rules: Arial 12 pt, justified, line spacing 1, delete green Writing Guide boxes, table captions above, figure captions below; align with existing Section 4.3 Techno-Economic Assessment & UU PDP No. 27/2022).

---

## 2. Tech Stack & Directory Structure
- **Project Root:** `C:\Users\frant\.gemini\antigravity\scratch\in-this-economy`
- **Stack:** React 19 + TypeScript 5.8 + Vite 6 + Zustand 5 + React Router 7 + Three.js (`three` procedural 3D Roblox dioramas) + Lucide icons + Vercel Serverless API routes (`/api/debrief.ts`, `/api/event.ts`).
- **Build Command:** `npm run build` (`tsc -b && vite build`) — currently compiles with **0 errors**.
- **Dev Command:** `npx vite --port 5173 --host 127.0.0.1` (`http://127.0.0.1:5173/` and `http://127.0.0.1:5173/educator`).

### Key Files
- **UI & Screens:**
  - `src/pages/StudentGamePage.tsx` — Routes between `landing`, `persona`, `budget`, `playing`, `debrief` inside `PhoneFrame.tsx` (`390×844`).
  - `src/pages/EducatorDashboardPage.tsx` — Desktop educator analytics view (`/educator`).
  - `src/components/game/LandingScreen.tsx` — Start screen with `ID | EN` language switcher.
  - `src/components/game/PersonaScreen.tsx` — 2-step character customization (**ZERO preselected defaults**): Gender (`cowok`/`cewek`/`hijab`), Living (`kost`/`ortu`), Economic Tier (`ketat`/`menengah`/`nyaman`), Major dropdown (7 majors with `"Est. biaya tugas/alat ~RpX/bln"` + live 3D preview), Multi-select Hobbies (16 hobbies with live 3D preview).
  - `src/components/game/BudgetScreen.tsx` — **ZERO default slider allocation** (starts `Rp0`, `step={25000}`, colored tracks, fixed `minHeight: 34` hint slot so sliders never jump/disable mid-drag), neutral 3D bar-chart diorama (NO mood spoiler/prescriptive budget warnings), PLUS secondary button **`Lewati alokasi — pakai 1 saldo gabungan aja`** (`startGameUnbudgeted`).
  - `src/components/game/PlayScreen.tsx` — Main Visual Novel × BitLife gameplay loop:
    - Flow: `day_card` (0.55s lock) → `interlude` (if scheduled on turn `0, 3, 5, 8, 11, 14`) → `scene_bridge` (0.55s lock) → `read` (strict typewriter + 0.5s cooldown) → `decide` (strict **2-second** `choicesReady` anti-misclick lock) → `epilogueBeat` (contextual 3D aftermath).
    - Top HUD: Budgeted mode shows 4 columns (`Makan | Jajan | Darurat | Utang`); Unbudgeted mode shows **2 columns only (`Saldo | Utang`)**.
    - Read-only `History` modal (complete chronological log with net balance delta `-Rp150.000` / `+Rp200.000` / `Rp0` per choice, `Kilas Keseharian` + `ADEGAN BERIKUTNYA` divider, never duplicates during `epilogueBeat`, never spoils unread beats).
  - `src/components/game/InsiderTrapModal.tsx` — Interactive Pinjol (`DanaKilat` fake permission flow) & authentic cold Judol slot simulator (**NO "Server X-Ray" spoiler inside simulator**; X-Ray is only revealed on Debrief if player fell for Judol/Pinjol).
  - `src/components/game/DebriefScreen.tsx` — Split-hero layout: unobstructed `255px` 3D ending diorama on top (`Run #` + `Skor` only), seamless solid floor-matched surface below with Ending Title, Financial Archetype, 3 Life Pillars (`SLIK OJK`, `Akademik`, `Relasi`), 2-Month Spending Receipt, Conditional Insider X-Ray Breakdown, Complete Chronological Decisions Log with `Dampak Fatal` highlights, AI Review, and `Main Ulang` (**NO Educator Dashboard button**).
  - `src/components/RobloxDiorama.tsx` & `src/components/sceneGradient.ts` — Persistent flicker-free WebGL 3D Roblox-style blocky dioramas (30+ scenes, dynamic `day | afternoon | night | rain-night` lighting, pale/fair skin tones, gender hair/hijab, contextual NPCs & aftermaths).
- **Simulation Engine & Data:**
  - `src/engine/types.ts` — Core TypeScript interfaces (`GameState`, `ScenarioEvent`, `ScenarioChoice`, `ProbabilisticOutcome`, `FeedEntry`, etc.).
  - `src/engine/gameEngine.ts` — Deterministic financial rules engine, 22-turn 2-month deck director (`getNextEvent`), real-world pricing guard (`KEEP_REAL_PRICE_PREFIXES`), adaptive vulnerability profiling (`impulse_micro`, `gacha_chase`, `social_fomo`, `comfort_coping`, `credit_normalization`), probabilistic outcome roller, snowballing habits, Month 2 allowance credit (`applyMonth2Allowance`, triggered ONLY when entering Month 2 in `useGameStore.continueAfterEpilogue`), 3 Life Pillars, Ending & Archetype calculators.
  - `src/engine/i18n.ts` — 100% bilingual `ID | EN`, `adaptGenderAddress()` (never calls Cewek/Hijab `"Mas"`/`"Bro"`), `adaptLivingAddress()` (never shows `"Kamar Kost"` for `ortu` players), recursive `getLocalizedEvent()`.
  - `src/engine/scenarios.ts` — `PERSONAS`, `PERSONA_SIGNATURE_EVENTS`, `FOOD_DRINK_POOL` (6 quiet food/drink micro-leak scenarios), `EVERYDAY_POOL` (20+ mundane food + non-food scenarios with 50:50 lingering-urge Wave-2 branches), `JUDOL_TEMPTATION_POOL` (2 organic standalone Judol scenarios: Warkop Rp2.4M live win & Big Match Parlay), `MAPAN_LIFESTYLE_POOL`, `WINDFALL_POOL`, `SHOCK_TEMPLATES`, `buildUnfairSecondShockEvent`, `SCAM_POOL`, `RECOVERY_POOL`, `FINAL_CHECK_EVENT`.
  - `src/engine/majorScenarios.ts` — 7 majors (2–3 scenarios each), Living (`kost`/`ortu`), Gender (`cowok`/`cewek`/`hijab`).
  - `src/engine/hobbyScenarios.ts` — 16 hobbies (including K-Pop, Musik & Konser, Anime & Komik, Film 3-stage chain, Blind Box chase/lingering urge, Gaming with Steam/Fajar pushback, Travel hidden costs, etc.).
  - `src/engine/consequenceScenarios.ts` — 15+ stateful follow-ups (`mom_cart_reimburse`, `ardi_crypto_delayed`, `skipped_kos_wifi`, `rejected_freelance_scam`, `owe_fajar_game`, `warmindo_friend_owes`, `nyaman_parent_audit`, `declined_rendy_kos`, `gaming_skipped`, `skipped_pulang_kampung`, `ukm_declined`, `seen_tour_rumor`, `seen_cafe_opening`, `seen_parttime_board`, `seen_flashsale_ad`), `HEALTH_SHOCK_EVENT`, `PAYLATER_LIMIT_UP_EVENT`, and `SNOWBALL_EVENTS` (5 compounding habits).
  - `src/engine/escalationScenarios.ts` — Stage-2 adaptive vulnerability escalations.
  - `src/store/useGameStore.ts` — Zustand state store (`chooseOption`, `continueAfterEpilogue`, `startGame`, `startGameUnbudgeted`, `setStoryFlag`).

---

## 3. Strict Design System & Behavioral Rules (DO NOT VIOLATE)
1. **Visual Style (Veda's Portfolio Aesthetic):**
   - Font: `Inter` ONLY, weights `400 / 500 / 600 / 700` (**NEVER Inter Black / 900**).
   - Corners: Minimalist, sharp — **`border-radius` max `2–3px`** (NEVER pill/heavy rounded corners).
   - Borders: Ultra-subtle **`1px`** max, zero heavy drop shadows, zero bulky container boxes around dialogue/sliders (use borderless deep scene-tinted gradients in gameplay, and clean solid matched background in Debrief).
   - No AI-looking eyebrow text spam, no color-coded "good vs bad" choice hints (all choice buttons uniform dark glass so students must think critically!).
   - Render each bilingual first-person inner thought in quotation marks, non-italic, with natural wrapping and no ellipsis. Write for at most two lines at 390px. Keep prices on the right instead of repeating them in choice labels.
   - Everyday scenes normally have two or three meaningful choices. Four is the overall maximum. Introduce each option and its trade-off in the dialogue, adding a beat when needed. Keep the decision prompt separate and aim for one or two lines. The new arcs use momentPrompts.ts for decision prompts and optional extra dialogue.
2. **Pacing & Anti-Skip Rules:**
   - Dialogue: strict typewriter — cannot skip until 100% loaded + **0.5s cooldown**.
   - Day Transition Slide & Scene Bridge Slide: staggered animation + **0.55s lock**.
   - Decision Screen: strict **2.0-second (`2000ms`) reading lock** (`choicesReady`) so players never accidentally misclick during transitions.
   - NO undo/save-scumming during a run; NO in-game "Mutasi M-Banking" drawer (Veda explicitly rejected — students shouldn't notice micro-leaks until Debrief!).
3. **Narrative Philosophy:**
   - **Anti-moralistic & nuanced:** Never preachy; extreme frugality / zero fun has real burnout & health consequences (`Crisis #3: Maag/Tipes`).
   - **High difficulty & realism (22 turns, ~20–30 min):** Triple-crisis pressure (Crisis #1 Month 1 → Organic Judol temptations → Unfair Crisis #2 Month 2 with zero parent bailout → Crisis #3 Health Shock if over-sacrificing meals/rest), plus recovery arcs to fight back out of Pinjol/Judol.
   - **No double-scaling bugs:** Everyday items (`KEEP_REAL_PRICE_PREFIXES`) ALWAYS keep real-world Indonesian prices across `Ketat`, `Menengah`, and `Mapan`. `Ketat` still rarely (~20%) gets upper-tier invites at real-world prices for class-gap realism.
   - **No system-message leaks in dialogue:** Routine living burn (`applyBetweenTurnLivingBurn`) & recurring habit drains are applied cleanly BETWEEN turns inside `useGameStore.continueAfterEpilogue()` as calendar days pass — NEVER inside a choice click, so clicking a `-Rp48.000` choice ALWAYS deducts EXACTLY `-Rp48.000`!
- **Zero-Soft-Lock Safety Net (`finalizeEventForState`):** Applied universally across all `getNextEvent()`, same-day `branched` events, and post-living-burn states — guarantees at least 1 realistic unlocked option even at `Rp0` balance & `Rp0` savings (verified via 120-run / 2,448-turn automated stress test: **0 runtime soft-locks, 0 math mismatches, 0 gender/living/EN/unbudgeted leaks**).
- **Delayed Tech Consequence (`teknik_laptop_delayed`):** Choosing cloud rental or campus lab on `major-teknik-komponen` only postpones the breakdown and later triggers `followup-teknik-laptop-kambuh` during midterm crunch.
   - **Natural Visual Novel voice:** Interludes must have real back-and-forth + first-person inner thoughts, and Chekhov's Gun foreshadowing callbacks must match verbatim what the player saw.
   - **Unbudgeted Mode (`unbudgetedMode: true`):** Pure 1 combined `Saldo` + `Utang` HUD (NO `Darurat` anywhere — not in HUD, not in shock locks, not in windfalls, not in Debrief).

---

## 4. What Is Left To Do Next
1. **Final Gameplay Polish (if Veda finds anything new in her 22-turn test run):**
   - Wait for her feedback on the new 22-turn triple-crisis balance, Debrief split layout, 50:50 Wave-2 urges, and Wi-Fi / hobby callbacks.
2. **Supabase Integration & Live Vercel Deployment (once she confirms prototype is final):**
   - **IMPORTANT Supabase Constraint:** Her connected Supabase org (`hlpkqwnyofgyzngumxpf`) already has **2 ACTIVE projects** (`W426800`, `Reloop`) and 1 `INACTIVE` (`ecopet`) — confirm with Veda how she wants to handle the Free Tier 2-active-project limit before creating a new project.
   - Implement Student Auth (login/signup so students can review past runs & Debriefs), Class Codes, and Educator Auth for `/educator` (`profiles`, `classes`, `simulation_runs` + RLS policies).
   - Push to GitHub & deploy live on Vercel with `GEMINI_API_KEY` and Supabase env vars.
3. **Write Chapter 3: Method and Solution Design (GIC 2026 Semifinal Full Paper):**
   - Draft Chapter 3 aligned with the final prototype, adaptive behavioral profiling, dual-guardrail AI architecture, 3D Roblox VN pedagogy, UU PDP No. 27/2022, and existing Section 4.3 Techno-Economic Assessment before **27 Dec 2026, 23:59 WITA**.
