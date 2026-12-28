# ZEOZ Streaming

A standalone, responsive movie/anime/TV catalog with a cinema-inspired dark interface, title search, browser-local watchlist, episode selection and a guest video player. Visitors never need to create an account.

## Launch locally

Requires Node.js 20 or newer. There are no external package dependencies.

```sh
npm run check
npm start
```

Open http://localhost:3000. For Vercel, import this repository normally; the checked-in `vercel.json` runs `npm run build` and publishes the `dist` directory. For other static hosts use the same build command and output directory. The included Node server is for local development.

## Catalog and playback

Edit `catalog.js` to add titles and authorized media. Each title has a unique ID, category, title, year, genre, synopsis, optional poster URL, and optional source:

```js
source: {
  type: 'video', // 'embed' for an authorized iframe URL
  url: 'https://your-authorized-cdn.example/video.mp4',
  credit: 'Rights holder / license',
  reference: 'https://your-authorized-cdn.example/license'
}
```

Series may use an `episodes` array of objects containing `id`, `title`, and `source`. Direct files use the browser video player; approved embeds use a sandboxed iframe. The included public-domain silent film and serial sources are documented in the catalog. Modern examples are metadata-only until a licensed source is provided. Playback rights, availability, and embedding permissions must be independently verified before publication.

**No credentials or third-party streaming token is included.** Public catalog URLs are visible to visitors; never put private credentials into them. Local watchlists are stored only on the visitor's device.

## Files

- `index.html` — accessible app shell
- `styles.css` — responsive visual system
- `catalog.js` — editable title records and source helpers
- `app.js` — search, category navigation, watchlist, player, and episode routing
- `server.js` — dependency-free local HTTP server
- `test/catalog.test.js` — catalog regression tests

The app does not distribute or reconstruct copyrighted audio or video. Use material you own, public-domain material, or appropriately authorized sources.

## Live discovery and search

The Vercel serverless route at `/api/catalog` searches the Apple movie catalog, Jikan (MyAnimeList), and TVmaze using public metadata endpoints. It also loads movie discovery, currently airing anime, and scheduled series for the initial shelves. No API keys are needed. Results are capped per provider, cached, and tolerate partial outages. TVmaze data is attributed under CC BY-SA. Apple playback previews and promotional artwork are not used; Apple catalog results link to their official listing. No unlicensed media URLs are added by search. Direct title and episode playback still uses the curated, authorized source fields in `catalog.js`. Set up additional licensed sources independently before enabling playback for newer titles.
