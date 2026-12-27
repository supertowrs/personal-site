# Astro Starter Kit: Minimal

## Gift list

The public, unlisted page lives at `/regalos`. Edit `src/data/regalos.js` to change the question, products, prices and store links. Keep existing IDs when updating items. Use a fresh ID for a new gift and place its photo under `public/img/regalos/`. Enter prices manually in euros using a number (`price: 59.99`) or a range (`price: { min: 1800, max: 2199 }`).

Set `justForFun: true` to place a gift in the separate “Por pedir, que no quede” section at the end of the list.

Run `vercel dev` for the page and API together. For development, use a separate private Vercel Blob store with an initial `regalos.json` containing `{}`. Set `BLOB_READ_WRITE_TOKEN` and `GIFT_ANSWER` in the server environment. Never reset an existing store when editing the list. Production limits POST requests to `/api/regalos` to 10 per IP every five minutes.

```sh
npm create astro@latest -- --template minimal
```

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
├── src/
│   └── pages/
│       └── index.astro
└── package.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).
