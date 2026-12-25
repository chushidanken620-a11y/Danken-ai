# Danken AI — standalone Cloudflare Pages project

Danken AI is a mobile-friendly AI assistant built with Cloudflare Pages Functions and the Workers AI binding. The project is designed to be edited and deployed from a phone. **This package is a development build; do not deploy until the connected model tests have passed.**

## Project structure

This ZIP already contains the website at the project root. Keep this structure when uploading it to the GitHub repository:

- `index.html`
- `styles.css`
- `app.js`
- `functions/api/chat.js`
- `functions/api/status.js`
- `functions/api/image.js`
- `functions/api/transcribe.js`
- `functions/api/speak.js`
- `functions/api/realtime-token.js` — securely creates short-lived OpenAI Realtime client credentials.
- `founder/` — the five founder gallery photographs
- `PXL_20261013_113749010.PORTRAIT~2.jpg` — welcome-screen background image

Do not create a `public/` folder around these files. The root-level `index.html` and `founder/` folder are intentional.

## Included features

- Founder identity: the backend knows the approved public biography of Chushi Danken (DC), founder of Danken AI and creator of Smoke Sounds. The About dialog contains five founder photographs.
- Chat with browser-local conversation history and streamed text responses.
- Text attachments: TXT, Markdown, CSV and JSON.
- PDF text extraction for selectable-text PDFs (first 25 pages).
- DOCX text extraction.
- Image understanding through Cloudflare's Llama 3.2 11B Vision model. Up to three JPG, PNG or WebP images may be attached to one prompt; each image must be under 4 MB.
- Text-to-image generation with FLUX.1 schnell.
- Voice-note recording and transcription with Whisper.
- Read-aloud audio using Deepgram Aura-2.
- Live speech-to-speech voice conversations using the OpenAI Realtime API over WebRTC. The browser receives only a short-lived client secret; the permanent OpenAI API key stays in a Cloudflare Pages secret.
- Response downloads in TXT, Markdown, PDF and Word (DOCX).
- Conversation export in Markdown.
- Responsive mobile layout.

## Cloudflare configuration

The Pages project needs a Workers AI binding:

1. Open the Danken AI Pages project in Cloudflare.
2. Open **Settings → Functions → Workers AI bindings** (the labels may vary).
3. Add a binding with the variable name exactly `AI`.
4. Save the setting and redeploy when Cloudflare requests it.

The `AI` binding is used by the existing Cloudflare Workers AI endpoints. A connected binding does not guarantee that every model is enabled or that the account has enough usage allowance.

### OpenAI Realtime live voice setup

The live-call button uses the OpenAI Realtime API with browser WebRTC. It is separate from the existing voice-note recorder and read-aloud endpoint.

1. An adult account owner should create or use an OpenAI API Platform project, enable billing, and create a project API key with the required Realtime API access.
2. In Cloudflare, open **Workers & Pages → Danken AI → Settings → Variables and Secrets** (the exact labels can vary).
3. Add a **Secret** named exactly `OPENAI_API_KEY` and paste the permanent project API key as its value. Do not add the key to GitHub, `app.js`, `index.html`, or this ZIP.
4. Save the secret and redeploy the Pages project.
5. Open `https://danken-ai.pages.dev/api/status`. The JSON should report `features.liveVoice: true` once the secret is available to the deployed function.
6. Open the site over HTTPS, tap the blue voice button, and allow microphone access. Speak naturally; the server-side voice activity detection is configured to let you interrupt Danken AI while it is speaking. Tap the button again to end the call.

The Cloudflare endpoint `POST /api/realtime-token` calls OpenAI's `POST /v1/realtime/client_secrets` and returns only the short-lived `value` credential. The browser then negotiates WebRTC using `POST /v1/realtime/calls`. The permanent key is never sent to the browser. The client secret is configured to expire after 10 minutes; an already-started session can continue after the credential expires.

**Public-site protection note:** Danken AI currently has no user login. The endpoint checks the browser request origin and keeps credentials short-lived, but an origin check is not user authentication and does not prevent scripted usage or API-cost abuse. Before broad public promotion, configure Cloudflare rate limiting / WAF protections for `/api/realtime-token`, monitor OpenAI usage, and consider adding user authentication or a challenge. Never assume a temporary client secret makes an unrestricted public endpoint abuse-proof.

Realtime voice uses OpenAI API billing and is separate from the Cloudflare Workers AI allowance. A valid API key alone does not guarantee access: project billing, model access, browser microphone permissions, and the live WebRTC connection must all be tested on the deployed site.

### First-time vision model permission

The vision endpoint uses `@cf/meta/llama-3.2-11b-vision-instruct`. Cloudflare's documentation says the account must first accept Meta's license and acceptable-use terms by making an initial agreement request. Open the official [Llama 3.2 Vision setup guide](https://developers.cloudflare.com/workers-ai/guides/tutorials/llama-vision-tutorial/) and follow its current first-use instructions. Do not paste Cloudflare API tokens into chat, source files, or public GitHub repositories.

### Model choices

- Chat: `@cf/meta/llama-3.1-8b-instruct-fast`
- Image understanding: `@cf/meta/llama-3.2-11b-vision-instruct`
- Image generation: `@cf/black-forest-labs/flux-1-schnell`
- Voice transcription: `@cf/openai/whisper`
- Text-to-speech: `@cf/deepgram/aura-2-en`

The earlier MeloTTS model used in the first development package has been replaced: Cloudflare lists `@cf/myshell-ai/melotts` as deprecated and recommends Deepgram Aura-2 instead. See the [Cloudflare model deprecation notice](https://developers.cloudflare.com/changelog/post/2026-11-05-planned-model-deprecations/).

## File and privacy behaviour

- Conversation history is stored in the current browser's local storage. It is not synchronized between devices or accounts.
- Text extracted from uploaded documents is included in the request to the AI model. Treat uploads as content you are choosing to send for analysis; do not upload passwords, identity documents, or other sensitive information.
- Image data is sent to the vision endpoint when the message is submitted. Images are not saved in the chat history.
- The current project does not have user accounts, shared cloud memory, a robust distributed rate limiter, or a CAPTCHA. Anyone who can access the public site may consume the Workers AI allowance.
- Scanned PDFs do not have OCR in this version. If a PDF has no selectable text, Danken AI may not be able to extract its contents.
- The separate microphone / voice-note tool remains push-to-record transcription. The blue voice-call button is wired for continuous OpenAI Realtime WebRTC speech-to-speech; it must still pass the live deployment test checklist before being described as working.
- PDF and Word exports are generated in the browser using third-party CDN libraries. An internet connection is needed for those libraries to load.

## Safe staging test checklist

After deployment is explicitly approved, test each feature in this order:

1. Open `/api/status` and confirm it reports `ready: true`.
2. Send a short text message and confirm the response streams in.
3. Attach a small JPG or PNG and ask Danken AI to describe it. If Cloudflare reports a license requirement, complete the first-use acceptance step above.
4. Generate a simple image and confirm it appears and downloads.
5. Record a short voice note and confirm a transcript is inserted into the composer.
6. Use Read aloud and confirm audio plays.
7. Configure `OPENAI_API_KEY`, tap the blue voice-call button, and verify that a continuous two-way conversation starts, AI audio plays, and speaking over the AI interrupts its response.
8. End the live call and confirm the microphone indicator stops and the microphone is released.
9. Download one response as TXT, Markdown, PDF and Word.
10. Open About and verify all five founder photos load.

Do not announce the features as live until the real Cloudflare endpoints pass these tests. Model availability, account permissions, quotas and output formats must be confirmed on the actual Cloudflare account.

## Official documentation

- [Workers AI bindings](https://developers.cloudflare.com/workers-ai/configuration/bindings/)
- [Workers AI pricing and usage](https://developers.cloudflare.com/workers-ai/platform/pricing/)
- [FLUX.1 schnell](https://developers.cloudflare.com/workers-ai/models/flux-1-schnell/)
- [Llama 3.2 Vision](https://developers.cloudflare.com/workers-ai/models/llama-3.2-11b-vision-instruct/)
- [Whisper transcription](https://developers.cloudflare.com/workers-ai/models/whisper/)
- [Deepgram Aura-2 speech](https://developers.cloudflare.com/workers-ai/models/aura-2-en/)
- [Pages Functions](https://developers.cloudflare.com/pages/functions/)
- [OpenAI Realtime API guide](https://developers.openai.com/api/docs/guides/realtime)
- [OpenAI WebRTC guide](https://developers.openai.com/api/docs/guides/voice-webrtc)
- [OpenAI Realtime client secrets API](https://developers.openai.com/api/reference/resources/realtime/subresources/client_secrets/methods/create)

