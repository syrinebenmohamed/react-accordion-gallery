# AccordionGallery: "Nos clients"

React + TypeScript accordion gallery for the clients part of the site. One panel is open; the others show their number and name vertically. Inactive photos are grayscale, the open one is in colour with the sector, the client name, a one-line description and a link to the case study.

Below 640px of available width it becomes a vertical accordion (stacked rows with a `+`).

## Files

```
AccordionGallery/
  AccordionGallery.tsx        component + exported types (only dependency: React)
  AccordionGallery.css        styles, all settings are CSS variables
  AccordionGallery.test.tsx   tests
  index.ts                    lets you write: import AccordionGallery from './AccordionGallery'
ClientsGallery.tsx            ready-to-use clients gallery (data + usage)
clients/*.webp                the 6 client photos
test/                         test setup + ClientsGallery tests
```

## Use

Copy `AccordionGallery/` (you can leave out the `.test.tsx` file), `ClientsGallery.tsx` and `clients/` into your React project, then:

```tsx
import ClientsGallery from "./components/ClientsGallery";

<ClientsGallery />;
```

Or use the component directly:

```tsx
import AccordionGallery, {
  type AccordionGalleryItem,
} from "./AccordionGallery";

const items: AccordionGalleryItem[] = [
  {
    image: "/img/redex.webp",
    label: "Redex",
    eyebrow: "Industrie",
    description: "Mécanique de précision…",
    link: "/etudes/redex",
  },
  // …
];

<AccordionGallery
  items={items}
  defaultIndex={2}
  expandRatio={0.52}
  trigger="hover"
  overlayColor="#0b0b0c"
/>;
```

The files are TypeScript, but they also work in a JavaScript React project: Vite compiles `.tsx` with no setup, and Next.js installs TypeScript for you the first time it sees one.

The font is inherited from the page (Geist Sans on the alvesta site).

## Props

| Prop                       | Type                         | Default       | Description                                                                                                                          |
| -------------------------- | ---------------------------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `items`                    | `AccordionGalleryItem[]`     | required      | `{ image, label, link?, eyebrow?, description?, linkLabel?, alt?, target?, id? }`                                                    |
| `defaultIndex`             | `number`                     | `0`           | Panel open on load                                                                                                                   |
| `expandRatio`              | `number`                     | `0.52`        | Share of the row taken by the open panel (1/items to 0.9)                                                                            |
| `trigger`                  | `'hover' \| 'click'`         | `'hover'`     | Touch screens always use tap                                                                                                         |
| `overlayColor`             | `string`                     | `'#0b0b0c'`   | Colour of the dark gradient over the photos                                                                                          |
| `linkLabel`                | `string`                     | `'Voir plus'` | Text of the link (an item's `linkLabel` overrides it)                                                                                |
| `activeIndex` / `onChange` | `number` / `(index) => void` | none          | Control the open panel from outside (optional)                                                                                       |
| `autoplay`                 | `number`                     | `0`           | Milliseconds per panel to move on automatically (0 = off). Stops on hover, keyboard focus, off-screen, and when reduced motion is on |
| `paused`                   | `boolean`                    | `false`       | Pauses the autoplay (for a pause button)                                                                                             |
| `height`                   | `number \| string`           | `460px`       | Row height on wide screens (number = px, or any CSS length)                                                                          |
| `headingLevel`             | `2 \| 3 \| 4 \| 5 \| 6`      | `3`           | Level of each panel's heading, to fit your page outline                                                                              |
| `hoverDelay`               | `number`                     | `90`          | ms before a hovered panel opens (avoids flicker)                                                                                     |
| `ariaLabel`                | `string`                     | `'Galerie'`   | Name of the gallery for screen readers                                                                                               |
| `className`, `style`       |                              | none          | Passed to the wrapper                                                                                                                |

## CSS variables

Set them on `.ag` or on a `className` you pass:

```css
.my-gallery {
  --ag-height: 480px; /* row height (desktop) */
  --ag-gap: 10px;
  --ag-radius: 20px;
  --ag-duration: 0.75s; /* open / close speed */
  --ag-accent: #fff; /* focus ring + autoplay bar */
  --ag-link-hover: #f6c4c0;
  --ag-row-h: 68px; /* closed row height (mobile) */
}
```

## Accessibility

- Standard accordion pattern: each panel has a heading containing a button with `aria-expanded` and `aria-controls`.
- Each client name is announced once. The vertical label and the large title are visual copies hidden from screen readers.
- Closed panels' text and links are hidden from screen readers and from the Tab key until the panel opens.
- Tab, arrow keys, Home and End move between panels; the focused panel opens.
- With "reduce motion" turned on, panels switch instantly and autoplay is off.

## Development

```bash
npm install
npm test            # 28 tests (Vitest + Testing Library)
npm run typecheck   # TypeScript, strict mode
npm run lint        # oxlint
npm run check       # all three
```

The GitHub Actions workflow in `.github/workflows/ci.yml` runs `npm run typecheck`, `npm run lint` and `npm test` on every push and pull request.

## Before going live

- Replace the `#etude-…` links in `ClientsGallery.tsx` with the real case-study URLs.
- The photos are 560 × 720 px. For a sharper open panel on large screens, use photos at least 1200 px wide.
