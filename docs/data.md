## Data

Games are stored in Firestore: the database name comes from `VITE_FIREBASE_DATABASE_NAME`, the collection is `product`. The app loads the whole collection once (up to 100 documents), keeps it in memory and maps each document to the types from `src/types/product.ts`.

Firestore cannot filter and paginate the way the catalog needs here, so filtering, sorting and paging are done on the client by pure functions. The database only provides the data.

### Firestore document

The collection is flat: no nested objects. The document id is the game slug (for example `beehive-valley`), it is not stored as a field.

| Field               | Type      | Description                                                                                                             |
| ------------------- | --------- | ----------------------------------------------------------------------------------------------------------------------- |
| `name`              | string    | Display name                                                                                                            |
| `genre`             | reference | Link to `categories/<tag>`, one of `puzzle`, `arcade`, `strategy`, `farm`, `adventure`, `simulation`, `music`, `casual` |
| `priceCents`        | number    | Price in cents as an integer, `0` means Free. Formatted for display by `formatPrice`                                    |
| `status`            | string    | `"available"` or `"coming-soon"`. Coming soon games cannot be opened or added to the cart                               |
| `featured`          | boolean   | Whether the game is shown on the home page                                                                              |
| `url`               | string    | Link to play the game, may be an empty string                                                                           |
| `shortDescription`  | string    | One or two sentences for the catalog card                                                                               |
| `fullDescription`   | string    | Full description for the game dialog                                                                                    |
| `heroImageAlt`      | string    | Alt text for the catalog card image                                                                                     |
| `cardImageAlt`      | string    | Alt text for the dialog image                                                                                           |
| `specsPlayers`      | string    | Plain text, for example `Solo`                                                                                          |
| `specsDurationFrom` | number    | Minimal play time in minutes                                                                                            |
| `specsDurationTo`   | number    | Maximal play time in minutes (the same as `From` if the time is fixed)                                                  |

An unknown `status` is treated as `coming-soon` and logged to the console, so a typo in the database is visible.

### App types

`src/api/products-mapper.ts` turns a document into these shapes. Nothing outside the mapper knows about the Firestore format.

| Type             | Fields                                                                                            | Used by                  |
| ---------------- | ------------------------------------------------------------------------------------------------- | ------------------------ |
| `Product`        | `slug`, `name`, `category`, `priceCents`, `status`, `isFeatured`, `shortDescription`, `heroImage` | home page, catalog cards |
| `ProductExtra`   | `fullDescription`, `cardImage`, `specs` (`players`, `durationFrom`, `durationTo`)                 | game dialog              |
| `ProductDetails` | `Product` and `ProductExtra` together                                                             | game dialog              |

The list and the dialog use the same loaded documents, so the dialog opens from a direct link without a second request.

### Images

Only the alt text is stored in the database. Everything else is built from the slug by the mapper. `heroImage` and `cardImage` share the same shape and map directly to a `<picture>` element.

```json
{
  "alt": "Cozy beekeeping game showing a sunny valley",
  "width": 460,
  "height": 215,
  "sources": [
    {
      "type": "image/webp",
      "srcset": "/assets/images/games/beehive-valley-hero.webp 1x, /assets/images/games/beehive-valley-hero@2x.webp 2x"
    }
  ],
  "fallback": "/assets/images/games/beehive-valley-hero.jpg"
}
```

| Image | Size (1x) | Used in                  | File pattern                                                 |
| ----- | --------- | ------------------------ | ------------------------------------------------------------ |
| Hero  | 460x215   | home page, catalog cards | `<slug>-hero.webp`, `<slug>-hero@2x.webp`, `<slug>-hero.jpg` |
| Card  | 1920x1080 | game dialog              | `<slug>-card.webp`, `<slug>-card@2x.webp`, `<slug>-card.jpg` |

The names follow the place where the image is used in the project, not the usual meaning of "hero". Do not swap them.

All images are stored in `public/assets/images/games/`. Paths start with `/` and are relative to the site root. When the site is deployed under a sub-path (`/berlin-guardians/`), `withBase` and `srcsetWithBase` prepend `import.meta.env.BASE_URL` to them.

### Seed data

`docs/games_firebase_flat.json` is the source for the `product` collection: the same fields as in the table above, plus `slug`, which becomes the document id. The app does not read this file, the games are loaded from Firestore.

The file is imported into the database manually with a local one-off script that is not kept in the repository. To change the data, edit the JSON and import it again: documents with the same id are replaced completely.
