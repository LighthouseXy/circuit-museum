# Circuit Museum

[Visit the museum](https://circuit-museum.lighthousexy.workers.dev/) · [Collection](https://circuit-museum.lighthousexy.workers.dev/exhibits/) · [Chronicles](https://circuit-museum.lighthousexy.workers.dev/chronicles/) · [简体中文](README.zh-CN.md)

Circuit Museum traces the history of everyday electronics through 400 products. Start with a [Sony Walkman](https://circuit-museum.lighthousexy.workers.dev/exhibits/sony-tps-l2/), explore the [iPhone 4](https://circuit-museum.lighthousexy.workers.dev/exhibits/iphone-4/), or follow a device through the changes in design, technology and daily life. The exhibition and its articles are in Chinese.

## Explore the collection

- Search by brand or model and combine product type, decade, reading line and [design award](https://circuit-museum.lighthousexy.workers.dev/awards/) filters. Try [任天堂 Switch](https://circuit-museum.lighthousexy.workers.dev/exhibits/?q=%E4%BB%BB%E5%A4%A9%E5%A0%82+Switch) or [iPhone 4 苹果](https://circuit-museum.lighthousexy.workers.dev/exhibits/?q=iPhone+4+%E8%8B%B9%E6%9E%9C). Copy the URL to share the results.
- Browse 24 product types or follow 16 themed histories across 45 stages and 409 entries. Exhibit articles cite 744 source records and the chronicles cite 729.
- View 146 exhibits with primary photographs and a separate internal view of the HP-35. The other 254 entries show the model, date and sources while the team checks potential photographs. Five video links lead to their original publishers.

## Run locally

Use Node.js 22 or later. The site builds offline with the files in this repository and Node.js built-ins.

```sh
npm run build
npm run dev
```

Open <http://127.0.0.1:4173/>. Set `PORT` to change the port. Rebuild after changing source data, templates, scripts, photos or styles.

## Verify and publish

```sh
npm run lint
npm run build
npm test
```

[GitHub Actions](.github/workflows/verify.yml) runs these checks on Node.js 22 and 24 and checks that the generated catalog matches the committed version. Tests read the pages in `dist/`, including their metadata, sitemap and photo credits.

Run the browser checks against the local preview. The homepage check covers the photo comparison, three trails, quiz and return links. It saves screenshots in `output/home-gallery/`. The exhibition check covers the tour, photo markers, zoom, folio pages and chronicle links. It saves screenshots in `output/phase-one/`. Run the last three checks in a separate checkout to keep existing evidence in `docs/evidence/` intact.

```sh
node tests/home-browser.mjs /path/to/playwright /path/to/chrome
node tests/exhibition-browser.mjs /path/to/playwright /path/to/chrome
node tests/expanded-browser.mjs /path/to/playwright /path/to/chrome
node tests/awards-browser.mjs /path/to/playwright /path/to/chrome
node tests/photos-browser.mjs /path/to/playwright /path/to/chrome docs/evidence/photo-expansion/round4
```

[Wrangler](wrangler.jsonc) builds the site and publishes `dist/` as Cloudflare Workers static assets. Run `wrangler deploy --dry-run` to check the bundle. An authorized maintainer can publish with `wrangler deploy`. If the public hostname changes, update the canonical origin in [the builder](scripts/build.mjs), [publishing tests](tests/publishing.test.mjs) and museum links.

## Maintain the collection

- Edit [the exhibition](src/exhibition.json) to change the featured object, tour order, first folio page and photo notes. Marker coordinates are percentages of the original photo width and height, measured from its top left. Check their placement when replacing a photo.
- In the same file, `comparison` pairs two objects, `trails` links three sets of exhibit slugs to their chronicles, and `riddles` holds questions, clues and answers. After replacing a photo, check the horizontal and vertical percentages for `focus` and `compactFocus`, the quiz `zoom` factor and permission to show close-ups.
- Edit [the catalog](docs/collection.json) and [chronicles](docs/chronicles.json). Keep exhibit IDs and slugs stable. The build regenerates [the site data](src/collection.json).
- For corrections, include the precise model, original source, supported claim, date checked and any limits of the evidence. Distinguish curatorial interpretation, manufacturer claims and individual experience.
- Match each photo to the exact model and check the source file, license and permitted edits. Record its creator, source, terms and changes in [the image registry](src/image-overrides.json). See [the latest photo records](docs/evidence/photo-expansion/round4/imported-photos.json) for source and output checksums. Optional image-processing scripts use Sharp.
- [The media register](docs/media-register.json) collects earlier candidates and video links. Keep videos linked to the publisher.

## License and history

The [MIT License](LICENSE) covers the original software and technical documentation listed in [the license scope](LICENSE-SCOPE.md) and [path inventory](docs/licensing/PATH-SCOPE.json). Preserve the copyright and permission notices when redistributing covered work. Museum databases, editorial content, third-party software, images, video, screenshots, fonts and hardware retain their respective rights. See [third-party notices](docs/licensing/THIRD-PARTY-NOTICES.md) and the per-image records.

[Development history](DEVELOPMENT_HISTORY.en.md) · [Implementation notes](docs/implementation.md) · [Earlier tests](docs/test-results.md) · [October 2026 preview and screenshots](https://github.com/LighthouseXy/circuit-museum/blob/6112c97b6852fffc94215fb18e23860a078af3c6/README.md#development-preview-and-screenshots) · [Screenshot credits](docs/screenshots/circuit-museum/ATTRIBUTION.md)
