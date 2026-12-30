# Cipher Lab — Digital Shield

An interactive web lab for learning encryption methods, built as the Information Security practical project by team **Digital Shield**.

**Live demo:** https://digital-shield-cipher-lab.vercel.app

## About

Cipher Lab turns encryption formulas from the lecture into something you can touch: type a message, watch each cipher work step by step, compare all methods side by side, and encrypt real files in your browser.

## Features

- **Eight ciphers** with encryption, decryption, and step-by-step breakdowns:
  Caesar, Vigenère, Playfair, Rail Fence, Hill, One-Time Pad, AES, and RSA.
- **Animated Visualizer** — play, pause, and step through every transformation letter by letter.
- **Compare All 8** — encrypt one message with every method at once and compare results and strength.
- **Image & File Vault** — encrypt real files and images with AES-256-GCM entirely in the browser; files never leave your device.
- **Presentation Mode** — a fullscreen guided demo with a cinematic intro and team reveal.
- **Animated presentation** in `presentation/` — 14 slides, works offline, press `F` for fullscreen.

## Team — Digital Shield

| Member | Role |
| --- | --- |
| **Mohamed Ebrahim** | Team Leader — Presentation, Website & Caesar Cipher |
| Youssef Badawy El-Sadek | Vigenère & Hill Ciphers |
| Ahmed Ehab Eid | Playfair & Rail Fence Ciphers |
| Ahmed Fouad Abu Shosha | One-Time Pad & AES Cipher |
| Ahmed Gamal Mohamed | RSA Cipher |

Special thanks to **Eng. David Kamal** for his support and encouragement.

## Run locally

1. Open this folder in VS Code.
2. Run `index.html` with the **Live Server** extension, or open it directly in your browser.
3. For the slides, open `presentation/index.html` the same way.

## Project structure

```text
index.html          Website structure and content
style.css           Website styles and animations
script.js           Cipher algorithms and interactions
presentation/       Animated presentation (index.html, style.css, script.js)
```
