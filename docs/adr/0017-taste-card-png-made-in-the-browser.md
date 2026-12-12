# Taste Card: the PNG is made in the browser

The Taste Card (#106) is meant to be shared as a picture, so the page has a Save PNG button (#112). AniDuel! has no server (it is static pages on GitHub Pages), so the picture has to be made by the visitor's browser, from the card as the page draws it.

## Decision

- **Export the card as drawn.** The card is already laid out at its real size, 1080x1350, and only scaled down on screen. Save PNG takes that element unscaled and turns it into a 1080x1350 PNG (pixel ratio 1, whatever the screen's) with [html-to-image](https://github.com/bubkoo/html-to-image) (MIT): it draws the element through an SVG `foreignObject` onto a canvas, with the page's web fonts and the pictures inlined.
- **AniList's pictures come with CORS.** Checked on 2026-12-12: `s4.anilist.co` answers an image request that carries an `Origin` header with `Access-Control-Allow-Origin` set to that origin (and `Vary: Origin`), for covers and avatars alike. So the card's `<img>`s ask with `crossOrigin="anonymous"`; the export can read them and the canvas isn't tainted. If AniList ever stops sending the header, the covers would stop showing on the card, not only in the PNG, and this decision needs looking at again.
- **The button waits for the whole card.** It is disabled until every picture on the card has loaded (or failed), so the PNG never misses one.
- **On a phone, the picture is shown full screen.** A desktop browser downloads `<user>-taste-card.png`. On a touch screen (`pointer: coarse`), or where the browser can't download, the PNG opens full screen to press and hold and save to the photos, with a Download link under it, because many phone browsers, in-app ones above all, ignore a download or file it out of sight.

## Considered Options

- **A server or a serverless function that renders the card**: the same picture for everyone, but AniDuel! would need hosting it doesn't have, for one button.
- **Drawing the card again on a canvas by hand**: no library, but a second copy of the card's layout to keep in step with the first.
- **html2canvas**: well known, but it redraws the CSS itself, so the picture can drift from the screen, where html-to-image lets the browser draw the card.
- **The Web Share API with the file**: a neat share sheet on phones, but not on every browser, and not asked for yet.
