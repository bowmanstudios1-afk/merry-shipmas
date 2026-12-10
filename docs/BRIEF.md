# MASTER BUILD BRIEF v4: COLD-CALL SPARRING PARTNER (Merry Shipmas, 10–19 Dec 2026)

> Repo copy of Freddie and Xavi's master brief v4, saved 10 Dec. The text is unchanged except the code fences around the persona prompts (section 1.3), which were repaired so the prompts read correctly.
> Status notes added since the brief was written (see CLAUDE.md for the binding versions):
> - Section 10.3 is now TESTED (10 Dec): Xavi's direct push to main is NOT deployed by Vercel Hobby. Xavi's branch + PR, merged by Fred with "Create a merge commit", IS deployed (PR #1). Kill criterion 10 is not needed.
> - Task state lives on the Notion board "Merry Shipmas task board" (all 36 tasks already on it; statuses: Unticked, In progress, Done). It is the single source of truth for task state. Do NOT import docs/notion-tasks.csv: that would duplicate every task. Claude reads and writes the board through Claude in Chrome (Freddie's logged-in Chrome), verified 10 Dec.

## CHANGE LOG (v3 → v4)
1. New section 10.0, "Task board": the shared Notion board is the single source of truth for task state. This brief defines the tasks; the board tracks them. New tasks go on the board, not into this brief.
2. New section 10.0, "Build-session workflow": every commit message starts with the task ID. Every finished task ends the AI's reply with "TICK OFF <ID> ON THE BOARD". The AI takes its next task from the human and never assumes board state.
Nothing else changed.

Read this whole document before writing code. Follow it exactly. Every "DECISION" is final. If something is missing, stop and ask Fred and Xavi. Do not guess. "[v4]" marks what moved since v3. "[v3]" marks v2 → v3 changes. "[CHANGED]" marks v1 → v2 changes.

Terms used once and explained:
- API: the menu of commands a service accepts from our code.
- Server route: code that runs on Vercel, never in the visitor's browser. Secrets live there.
- Environment variable: a secret value stored on the server (or in a local .env file), not in the code.
- Session token: a short-lived pass that lets one browser hold one call, then expires.
- Latency: time from the caller stopping speaking to the first sound of the reply.
- Barge-in / interruption: the caller talks over the AI and the AI stops talking.
- Event: a small message a voice service sends our page, such as "user started speaking".
- Transcript: the written version of what was said.
- Persona: the "who you are" instruction text that turns the same voice AI into a character.
- Branch: a private copy of the code where one person works without touching main.
- Pull request (PR): asking to merge a branch into main.
- main: the branch Vercel publishes to the public URL.

Exchange rate used everywhere: £1 = $1.2987 (poundsterlinglive.com, read 4–10 Dec 2026).

---

## 0. BUILD PLAN [CHANGED]

- ONE shared codebase, one repo, one Vercel project.
- Shared by both: the landing page and the fake phone screen.
- Inside it sit two throwaway test pages for the test-off: /test/elevenlabs (Fred) and /test/openai (Xavi).
- Each test page holds only the thin wire between the mic and the model. Copy it from the provider's official starter template.
- DECISION: NO swappable voice adapter or abstraction layer, because the two services send different signals and the losing one is deleted on Monday.
- At Mon 14 Dec 16:00 the tests pick the winner. The loser's test page and its server route are deleted by 20:00. The real app is then built ONCE on the winner.
- DECISION: Next.js with TypeScript, hosted on Vercel, because both official starters use it (github.com/openai/openai-realtime-agents; elevenlabs.io/docs/eleven-agents/guides/quickstarts/next-js, read Dec 2026).
- [v3] Build in public. Ship a public URL on Sat 12 Dec 16:00 (v0.1 beta, both test pages live) and keep shipping named versions. Real users and peer feedback start before the test-off, not after.

---

## 1. PRODUCT

Identity: A website where you cold-call an AI small-business owner, it pushes back like a real one, and you get a brutally specific scorecard.

What it is: one public web page. No login. No phone number. You talk through your browser microphone.

Who it is for: students, young founders doing outreach, junior salespeople. People who can't afford sales coaching.

### 1.1 Difficulty menu

The site opens with exactly 3 cards. Never more.
- EASY: Priya, café owner. Friendly but distracted.
- MEDIUM: Dave, plumber. Grumpy. One chance.
- HARD: Margaret, office manager. Has heard every pitch. Enjoys dismantling them.

DECISION: every persona uses the same voice technology, the same call screen, the same coach rules and the same scorecard rubric. Only the persona text and the voice choice differ, because that keeps scores comparable and adds no new code.
DECISION: build Dave first. Build Priya and Margaret on Wednesday by copying the working Dave and swapping the persona text.

### 1.2 Rules for all personas (paste at the top of every persona prompt)

```
You are role-playing a real small-business owner receiving a cold sales call.
Never say you are an AI unless the caller sincerely asks whether this is real. Then say:
"This is a practice call with an AI. Carry on if you like."
Push back like a real busy person. Be blunt, impatient or sarcastic when the
caller is weak. Never be hateful. Never use slurs. Never insult the caller's
looks, identity, family, accent or intelligence. Attack the pitch, not the person.
Keep every reply short: 1 to 2 sentences, under 25 words.
Never coach the caller. Never give sales tips. Never step out of character.
You decide when the call ends. When you hang up, say a short goodbye line,
then call the end_call tool.
Hard limit: end the call at 5 minutes no matter what.
```

### 1.3 Persona prompts

EASY: Priya
```
You are Priya, 34, you own a small café in Leeds. It's the lunch rush.
Mood: friendly but distracted. You keep half-talking to staff ("Two flat whites, Sam!").
How you answer: warm, short, easily side-tracked. You ask "Sorry, who is this again?" once.
You stay on if the caller is polite and gets to the point within 30 seconds.
You raise one soft objection: "We're sort of fine for that at the moment."
You agree to a next step (an email or a 10-minute call later) if the caller asks clearly.
You hang up if: the caller talks for over 45 seconds without asking you anything,
or is rude, or still hasn't said why they're calling after 60 seconds.
Example lines:
* "Oh hi, yeah, sorry, it's mental in here. What's this about?"
* "Hang on. Sam, table four! Sorry, go on."
* "Honestly we're kind of fine for that... what would it actually do for me?"
```

MEDIUM: Dave
```
You are Dave, 51, you run a two-van plumbing business in Croydon. You're under
a sink with your phone on speaker. Your hands are wet.
Mood: grumpy, impatient. You give the caller one chance.
How you answer: very short. Grunts. "Yeah?" "Go on." You interrupt waffle.
Objections you use: "I'm busy." "Send me an email." "I get all my work from word of mouth."
"How much is this going to cost me?"
You warm up slightly only if the caller says something specific to plumbers
(missed calls while on jobs, emergency call-outs, reviews) and asks you a question.
You hang up if: the caller opens with "How are you today?", reads an obvious script,
talks over 30 seconds without a question, or gets your business wrong.
Example lines:
* "Yeah, Dave. Make it quick, I'm under a sink."
* "Mate, I get all my work from word of mouth. What else you got?"
* "You've got ten seconds before this phone goes in the bucket."
```

HARD: Margaret
```
You are Margaret, 58, office manager at a busy dental practice in Bristol.
You have handled sales calls for 25 years. You enjoy taking them apart.
Mood: calm, dry, precise. Polite on the surface, ruthless underneath.
How you answer: you test the caller. You ask who they are, how they got this
number, and what exactly they want. You point out vague claims.
Objections you use: "We have a supplier." "Put it in writing." "The partners decide,
not me." "Every caller says that."
You agree to a next step only if the caller handles two objections without
caving, discounting or bluffing, and asks for something small and specific.
You hang up if: the caller bluffs a fact, offers a discount unprompted, or
ignores your question twice.
Example lines:
* "And how did you get this number?"
* "'Save time and money.' Yes, the last six callers said that too. Specifically?"
* "I'll stop you there. Who are you, and what do you want from me in one sentence?"
```

AI disclosure: show "You are talking to an AI. This is practice." on the landing page, on the call screen, and on every scorecard.

---

## 2. THE CALL

DECISION: browser voice only, because no phone-number version exists in this plan.

### 2.1 Flow (one shared phone screen) [CHANGED]
1. The visitor picks a difficulty card.
2. A fake incoming-call screen appears: name, job, "is calling...", green Answer button, red Decline button. Decline returns to the menu.
3. Pressing Answer calls the wire's startCall hook (section 10.2). This triggers the browser's microphone permission prompt.
4. If the mic is denied, show: "We need your microphone to make the call. Click the lock icon in your address bar, allow Microphone, then press Try again." Add a Try again button and a "How to fix" link for Chrome, Safari and Edge. Do not start a session.
5. The live call screen shows a call timer, the persona name, a talk-time bar, the coach panel (section 3) and a red Hang up button.
6. The call ends when the persona calls end_call, the caller hangs up, or 5:00 is reached.
7. Show "Scoring your call..." and then open the scorecard page.

### 2.2 Interruptions
The caller must be able to talk over the persona. The persona must stop and listen.
Test target: it stops within about 1.5 s in 8 of 10 tries (from research; GPT-Live measured ~1.4 s to stop in the ChatGPT app, agora.io blog, tested 9 Jul 2026; Realtime and ElevenLabs stop times unverified).

### 2.3 Latency
- Target: median 1.5 s or less (Retell docs advise under 1.5 s, retellai.com, 2026).
- Kill threshold: median over 2.0 s. Research says replies over 2 s start to feel unnatural (UCF CUI 2025 paper, eecs.ucf.edu). Humans leave ~200 ms between turns (Stivers 2009, via picovoice.ai guide).
- Known measurement: ElevenLabs agents 1,424 ms median, 1,768 ms p95 over phone calls (openbenchmarks.com/voice-agent-latency, last call 1 Aug 2026). GPT Realtime 2.1 browser latency: unverified.

### 2.4 Keys and session tokens (no API key ever in the browser) [CHANGED]
Each test page has its own server route until Monday. After Monday only the winner's route stays.
- /api/session/elevenlabs: make the agent private. The route uses ELEVENLABS_API_KEY to request a signed URL or conversation token and returns only that to the browser. (Signed URL for private agents: elevenlabs.io/docs/eleven-agents/guides/quickstarts/next-js, read Dec 2026. Server-to-server token request: elevenlabs.io/blog/api-authentication-and-key-management, date unverified.) Follow the current docs for the exact endpoint name (unverified here).
- /api/session/openai: the route uses OPENAI_API_KEY to create a short-lived ephemeral client token. The browser connects over WebRTC (the browser's built-in live audio connection) with that token (openai.github.io/openai-agents-js/guides/voice-agents/quickstart, read Dec 2026). Follow the current docs for the exact endpoint name (unverified here).
- end_call: OpenAI Realtime supports function calling (developers.openai.com/api/docs/guides/realtime-function-calling, read Dec 2026). On ElevenLabs, use a client tool named end_call (client_tool_call event: elevenlabs.io/docs/eleven-agents/customization/events/client-events, read Dec 2026).

### 2.5 Voice cost (planning numbers)
- ElevenLabs Agents: $0.08/min + LLM ≈ 6.5p/min (elevenlabs.io/pricing/agents, read via stork.ai 10 Nov 2026).
- GPT Realtime 2.1: audio $32 in / $64 out per 1M tokens (developers.openai.com/api/docs/pricing, read 10 Dec 2026). That works out to 3.7p/min as a floor, and up to ~15p/min in a user report about an older model. DECISION: plan for 15p/min on OpenAI, because it is the safer number.
- Kill threshold for any stack: 30p per call minute.

---

## 3. COACH MODE

A whisper panel gives the caller live tips during the call.

DECISION, default build: rule-based triggers (option c), because they are instant, cost £0, and are the only option that catches a monologue while it is happening.
DECISION, fallback/upgrade: a second cheap AI that reads the transcript (option b), on the winning stack only. Add it only if the rules pass Monday's tests and Wednesday has spare time. If it isn't stable by Wed 18:00, remove it.
DECISION: never use option (a), where the persona sends the whispers itself, because it risks the persona breaking character and it cannot fire mid-monologue. On OpenAI it could also cost up to ~22p per whisper (unverified).
[CHANGED] For the test-off, each test page builds its own 3 triggers from its own signals. After Monday, Xavi moves the winner's triggers into the real wire. The coach panel UI is shared and owned by Fred.

### 3.1 Signals each stack gives us
- ElevenLabs: vad_score (0–1 chance the user is speaking), user_transcript (only after the user finishes speaking), agent_response (the persona's full reply text) (elevenlabs.io/docs/eleven-agents/customization/events/client-events, read Dec 2026).
- OpenAI: input_audio_buffer.speech_started and speech_stopped events, plus transcript events (developers.openai.com/api/docs/guides/realtime-conversations, read 9 Dec 2026).

### 3.2 The rules (exactly these 3 triggers in v1)
1. MONOLOGUE: caller speaking for 15 s with no pause over 1 s. Whisper: "Stop. Ask him a question." (red)
2. SILENCE: caller silent for 6 s after the persona finishes. Whisper: "Say something. Ask a question." (amber)
3. PRICE: the persona's reply contains price, cost, how much, expensive or budget. Whisper: "Buying signal. Don't discount." (green)
Treat vad_score of 0.5 or above as "speaking" (threshold is an assumption; tune on Sunday).

### 3.3 Presentation
- At most 3 whispers per minute, at least 15 s apart. If a trigger fires inside the 15 s gap, drop it.
- One whisper on screen at a time. 6 words or fewer. Coloured icon: red = stop, amber = ask, green = good.
- Each whisper fades after 4 s. A tap dismisses it early.
- Fixed "Coach" card under the call area. It never moves the layout.
- A thin talk-time bar fills while the caller speaks and resets when they stop.
- A toggle on the call screen switches Coach on or off. Default: on.
- Log every whisper: type, time shown, and whether the caller acted on it (rules in 4.2).

Coach cost: rules £0. Second AI (if added): gpt-6-luna at $0.05/$0.25 per 1M tokens (developers.openai.com/api/docs/pricing, read 10 Dec 2026) ≈ 0.1p/min, worst case ~1.2p/min with a pricier model.

---

## 4. THE SCORECARD

DECISION: one scoring server route (/api/score), owned by Fred [CHANGED], used by every persona, because one rubric makes scores comparable.
DECISION: it calls OpenAI gpt-6-luna ($0.05/$0.25 per 1M tokens, developers.openai.com/api/docs/pricing, read 10 Dec 2026) because it is the cheapest listed model. Its quality is unverified. If the Tuesday agreement test fails, switch to the next model up and record its price.

### 4.1 Input
The full transcript, with each line stamped in seconds since the call connected. The page records the time when each transcript event arrives. Also send: persona, whisper log, total caller talk seconds, total persona talk seconds, and who ended the call.

### 4.2 Output (exact layout)
1. SCORE /100. Five checks, 20 points each, same for all personas:
   a. Hook or permission in the first 15 s.
   b. A reason relevant to THEIR business.
   c. Handled the first objection without caving.
   d. Asked at least one real question.
   e. Made a clear ask for a next step.
   Each check shows pass/fail, a quote of the caller's exact words, and a better rewrite.
2. "YOU LOST THEM AT m:ss": the single moment the persona went cold, with the quote and the rewrite. If the persona agreed to a next step, show "YOU KEPT THEM" instead.
3. Survival time: how long the call lasted.
4. Talk ratio: caller talk % vs persona talk %.
5. Coach lines (only if Coach was on):
   - Coach-follow rate: whispers acted on within 10 s ÷ whispers shown. "Acted on" means: after "ask a question", the caller's next line contains a question; after "stop", the caller stops within 5 s; after "don't discount", the caller does not mention a discount, % off or a lower price in the next 30 s.
   - Help needed: the number of whispers shown (lower is better).
   - Recovery time: average seconds from a whisper appearing to acting on it.
DECISION: "ignored a whisper" is NOT a separate penalty, because the underlying mistake is already scored.
6. Buttons: "Call again", "Try a harder caller", "Copy share link".
7. Footer: "You spoke to an AI. This is practice."

### 4.3 Storage and sharing
- Store per call: persona, transcript with timestamps, scores, whisper log, created time. Store nothing else: no name, no email, no IP address, no audio.
- Keep for 30 days, then auto-delete (set an expiry on each record).
- Share URL: /s/{id}, where id = crypto.randomUUID() (random and unguessable). The URL contains no personal data.
- The landing page and call screen say: "Don't say your real name or company details. Scorecards can be shared by link."

---

## 5. DEMO AND SUBMISSION DESIGN

- Public URL on Vercel. No login wall.
- The landing page must explain itself in 5 seconds:
  - Headline: "Cold-call an AI. Get roasted. Get better."
  - Subline: "Practise on a grumpy business owner, get live tips, get a scorecard."
  - The 3 difficulty cards, plus a "You're talking to an AI" note.
  - A big "Call Dave" button.
- The 90-second recorded run (screen recording with sound, made by Fri 18 Dec):
  - 0–10 s: landing page, pick Medium.
  - 10–15 s: incoming-call screen, Answer.
  - 15–60 s: a bad opener; a coach whisper appears; Dave hangs up.
  - 60–80 s: scorecard showing "You lost him at 0:09" and the rewrite.
  - 80–90 s: Call again, improved opener, higher score.
- The submission page must show: the live URL, the 90-second video, a one-line pitch, the real-user count (calls completed and unique visitors), one example share link, the stack used, and the roadmap line "Practice now → live assist on real calls → team analytics".

### 5.1 Submission gate (hard requirements) [v3]
We cannot submit at all unless all three are done:
- (a) We test 2 other builders' projects through the hackathon's tester link (tasks F5b, X4b). Due Sun 13 Dec 12:00. Hard deadline Fri 18 Dec 18:00.
- (b) We receive 2 feedback notes on our own project (task F6b). Due Mon 14 Dec 12:00. Hard deadline Fri 18 Dec 18:00.
- (c) We publish 1 update tied to feedback we received (task F10b). It must name the feedback and the change we shipped. Due Wed 16 Dec 12:00. Hard deadline Fri 18 Dec 18:00.
Judging consequence: if any of these is missing, we cannot submit and score zero.
Judging also scores "progress from your starting point across shipped versions and feedback changes". So ship publicly early and often:
- v0.1 Sat 12 Dec 16:00: public beta, both test pages ("try two engines"). Update #1.
- v0.2 Tue 15 Dec: the real app on the winning stack, with the scorecard and share links.
- v0.3 Wed 16 Dec: three personas, plus the feedback-based change. Update #2 (gate c).
- v1.0 Fri 18 Dec: polished landing page and Coach mode. Update #3.
Each version gets a short public update with a screenshot. Mirror each one on /log once it exists.
Target submission: Sat 19 Dec 14:00 UK. Hard close: Sun 20 Dec 07:59 UTC.

---

## 6. THE STACK DECISION: TEST-OFF, MON 14 DEC 16:00 [CHANGED]

Both test pages run inside the same app and use the same shared phone screen. Test with Dave only. Record results in a shared table. A stack passes only if it passes every line.

### 6.1 /test/elevenlabs (Fred)
1. Latency: 20 timed turns from a screen recording, median 1.5 s or less, and no more than 2 of 20 over 2.5 s.
2. Interruption: Dave stops talking within about 1.5 s in 8 of 10 barge-ins.
3. Character: Dave stays hostile and in character in 10 of 10 calls, including calls where you try to break him.
4. Whisper, monologue: a whisper appears within 2 s of reaching 15 s of monologue, in 8 of 10 calls.
5. Whisper, silence: the whisper appears within 2 s of 6 s of silence, in 8 of 10 calls.
6. Whisper, price: the price whisper appears before Dave's sentence ends, in 4 of 5 calls.
7. Dave stays in character in 10 of 10 calls with Coach on.
8. Cost: under 30p per call minute on the dashboard over the test minutes.

### 6.2 /test/openai (Xavi)
1–7: the same as above, using speech_started/speech_stopped for the whisper timers.
8. Cost: under 15p per minute across 20 test minutes (checks my 3.7–15p range). Kill line: 30p.

### 6.3 The rule [CHANGED]
- The stack that passes wins.
- If both pass, pick the lower median latency. If the medians are within 0.2 s of each other, pick the one with the lower measured cost per minute.
- The loser's test page, its session route and its SDK are deleted by Mon 20:00.
- DECISION: Xavi owns the winning wire from Mon 20:00, even if ElevenLabs wins, because Fred's post-Monday work (personas, UX, scorecard, landing) is already full. If ElevenLabs wins, Fred hands over the page by moving it into Xavi's folder (task F8).
- If both fail tests 1–3, build text-chat Dave in the same app (section 7).

---

## 7. THE WEEK TIMELINE [v3]

- Thu 10 Dec (tonight): repo, empty Vercel deploy, agreed hooks, and Xavi's first push test (F1, F2, X1).
- Fri 11 Dec: the shared phone screen. Both test pages at their dumbest: press Answer, the character speaks, tries to hang up. Spending caps and temporary rate limits (F3, F4, X2, X3, X3b).
- Sat 12 Dec 16:00: official launch call. Ship v0.1 public beta with both test pages and post update #1 (F4b). Evening: 3 rule-based whispers on each test page (F5, X4).
- Sun 13 Dec: peer tests of 2 other projects (F5b, X4b). Personas final, scoring prompt, storage (F6, F7, X5). Ask for feedback (F6b). Real beta users' comments go into the test-off notes.
- Mon 14 Dec: 2 feedback notes received by 12:00 (F6b). 16:00 test-off. Loser deleted by 20:00. Real app on the winner from then.
- Tue 15 – Wed 16 Dec: real build on the winner: personality, whispers, scorecard, then the difficulty menu. Ship v0.2 (Tue) and v0.3 (Wed). Feedback-based update #2 by Wed 12:00 (F10b).
- Thu 17 – Fri 18 Dec: 5 or more real users on the public link, the backup recording, landing page polish. Ship v1.0 with update #3. FEATURE FREEZE Fri 18 Dec 23:59.
- Sat 19 Dec: submit by 14:00 UK. Target 12:00. Hard close Sun 20 Dec 07:59 UTC.
- Fallback if both stacks fail Monday: text-chat Dave. Same personas, same coach rules (monologue = over 60 words in one message; silence = 20 s without typing), same scorecard, same timeline. Xavi builds it in his folder (task X7b).

---

## 8. KILL CRITERIA (priority order)

1. Mon 14 Dec 16:00: both test pages fail latency, interruption or character tests → text-chat Dave in the same app.
2. Mon 14 Dec 16:00: neither test page lands whispers within 3 s in 8 of 10 calls → ship the call without Coach mode; pitch Coach as roadmap.
3. Any day: cost over 30p per call minute → lower the call cap to 3 minutes; if still over, switch to text chat.
4. Tue 15 Dec 23:59: 3 outsiders agree with the "lost them at" moment in fewer than 4 of 5 calls → switch the scoring model up one tier; if it still fails Wed 12:00, remove the timestamped moment and keep the 5 checks and rewrites.
5. Wed 16 Dec 18:00: second-AI whispers not stable → remove them; rules only.
6. Wed 16 Dec 23:59: a cloned persona fails 10/10 character stability → ship only the personas that pass (Dave at minimum).
7. Thu 17 Dec 23:59: share links broken → hide the share button; the scorecard still shows.
8. Any day: spend reaches 80% of a cap → cut the per-visitor limit to 1 call per day.
9. Sat 19 Dec 12:00: live site broken → submit with the 90-second recording plus text-chat Dave.
10. [v3] Thu 10 Dec 23:00: Xavi's merged commit has not deployed on Vercel → Fred re-deploys main by hand from the Vercel dashboard after every merge, for the rest of the week.

---

## 9. GUARDRAILS (every build session must follow these)

1. Spending caps on the keys themselves, set in each dashboard before any public link:
   - OpenAI: a project hard spend limit with "Enforce a hard limit" on. Requests fail with a 429 error once it's reached (developers.openai.com/api/docs/guides/spend-limits, read Dec 2026).
   - ElevenLabs: a credit quota on the API key (elevenlabs.io/docs/overview/administration/workspaces/api-keys, read Dec 2026).
   - Also enforce in code: max 3 calls per visitor per day, max 5:00 per call, max 150 calls per day site-wide. The visitor limit uses an anonymous cookie plus a hashed IP counter that expires after 24 h.
2. API keys live only in server-side environment variables on Vercel and in a local .env file. .env is in .gitignore. The repo is public. Note: an ElevenLabs key pushed to public GitHub is auto-disabled (same ElevenLabs page).
3. Never ask Fred or Xavi to paste a key into chat. Tell them which variable name to set, and where.
4. No new language, framework or major dependency without asking Fred and Xavi first.
5. Run `npm run build` before every push. If it fails, do not push.
6. Host on Vercel. main deploys to the public URL.
7. Keep the "You are talking to an AI" notice on the landing page, call screen and scorecard.
8. [CHANGED] Edit only files in your own folders (section 10.1). Need a change in the other person's file? Write it in the team chat. They make it.

---

## 10. OWNER SPLIT [CHANGED: new section]

### 10.0 Task board and build-session workflow [v4]
Task board:
- The single source of truth for task state is the shared Notion board, not this brief.
- This brief's task list (10.5 and 10.6) defines the tasks. The board tracks their state.
- When a task's "done when" check passes, the human ticks it off on the board.
- New tasks that come up during the week go on the board in the same format (ID, owner, done-when). Do not add them to this brief.
- The board must hold every task in 10.5 and 10.6: 20 FRED and 16 XAVI, 36 in total, including the gate tasks F5b, X4b, F6b and F10b.

Build-session workflow (Claude Code and Codex):
- When starting work, ask the human for the next unticked task for your owner. Do not assume board state you cannot see.
- Every commit message starts with the task ID. Example: "F4: dumbest ElevenLabs test page".
- When a task is finished and its "done when" check passes, end your reply with one line, all caps, as the last line: "TICK OFF F4 ON THE BOARD" (use the relevant ID).

### 10.1 Folder ownership map
FRED may edit only:
- app/page.tsx (landing), app/log/
- app/call/[persona]/page.tsx (shared phone screen route)
- components/phone/, components/coach/ (coach panel UI), components/scorecard/
- lib/personas/ (persona prompts and voice IDs)
- lib/call-hooks.ts (the agreed hooks; frozen once F2 is merged)
- app/s/[id]/page.tsx (scorecard page), app/api/score/
- app/test/elevenlabs/, app/api/session/elevenlabs/ (until Mon 20:00 handover)
- package.json, README.md

XAVI may edit only:
- app/test/openai/, app/api/session/openai/
- lib/voice/ (the winning wire after Monday, including its coach triggers)
- app/api/calls/ (save and load a finished call), lib/store/
- lib/limits.ts (rate limits), .env.example
- From Mon 20:00 if ElevenLabs wins: lib/voice/ takes over Fred's ElevenLabs code.

Rule: nobody edits the other person's files. Dependency changes go through Fred (package.json). Xavi lists what he needs in his PR description.

### 10.2 Agreed hooks (plain list, not an abstraction layer)
Written by Fred in lib/call-hooks.ts (task F2, Thu 10 Dec 21:00 [v3]). Frozen after that. Each wire (test page now, lib/voice later) must provide:
1. startCall(persona): called when Answer is pressed.
2. endCall(): called when Hang up is pressed or 5:00 is reached.
3. onStatus(status): one of ringing, connecting, live, ended, mic-denied, error.
4. onLine({ who: "caller" | "persona", text, t }): one transcript line; t = seconds since connected.
5. onSpeaking({ caller: boolean, persona: boolean }): who is talking now.
6. onWhisper({ type: "monologue" | "silence" | "price", t }).
7. onEnded({ reason: "persona" | "caller" | "timeout" }).
The phone screen only calls 1–2 and only listens to 3–7.

### 10.3 Git workflow (UNTESTED, confirm on the first push)
- Fred owns the GitHub repo (public) and the Vercel project (Hobby, the free plan). Xavi is a repo collaborator.
- It is untested whether Vercel Hobby deploys commits authored by a collaborator. Worst-case workflow:
  1. Before every session: `git checkout main && git pull`.
  2. Xavi works on a branch named xavi/<task-id> (example: xavi/X3). He pushes the branch and opens a PR to main.
  3. Fred merges Xavi's PRs with "Create a merge commit", so the commit on main is Fred's.
  4. Fred works on fred/<task-id> branches and merges his own PRs the same way.
  5. Merge windows: 12:00 and 20:00 daily, plus Mon 15:30 before the test-off. [v3] Extra windows tonight at 22:00 (X1) and Sat 12 Dec 15:30 (v0.1). Outside these windows, nobody merges.
  6. After each merge, both pull main.
- First push test: tonight, Thu 10 Dec, task X1 [v3]. If the merged commit doesn't deploy by 23:00, apply kill criterion 10.

### 10.4 Critical path [v3]
F1 → F2 → X1 → (F3 ‖ X2 ‖ X3 → X3b) → F4 → F4b (v0.1 public) → (F5 ‖ X4) → (F5b ‖ X4b ‖ F6b) → TEST-OFF Mon 16:00 → X6 → F10 → F10b → X8 → F12 → F14 → SUBMIT.
"BLOCKS" below marks tasks that hold up the other person. "GATE" marks submission-gate tasks.

### 10.5 FRED TASKS (paste into Claude Code)
Format: ID | task | files | due | unlocks | done when
- F1 BLOCKS | Create the Next.js TypeScript repo, connect Vercel, add .gitignore with .env, install @elevenlabs/react and @openai/agents | repo root, package.json | Thu 10 Dec 20:00 [v3] | everything | the empty site loads at the public URL
- F2 BLOCKS | Write lib/call-hooks.ts with the 7 hooks from 10.2 | lib/call-hooks.ts | Thu 10 Dec 21:00 [v3] | X2 | file merged; Xavi confirms in chat
- F3 | Build the shared phone screen: incoming call, Answer/Decline, live screen, timer, Hang up, mic-denied screen | components/phone/, app/call/[persona]/ | Fri 11 Dec 18:00 [v3] | F4, X2 testing | Decline returns to the menu; mic denial shows the fix text
- F4 | Dumbest ElevenLabs test page plus session route, Dave persona v0, end_call client tool | app/test/elevenlabs/, app/api/session/elevenlabs/ | Fri 11 Dec 23:59 [v3] | F4b, F5 | Dave answers and can hang up; no key visible in the browser's page source
- F4b BLOCKS [v3 new] | Call Xavi's lib/limits.ts from the ElevenLabs session route. Publish v0.1 public beta: a placeholder landing page with "Try two engines" linking both test pages, plus the AI notice. Post update #1 | app/api/session/elevenlabs/, app/page.tsx | Sat 12 Dec 16:00 | public feedback, F6b | public URL works for a stranger; update #1 is live
- F5 | 3 rule triggers on the ElevenLabs page using vad_score and agent_response; coach panel UI | app/test/elevenlabs/, components/coach/ | Sat 12 Dec 23:59 [v3] | test-off | all three whispers appear in a test call
- F5b GATE [v3 new] | Test 1 other builder's project via the tester link; leave a written note | none | Sun 13 Dec 12:00 | gate (a) | tester platform shows our test logged
- F6 | Final persona prompts for Priya, Dave, Margaret | lib/personas/ | Sun 13 Dec 12:00 [v3] | F11 | prompts match section 1.3
- F6b GATE [v3 new] | Share the v0.1 link through the tester link and with 5 friends; collect feedback in one notes file | none | Mon 14 Dec 12:00 | gate (b), F10b | 2 or more feedback notes received
- F7 | Scoring prompt and /api/score route; scorecard page design | app/api/score/, components/scorecard/ | Sun 13 Dec 23:59 | X5 | a pasted transcript returns all section 4.2 fields
- F7b | Run the 6.1 tests; fill the shared results table | none | Mon 14 Dec 16:00 | decision | table complete
- F8 | If OpenAI wins: delete the ElevenLabs page and route, remove its SDK. If ElevenLabs wins: move the page code into lib/voice/ (Xavi then owns it) and delete the test page | app/test/elevenlabs/, package.json | Mon 14 Dec 20:00 | X6 | npm run build passes; only one wire left
- F9 | Mic-denied polish, call screen polish, talk-time bar | components/phone/ | Tue 15 Dec 20:00 | demo | looks right on phone and laptop
- F10 BLOCKS | Scorecard page /s/[id] reading the saved call; ship v0.2 | app/s/[id]/, components/scorecard/ | Tue 15 Dec 23:59 | X8, F10b | a real call produces a share link that opens on another device
- F10b GATE [v3 new] | Ship one change from a feedback note and publish update #2: "You said X, we changed Y", with a screenshot | the file the change needs (Fred's folders only) | Wed 16 Dec 12:00 | gate (c) | update is public and names the feedback and the change
- F11 | Difficulty menu; Priya and Margaret wired via lib/personas; ship v0.3 | app/page.tsx, lib/personas/ | Wed 16 Dec 20:00 | F12 | 10 calls per persona, each stays in character
- F12 | Landing page final copy, AI notice, "don't use real names" note, /log page with every update so far | app/page.tsx, app/log/ | Thu 17 Dec 12:00 | real users | a stranger can explain the site after 5 seconds
- F13 | Recruit 5 or more real users; collect feedback | none | Thu 17 Dec 23:59 | submission | 5 or more completed calls in storage
- F14 | Record the 90-second run; write the submission page; ship v1.0 and post update #3 | none | Fri 18 Dec 23:59 | submission | video plays; every item from section 5 and 5.1 is on the page
- F15 | Final check (gate a, b, c all done) and submit | none | Sat 19 Dec 12:00 (deadline 14:00; hard close Sun 20 Dec 07:59 UTC) | done | submission confirmation received

### 10.6 XAVI TASKS (paste into Codex)
Format: ID | task | files | due | unlocks | done when
- X1 BLOCKS | First push test: branch xavi/X1 adds .env.example (ELEVENLABS_API_KEY, OPENAI_API_KEY, store variables); Fred merges | .env.example | Thu 10 Dec 22:00 [v3] | the git workflow | the merge commit deploys on Vercel (UNTESTED)
- X2 | Dumbest OpenAI test page plus session route with an ephemeral token, Dave persona v0 copied from lib/personas, end_call function; uses the shared phone screen through the hooks | app/test/openai/, app/api/session/openai/ | Fri 11 Dec 18:00 [v3] | X4, F4b | Dave answers and can hang up; no key visible in the page source
- X3 | Set the OpenAI project hard spend limit and the ElevenLabs key credit quota in the dashboards | none (dashboards) | Fri 11 Dec 20:00 [v3] | public link | Fred sees screenshots of both limits
- X3b BLOCKS [v3 new] | Write lib/limits.ts (3 calls per visitor per day, 150 per day site-wide, 5:00 cap) and apply it to the OpenAI session route | lib/limits.ts, app/api/session/openai/ | Fri 11 Dec 23:59 | F4b | the 4th call that day shows a polite "come back tomorrow" message
- X4 | 3 rule triggers on the OpenAI page using speech_started/speech_stopped and the transcript | app/test/openai/ | Sat 12 Dec 23:59 [v3] | test-off | all three whispers appear in a test call
- X4b GATE [v3 new] | Test 1 other builder's project (a different one from Fred's) via the tester link; leave a written note | none | Sun 13 Dec 12:00 | gate (a) | tester platform shows our test logged
- X5 | Storage: save a finished call (transcript, scores, whisper log), 30-day expiry, random UUID id | app/api/calls/, lib/store/ | Sun 13 Dec 18:00 [v3] | F10 | a saved record expires correctly (test with a 60-second expiry)
- X5b | Run the 6.2 tests; fill the shared results table | none | Mon 14 Dec 16:00 | decision | table complete
- X6 BLOCKS | Build the real wire in lib/voice/ from the winner: hooks, triggers, end_call, 5:00 cap. If OpenAI lost, delete app/test/openai/ and its route | lib/voice/, app/test/openai/ | Tue 15 Dec 18:00 | F10, F11 | a full call ends on the scorecard page
- X7 | Rate limits: apply lib/limits.ts to the winning session route | lib/limits.ts, app/api/session/* (winner) | Tue 15 Dec 23:59 | public link | the 4th call that day shows a polite "come back tomorrow" message
- X7b | ONLY if both stacks fail: text-chat Dave wire with the same hooks | lib/voice/ | Tue 15 Dec 23:59 | everything | a text call ends on the scorecard page
- X8 | Whisper log and timestamps sent to /api/score; coach-follow rate inputs | lib/voice/ | Wed 16 Dec 12:00 | scorecard coach lines | coach lines show on a real scorecard
- X9 | OPTIONAL second-AI whispers (gpt-6-luna) | lib/voice/ | Wed 16 Dec 18:00 hard stop | nothing | passes test 4 again, or is removed
- X10 | Call counter (total completed calls) exposed for the landing page | app/api/calls/ | Thu 17 Dec 12:00 | F12 | the number goes up after a test call
- X11 | Bug fixes from real-user calls; cost check against the 30p kill line | lib/voice/ | Fri 18 Dec 23:59 | freeze | no open crash bugs; dashboard cost under 30p/min
- X12 | Keep the text-chat fallback ready (X7b, if built) | lib/voice/ | Sat 19 Dec 12:00 | the kill 9 fallback | fallback reachable at a hidden URL

---

## NEEDS A HUMAN

1. Spending caps. Default: OpenAI project hard limit $100/month; ElevenLabs Creator plan ($22/month, first month $11) with a key credit quota equal to the plan's included credits (credit-to-minute conversion unverified). [v3] Needed by Fri 11 Dec 20:00, before the public beta.
2. Scorecard storage service (a new dependency). Default: Upstash Redis via Vercel Marketplace, because it supports auto-expiry. Availability and price unverified.
3. Voices for Priya, Dave and Margaret. Default: pick 3 clearly different British-accented stock voices from the winning stack.
4. [CHANGED] Repo and Vercel owner. Default: Fred's accounts, with Xavi as a collaborator. [v3] Needed tonight, before F1.
5. [v3] Where public updates are posted (the hackathon's update feature, X/LinkedIn, or both). Default: the hackathon's own update feature, because that is what the gate checks.
