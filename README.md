# VALZI Voice Studio — Android project

## Status
This archive contains the web app source, Cloudflare Worker proxy, Capacitor configuration, and GitHub Actions workflow. It is a source project, not an APK.

## Build APK
1. Upload the contents of this ZIP to the root of a GitHub repository (keep the `.github`, `backend`, and `www` folders).
2. In GitHub, open **Actions** and run **Build VALZI Voice Studio Android APK**. A push to `main` or `master` also triggers the workflow.
3. When the run succeeds, open its **Artifacts** section and download `VALZI-Voice-Studio-Debug-APK`.

The workflow creates the native `android/` project during CI, so that folder is intentionally not included in this archive.

## Configure the AI backend before expecting TTS to work
1. Deploy `backend/worker.js` as a Cloudflare Worker.
2. Add a Worker Secret named `GEMINI_API_KEY` in the Cloudflare dashboard. Do not put the key in this project, GitHub source, or the APK.
3. Set `BACKEND_PROXY_URL` in `www/index.html` to the deployed Worker base URL (without `/tts` or `/transcript`), then commit the change and rebuild the APK.

The Worker accepts JSON POST requests at `/tts` and `/transcript`, with an 8 MB request-body limit. Its CORS policy is permissive to support the Android WebView. CORS is not authentication: the Worker URL is public, and this version does not implement per-user authentication or a hard quota/rate limit. Apply Cloudflare rate-limiting/WAF controls before sharing the app publicly, and monitor Gemini usage.

## Free-tier note
Cloudflare Workers and Gemini API may offer free quotas, but they have usage limits and availability/model restrictions. Free does not mean unlimited.
