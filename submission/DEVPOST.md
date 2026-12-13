# Devpost entry

[View on Devpost](https://devpost.com/software/the-gift-council) · [Watch on YouTube](https://youtu.be/Z-N8xOFTHZ8) · [English subtitles](the-gift-council-en.srt)

## Project name

The Gift Council

## Elevator pitch

Send your recipient’s interests and budget to Santa’s workshop. AI finds affordable ideas, three elves argue their cases, and Santa seals his final pick.

## Built With

JavaScript, Vite, Transformers.js, ONNX Runtime Web, MiniLM, Web Workers, HTML, CSS

## About the project

### Inspiration

“They like hiking” is a good starting point for a gift and a poor shopping query. We wanted a little more help with the trade-offs. Will they use it? Will it mean anything to them? Would they be surprised to open it? Those questions became three elves.

### What it does

Write a short gift letter with a fictional recipient, their interests, and a budget. Pip argues for the practical choice, Holly looks for a keepsake, and Jinx tries for the surprise. After they respond to each other, break Santa’s seal to see the winner, the reason, and the amount still in the budget. Save the idea on your device or ask the elves for a second round.

### How it works

MiniLM runs in a browser worker and compares the interest text with a catalog of 55 gift ideas. The app filters out prices above the budget, finds one candidate per personality, and fills each elf’s lines with details from their nominee. Santa weighs interest fit and a small preference for leaving room in the budget. No API key is required.

### A challenge and one thing we learned about AI

A gift can be a strong semantic match and still be too expensive. We learned to use a model score for a fuzzy question and a hard cap for a condition we can check exactly. The same filter makes room for three free alternatives on a very small budget.

### What’s next

We’d like to expand the catalog with local makers and secondhand ideas, and test recommendations with more languages and more specific interests.

## Try it out

- [Live workshop](https://aivietnam-aio-felixdoit.github.io/the-gift-council/)
- [Source code on GitHub](https://github.com/AIVIETNAM-AIO-felixdoit/the-gift-council)
- Add the optional video link after uploading the MP4. Select Unlisted or Public.
- Enter the name of every actual teammate. The app’s fictional sample recipients do not belong in this field.

## Devpost gallery

| Filename | Caption |
| --- | --- |
| `00-thumbnail.png` | Illustrated cover for the Devpost project tile. |
| `01-workshop.png` | The North Pole workshop opens on the gift letter and the three elf personalities. |
| `02-gift-letter.png` | Nora’s fictional brief sets a $40 budget for hiking, photography, and coffee outdoors. |
| `03-elf-debate.png` | Pip, Holly, and Jinx champion three affordable nominations before replying to one another. |
| `04-sealed-verdict.png` | Santa’s sealed letter gives the viewer the moment of deciding when to reveal the recommendation. |
| `05-santas-pick.png` | Santa explains the selected gift and shows how much of the budget remains. |
| `06-saved-gifts.png` | The gift is saved locally for later. |

## Live demo, three minutes

| Time | On screen and talking points |
| --- | --- |
| 0:00–0:20 | Introduce the actual team. Show the workshop. “Finding a good gift is a few different questions, all wearing one bow.” |
| 0:20–0:55 | Choose the weekend hiker example. Point out the fictional recipient, interests, $40 cap and local AI. Click Send to the Council. |
| 0:55–1:35 | Read one line from each elf. Show The rebuttals and read the one that best illustrates the difference in priorities. |
| 1:35–2:05 | Break Santa’s seal. Show the price estimate, reason, and remaining budget. Save the pick. |
| 2:05–2:40 | Share the challenge. Similarity ranks by meaning, then the hard price limit keeps suggestions affordable. The model runs locally and the elf lines come from authored templates. |
| 2:40–3:00 | Show the saved idea or click Ask the elves again. Keep `05-santas-pick.png` open separately in case the demo connection fails. |

Budget one additional minute for questions. Switch plural wording to first person singular if submitting solo and allowed by the organizer.

## Optional video upload

- **Title** — The Gift Council | AI Sprouts Winter Hackathon Demo
- **Description** — Three elves debate which gift best fits a budget and a fictional recipient’s interests. This walkthrough shows the local AI matching, elf rebuttals, and Santa’s final pick. [Live workshop](https://aivietnam-aio-felixdoit.github.io/the-gift-council/) and [source code](https://github.com/AIVIETNAM-AIO-felixdoit/the-gift-council).
- **Visibility** — Unlisted or Public.
