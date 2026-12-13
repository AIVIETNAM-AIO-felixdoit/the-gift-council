![The Gift Council illustrated cover](docs/banner.webp)

# The Gift Council

**Give three opinionated elves a budget and a few interests. Santa chooses the gift.**

[![Live workshop](https://img.shields.io/badge/Live-workshop-294D3C)](https://aivietnam-aio-felixdoit.github.io/the-gift-council/) [![Vite](https://img.shields.io/badge/Vite-static%20app-294D3C)](https://vite.dev/) [![MiniLM](https://img.shields.io/badge/MiniLM-browser%20inference-872C38)](https://huggingface.co/Xenova/all-MiniLM-L6-v2) [![AI Sprouts Winter Hackathon](https://img.shields.io/badge/AI%20Sprouts-Winter%20Hackathon-C2985D)](https://ai-sprouts-winter-hackathon.devpost.com/)

- **[Live workshop](https://aivietnam-aio-felixdoit.github.io/the-gift-council/)** with the gift letter and local AI inference.
- **[Watch the YouTube demo](https://youtu.be/Z-N8xOFTHZ8)** to see the elves debate, Santa choose a gift, and the council try again. [English subtitles](submission/the-gift-council-en.srt)
- **[View the Devpost submission](https://devpost.com/software/the-gift-council)** for the AI Sprouts Winter Hackathon.
- **[Demo notes](submission/DEVPOST.md)** with a sample brief and a three-minute presentation plan.
- **[Project requirements](https://ai-sprouts-winter-hackathon.devpost.com/#requirements)** from the AI Sprouts Winter Hackathon.

## From a gift letter to a sealed verdict

Shopping starts with a person, but a search box starts with a product. The Gift Council takes a few things someone enjoys and a maximum budget. Pip looks for usefulness, Holly looks for meaning, and Jinx likes an unexpected idea. They each nominate one gift and respond to another elf. Open Santa’s letter to see which one wins and how much of the budget is left.

Save an idea for later or ask the council for another round. Saved gifts stay in this browser. The three example letters use fictional recipients.

## How the model fits into the app

```mermaid
flowchart LR
  Letter[Interests and budget] --> Embed[MiniLM embeds interests in a browser worker]
  Embed --> Rank[Cosine similarity against 55 gift categories]
  Letter --> Filter[Hard budget limit]
  Filter --> Rank
  Rank --> Elves[One affordable nominee per elf]
  Elves --> Replies[Gift-specific nominations and rebuttals]
  Replies --> Santa[Santa chooses and explains]
```

[The model worker](src/model.worker.js) runs MiniLM via Transformers.js and ONNX Runtime Web. It compares the normalized query vector with the precomputed catalog vectors. A small keyword bonus helps preserve explicit interests. [The council logic](src/council.js) filters out unaffordable gifts, selects from each elf’s category, and favors fresh suggestions in later rounds.

The discussion uses written character templates and details from the selected gifts. The replay can show a fictional brief when the model fails to start. The app labels that path as a saved sample. Gift prices are estimates with fixed conversion assumptions. Free activities make the recommendation flow usable even with a very small budget.

## Run the workshop

Use Node.js 22.12+ and npm. The checked-in model weights and runtime serve alongside the app. No API key is required.

```sh
npm ci
npm run dev
```

Open `http://127.0.0.1:5173/`. Run `npm run build` to build a static site into `dist`, then `npm run preview` to test that build. If you edit the gift catalog, run `npm run index:catalog` to regenerate its embeddings.

```sh
npm test
node scripts/check-app.mjs
```

The browser check uses local Chrome on Windows by default. For a different executable or server, set `COUNCIL_CHROME` or `COUNCIL_URL` before running it. Tests cover estimated prices across four currencies, free gifts, the shortlist and second-round behavior. The browser check runs model inference, verifies the three elf cards and rebuttals, opens Santa’s letter, saves and removes an idea, and checks for horizontal overflow on a 390 px phone viewport.

## Boundaries and credits

The English model searches a 55-item catalog, so niche interests give less specific results. Price estimates do not check retailers, availability, taxes or shipping. Saved ideas are held in browser storage and can be cleared there.

In the weekend hiker example, the elves chose an insulated trail mug, a pocket trail journal and a coffee tasting flight. Santa picked the $24 mug and left $16 of the $40 budget. On a one-cent budget the browser check confirmed that all three nominations were free.

- [MiniLM-L6-v2 ONNX conversion](https://huggingface.co/Xenova/all-MiniLM-L6-v2) is distributed under Apache-2.0. [Upstream model](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2).
- [Transformers.js](https://github.com/huggingface/transformers.js), [ONNX Runtime](https://github.com/microsoft/onnxruntime), and [Vite](https://github.com/vitejs/vite) run inference and build the site.
- Baskervville and DM Sans are distributed under the SIL Open Font License. Typeface packages come from Fontsource.
