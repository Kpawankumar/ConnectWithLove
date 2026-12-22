# Asset inventory

## Original material

| Files | Source and use | Rights and credit |
| --- | --- | --- |
| public/photo0.webp–photo5.webp and public/icon0.webp–icon8.webp | Phase 1 generated illustrations and fictional demo photography. [Prompts and creation details](ARTWORK.md) | Project-generated material. No third-party stock or customer images. No separate stock credit. |
| public/previews/*.webp | Local Chromium captures of the 15 demos via [previews.mjs](../scripts/previews.mjs). File names match template slugs. | Same underlying artwork and font notices. No competitor screenshots. |
| public/audio/0.mp3, 1.mp3, 2.mp3 | Original synthesized melodies. Three 16-note patterns with octave, overtone and lower sine layers, two passes each, rendered as 24 kHz mono and encoded with FFmpeg. The playlist cycles the three recordings for longer albums. | Created for this project from waveforms. No external music, samples or effect packs. FFmpeg is a local encoding tool only. |
| src/templates/** and src/components/Gift.tsx | Handwritten React, Canvas, SVG and CSS illustrations and animations. The homepage phone plays an additional original Web Audio phrase. | Project code. No downloaded template assets. |

The CL monogram in src/app/icon.svg and public/wordmark-192.png and wordmark-512.png is original project artwork. public/social.jpg is the store sharing image. None of these files contain personalized gift data. The homepage audio fallback uses public/audio/0.mp3.

Original work has no third-party asset URL. Its source is the [private project repository](https://github.com/Kpawankumar/ConnectWithLove). The app supplies no user media rights. Only use photos and audio you have permission to share.

## Bundled third-party assets

| Source | License | Actual use and credit |
| --- | --- | --- |
| [Playfair Display](https://github.com/clauseggers/Playfair-Display) | SIL OFL 1.1 | Local normal and italic variable fonts, 2017 Playfair Display Project Authors. Reserved name Playfair Display. |
| [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans) | SIL OFL 1.1 | Local variable body font, 2020 Plus Jakarta Sans Project Authors. |
| [Caveat](https://github.com/googlefonts/caveat) | SIL OFL 1.1 | Local handwritten accent, 2014 Caveat Project Authors. |
| [Lucide React](https://lucide.dev/) | ISC and MIT for Feather-derived icons | Controls and shop icons. Lucide Icons and Contributors and Cole Bemis. |
| [shadcn/ui input](https://ui.shadcn.com/r/styles/new-york-v4/input.json) | MIT | Adapted Phase 1 input. [Notice](SHADCN-LICENSE.txt). |

Fonts are unmodified Fontsource distributions. See [third-party notices](../THIRD_PARTY_NOTICES.md) for the installed license texts, copyright notices and exact package versions. No new npm packages were installed for Phase 2.
