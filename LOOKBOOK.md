# Shop the look

Select one of the four velvet cases below the portrait on the last screen of the campaign. Hover over the jewellery or use Tab to bring up a photograph, product name and code. Select the piece or its label to see the catalogue listing. Touch devices also provide direct links under the cases. The heart beside the main button saves the current necklace or haram.

The [mobile](previews/45-mobile-magnifier.jpg) and [desktop](previews/46-desktop-magnifier.jpg) magnifier starts on the pendant. Drag the lens or move the pointer to the jewellery you want to inspect. The zoom button also works with the arrow keys. Press Escape or select the button again to return to shopping. The same control follows the selected angle in each product gallery.

Each product page links to the other two pieces. **See it worn** opens the matching set. **Enquire to buy** opens the jeweller’s listing in a new tab. Choose **Inquiry Now** there to ask about purchasing. Prices and availability come from Lalithaa. No order is created by opening a link.

## Official product pages

| Look | Necklace or haram | Earrings | Bangles |
| --- | --- | --- | --- |
| Nagash | [Gold Nagash Necklace GNE10534](https://www.lalithaajewellery.com/gold/gold-nagash-necklace-5) | [Gold Nagash Drops 26N130290](https://www.lalithaajewellery.com/gold/gold-nagash-drops-2) | [Gold Stone Bangles GBA0030005](https://www.lalithaajewellery.com/gold/gold-stone-bangles-4) |
| Polki | [Gold Polki Necklace GUN05767](https://www.lalithaajewellery.com/gold/gold-polki-necklace-15) | [Gold Nagash Drops GDR07767](https://www.lalithaajewellery.com/gold/gold-nagash-drops-6) | [Gold Stone Bangles GBA0030009](https://www.lalithaajewellery.com/gold/gold-stone-bangles-2) |
| Emerald | [Gold Polki Haram GUN05762](https://www.lalithaajewellery.com/gold/gold-polki-haram-1) | [Gold Nagash Drops GDR07767](https://www.lalithaajewellery.com/gold/gold-nagash-drops-5) | [Gold Stone Bangles GBA0030004](https://www.lalithaajewellery.com/gold/gold-stone-bangles-5) |
| Peacock | [Gold Nagash Necklace GNE07720](https://www.lalithaajewellery.com/gold/gold-nagash-necklace-10) | [Gold Nagash Drops GDR07767](https://www.lalithaajewellery.com/gold/gold-nagash-drops-1) | [Gold Stone Bangles GBA0030007](https://www.lalithaajewellery.com/gold/gold-stone-bangles) |

The three listings with code GDR07767 have different photographs and URLs. Keep each design’s unique record ID and slug. Each pairing is an editorial selection. The portraits and case thumbnails illustrate the styling, and small details can differ from the product photographs. Refer to the catalogue photo and confirm specifications with the jeweller before purchase.

## Development

Preview the four sets at `#/try-on?look=nagash`, `#/try-on?look=polki`, `#/try-on?look=emerald` and `#/try-on?look=peacock`. The unqualified `#/try-on` still plays the original journey. Replay starts with the Nagash design in the jewellery case.

[looks.js](src/looks.js) associates each piece with its outline in a 1774 × 887 viewBox. [Lookbook.jsx](src/Lookbook.jsx) renders the portrait, clips the shine to those outlines, links each pair as one keyboard target, and shows the selected piece in the catalogue. The transparent extra stroke widens the target independently of the visual highlight. [lookbook.css](src/lookbook.css) handles responsive placement, transitions and reduced motion. [Browser tests](tests/looks.spec.js) exercise the five areas on each portrait and the twelve individual pages.

## Artwork

The built-in ImageGen tool created three edits of the [original Nagash portrait](static/lalithaa/finalpose.webp) and one four-panel case image. The model is fictional. The original local references are in `D:/lalithaajewellery/public/lalithaa`. The project archive includes the production WebP files. Descriptive terms in the generation prompts are visual directions only. The jeweller's listing is the source for materials and stones.

### Polki

Saved to `D:/lalithaajewellery/public/lalithaa/look-polki.png` and packaged as [look-polki.webp](static/lalithaa/look-polki.webp).

References in order include `finalpose.png`, `2045.jpg`, `2024.jpg`, `596.jpg`.

Edit image 1 in place for a luxury Indian gold jewellery try-on. Exactly the original 2:1 wide panoramic aspect ratio. Preserve every detail of the photograph except the jewellery: identical adult woman, face, skin, eyes, smile, arms, pose, hair, flowers, sari, light, dark teal bokeh background, exact camera crop and scale. Keep the left-side negative space. Do not zoom or recompose. Replace the necklace with the exact design in image 2, both earrings with the pair in image 3, and ALL the bangles with the pair in image 4 (one on each wrist). Match shape, colours, detailing, scale and proportion of the referenced products closely. A broad but delicate white stone Polki lacework V-shaped collar with a fringe of pink square rubies and a single pearl at the central bottom point, sitting along the collarbones. No big pendant. The round pink flower studs have a little hanging jhumka each. Each wrist wears one slender double row of white stone pavé gold with a red flower. Photorealistic fine craftsmanship in a warm cinematic editorial. Natural contact shadows, realistic metallic glints. No words, watermarks or new objects.

### Emerald

Saved to `D:/lalithaajewellery/public/lalithaa/look-emerald.png` and packaged as [look-emerald.webp](static/lalithaa/look-emerald.webp).

References in order include `finalpose.png`, `2033.jpg`, `2023.jpg`, `578.jpg`.

Edit image 1 in place for a luxury Indian gold jewellery try-on. Exactly the original 2:1 wide panoramic aspect ratio. Preserve every detail of the photograph except the jewellery: identical adult woman, face, skin, eyes, smile, arms, pose, hair, flowers, sari, light, dark teal bokeh background, exact camera crop and scale. Keep the left-side negative space. Do not zoom or recompose. Replace the necklace with the exact design in image 2, both earrings with the pair in image 3, and ALL the bangles with the pair in image 4 (one on each wrist). Match shape, colours, detailing, scale and proportion of the referenced products closely. A long V shaped haaram, delicate narrow gold leaf links with spaced emerald green ovals and a teardrop gold pendant with white pearl fringe. Let it fall lower on her chest to just touch her sari border, still fully visible. No choker. Lotus green centred gold jhumkas with a tiny single gold drop. One slender bangle of linked gold, red and green gemstones on each wrist. Photorealistic fine craftsmanship in a warm cinematic editorial. Natural contact shadows, realistic metallic glints. No words, watermarks or new objects.

### Peacock

Saved to `D:/lalithaajewellery/public/lalithaa/look-peacock.png` and packaged as [look-peacock.webp](static/lalithaa/look-peacock.webp).

References in order include `finalpose.png`, `2010.jpg`, `2012.jpg`, `592.jpg`.

Edit image 1 in place for a luxury Indian gold jewellery try-on. Exactly the original 2:1 wide panoramic aspect ratio. Preserve every detail of the photograph except the jewellery: identical adult woman, face, skin, eyes, smile, arms, pose, hair, flowers, sari, light, dark teal bokeh background, exact camera crop and scale. Keep the left-side negative space. Do not zoom or recompose. Replace the necklace with the exact design in image 2, both earrings with the pair in image 3, and ALL the bangles with the pair in image 4 (one on each wrist). Match shape, colours, detailing, scale and proportion of the referenced products closely. A twin peacock carved antique gold scalloped choker, centred with an ornate white gem fan and one single large lustrous white pearl drop. Lotus stud gold jhumkas with one large white pearl each. Slim white pavé stone encrusted gold bangle on each wrist. Photorealistic fine craftsmanship in a warm cinematic editorial. Natural contact shadows, realistic metallic glints. No words, watermarks or new objects.

### Jewellery boxes

Saved to `D:/lalithaajewellery/public/lalithaa/look-boxes.png` and packaged as [look-boxes.webp](static/lalithaa/look-boxes.webp).

References in order include `2003.jpg`, `2045.jpg`, `2033.jpg`, `2010.jpg`.

Create a perfectly square ecommerce photographic plate with a 2 by 2 grid of four exactly equally sized squares. No margins or gutters. Each quadrant shows a single open luxurious midnight teal velvet jewellery presentation case viewed straight down cameras exactly parallel to the velvet pad. Each case is square, fills its quadrant edge to edge, narrow raised dark teal padded edges with fine gold piping. All four cases identical, no lids visible. A full gleaming real gold Indian necklace in each centred tray, LARGE, spans 85% tray width, matching the exact four necklace designs in the references. Top left image 1 Nagash gold with large goddess pendant with green drops, top right image 2 sparkling white polki collar with pink gems, bottom left image 3 longer gold chain with emeralds and small pearl fringe pendant, bottom right image 4 broad carved peacock scalloped gold choker with single pearl. Include matching small jhumka earring pair within each necklace curve. Impeccably arranged, no overlaps. Dramatic directional highlights on metal, dark rich velvet, high contrast thumbnail legibility. No labels or writing, no people, no hands, no additional background.
