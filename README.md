# Pure Aqua Balidih

Pure Aqua is a 20-liter RO drinking water service website for Balidih, Bokaro, Jharkhand. It runs on the Next.js App Router with React and Tailwind CSS. The original page content and browser interactions are retained in the Next.js app so the site keeps its existing look and behavior.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. For a production build, run `npm run build`, then `npm start`.

## Project structure

- `app/page.jsx` is the Next.js route and `app/HomeExperience.jsx` contains the site as JSX.
- `app/site-interactions.js` retains the original browser interactions.
- `app/` contains the Tailwind entry point, original visual styles, and API route.
- `public/assets/` contains the original images.

The notification endpoint optionally uses `CALLMEBOT_APIKEY` and `OWNER_WEBHOOK_URL` environment variables. Public contact details and UPI ID are managed via Admin Site Control (`config/publicSettings`) or environment variables.

Owner: Jeeshan Ali (Pure Aqua Balidih)
