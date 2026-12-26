# Framekit
Create portrait collages, edit lower thirds and import frames in your browser.

## Run locally

From the repository root, start a local server with Python 3.

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [Framekit on localhost](http://127.0.0.1:8080/). Photos are processed in your browser.

## Build the offline app

Run `node package.cjs` from the repository root to create `Framekit.html`. Open it in Edge or Chrome without a server or internet connection. All models and sample assets are included.

## Appearance

Framekit follows your device's light or dark setting until you choose a theme with the sun and moon switch in the header. Framekit saves your choice as `framekit.theme` in local storage for this browser and site address. If storage is blocked, the switch still works until the page reloads. Changing the theme leaves the collage, frame artwork and exported PNG colors unchanged.

## Take the guided tour

On the first visit, a six-step tour highlights the controls for adding photos, arranging the grid, cropping faces, editing portraits, importing frames and saving the PNG. Use **Back** and **Next** or the left and right arrow keys. Choose **Skip tour** or press Escape to leave early. Open **How it works** (the question mark) and select **Replay tour** at any time.

Framekit saves a single `framekit.tourSeen.v1` flag in the browser's local storage when the tour first opens. It uses session storage if local storage is unavailable. Clearing site data or using a different browser or site address can make the tour appear again. If the browser blocks both storage options, the tour may appear on each visit. This preference contains no photos, edits or user identifiers.

## Make a collage

1. Drop JPG, PNG or WebP files onto the editor. They replace the sample portraits. You can also paste an image from your clipboard. With Auto-crop faces on, each detected person becomes a portrait. Up to 50 portraits fit in a grid, including people from group photos.
2. Choose 1–20 photos per row. Rows are added as needed. Spacing and outer margin are measured in pixels of the final PNG.
3. Open Review faces to check the original group photo. Click a numbered box to exclude or include someone. Draw a box around a missed face from forehead to chin. Select Keep together to put the group back into one tile. Click Apply to save your selections.
4. Click or tap a portrait to adjust zoom, drag it within the frame, toggle background removal or change its position. Auto-crop checks for transparent or blank white space below the shoulders and fits each subject to the bottom of the 4:5 tile. Use **Auto-fit** in the editor to repeat this after manual changes. With White background on, use Erase to remove unwanted areas or Restore to bring back original pixels. Zoom in for finer adjustments. An amber warning marks a portrait to review. Click Apply to keep changes.
5. Set the pixel dimensions per portrait. Use the download icon in the individual editor for a single PNG. The lower right of the workspace shows the grid dimensions. Download PNG saves the collage as one RGB image encoded losslessly from the original sources. Save before closing the tab or refreshing.

## Import frames and edit lower thirds

1. Click **Import frames** and select one or more PNG or PSD files. A frame surrounds the entire collage. Use **Frame & text** to switch designs. **Show frame** toggles between the framed layout and your original grid.
2. Framekit fits the portraits into the photo opening and centers partial rows. Use **Adjust photo area** to correct the detected edges. On the **Collage** tab, change the number of photos per row, spacing or margin. Reset the grid to restore automatic fitting.
3. Enter one or two lines of lower-third text. Framekit uses the corresponding Photoshop text layer when available. You can change the font, style, size, color and vertical position. Long lines shrink to fit. Changing the color turns off the PSD text effects.
4. If the original font is unavailable, Framekit uses DM Sans. Use **Load font** to select a local TTF, OTF, WOFF or WOFF2 file for a closer match. Imported fonts and frames stay in the current browser tab and are cleared when you refresh.
5. **Download PNG** exports the collage at the frame's original pixel dimensions by default. **Frame export** lists larger sizes supported for that frame. **Blank PNG** saves the original frame artwork without portraits or the editable caption.

For PSD import, use an 8-bit RGB file with visible artwork and separate lower-third type layers. Framekit reads the font name, transformed pixel size, weight, italic style, tracking, placement and supported gradients and shadows. It recognizes one-line and two-line variants. Complex masks and Photoshop effects may render differently. The PSD reader and its licenses are bundled with the app.

For PNG import, use a clear or white rectangular photo opening and a blank caption area. PNGs have no editable Photoshop text layers, so Framekit supplies a default caption style. Any lettering baked into the image will remain visible.

## Framing and quality

The crop uses eye locations from MediaPipe face detection. A typical 2.5-inch pupil separation is used to estimate a frame 12.5 inches wide, allowing approximately 5 inches outside each eye and 7 above them. The target eye line is 44.8% down the frame. Face box width, image edges and available shoulder space constrain the result. Physical distances and the collarbone position are estimates. The app does not identify people.

Use the original high-resolution group photo whenever possible. Auto-crop scans overlapping regions for faces, merges repeated detections, and uses a point on each face to guide background removal separately. Small faces, glasses, shadows, overlaps and loose hair can affect detection or separation. With no detection, a center crop is provided for manual adjustment. Use Review faces to add people manually. If the background cannot be removed, the original is retained. Hidden parts of a person cannot be recovered from a photograph.

A higher output size cannot restore detail absent from a source image. Large grids take more memory and some image viewers limit the maximum height or width. The encoder writes scanline bands to avoid the maximum height of a single browser canvas. The largest preset creates 360 million portrait pixels in a full batch, before spacing.

## Source

The dist directory is a standalone static site. Serve it at a web root over HTTPS or localhost with standard MIME types for JavaScript modules and WebAssembly. Use a recent browser with WebGL, WebAssembly SIMD, createImageBitmap and CompressionStream. There is no backend, external API key, analytics, or server-side photo storage.

No npm dependencies are required.

Application code lives in dist/app.js, dist/theme.js, dist/tour.js, dist/frames.js, dist/groups.js, dist/png.js, dist/style.css and dist/index.html. The logo is in dist/assets/framekit.svg and the SVG icon sprite is in dist/index.html. Licenses and model sources are in dist/assets. The sample sheet is dist/assets/portraits.png. See SAMPLE-PROMPT.txt for generation details.
