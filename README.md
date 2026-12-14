# Touch to Gaze

An offline-first communication aid (AAC) for people living with ALS/MND. One layout carries you from **touch → switch → head pointer → webcam gaze → eye tracker**, so you never have to relearn where things are, and it aims to speak in **your own voice**.

> Status: early trial (Stage 1). Not a medical device. Use alongside your speech-language pathologist.

## Try it

```bash
npm install
npm run dev
```

Open the printed URL. To try gaze typing with a mouse: **Settings → Developer → Simulate gaze error**, then hover (don't click) over tiles.

- **Switch:** Settings → Input → Switch scan. Space/Enter is your switch (2 switches: Space = next, Enter = select).
- **Pause:** the big *Pause gaze* tile. To wake: hold on *Wake*, then select *Confirm* in the bottom-left.
- **Fast typing:** type first letters (`i n w` or `inw`) and pick *I need water* from the suggestions.

## For contributors and AI agents

Start with [`AGENTS.md`](AGENTS.md), then [`PLAN.md`](PLAN.md). Research: [`docs/reasearch.md`](docs/reasearch.md).
