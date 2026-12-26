# framekit
A Web client-side processing for collaging images.

## Run locally

From the repository root, start a local server with Python 3.

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [Framekit on localhost](http://127.0.0.1:8080/). Photos are processed in your browser.

## Build the offline app

Run `node package.cjs` from the repository root to create `Framekit.html`. Open it in Edge or Chrome without a server or internet connection. All models and sample assets are included.

## Make a collage

1. Drop JPG, PNG or WebP files onto the editor. They replace the sample portraits. You can also paste an image from your clipboard. With Auto-crop faces on, each detected person becomes a portrait. Up to 50 portraits fit in a grid, including people from group photos.
2. Choose 1–20 photos per row. Rows are added as needed. Spacing and outer margin are measured in pixels of the final PNG.
3. Open Review faces to check the original group photo. Click a numbered box to exclude or include someone. Draw a box around a missed face from forehead to chin. Select Keep together to put the group back into one tile. Click Apply to save your selections.
4. Click or tap a portrait to change the zoom, drag it within the frame, toggle background removal or change its position. With White background on, brush over unwanted areas using Erase. Use Restore to bring back the original pixels. Zoom in for finer adjustments. An amber warning marks a portrait to review. Click Apply to keep changes.
5. Set the pixel dimensions per portrait. Use the download icon in the individual editor for a single PNG. The lower right of the workspace shows the grid dimensions. Download PNG saves the collage as one RGB image encoded losslessly from the original sources. Save before closing the tab or refreshing.

## Framing and quality

The crop uses eye locations from MediaPipe face detection. A typical 2.5-inch pupil separation is used to estimate a frame 12.5 inches wide, allowing approximately 5 inches outside each eye and 7 above them. The target eye line is 44.8% down the frame. Face box width, image edges and available shoulder space constrain the result. Physical distances and the collarbone position are estimates. The app does not identify people.

Use the original high-resolution group photo whenever possible. Auto-crop scans overlapping regions for faces, merges repeated detections, and uses a point on each face to guide background removal separately. Small faces, glasses, shadows, overlaps and loose hair can affect detection or separation. With no detection, a center crop is provided for manual adjustment. Use Review faces to add people manually. If the background cannot be removed, the original is retained. Hidden parts of a person cannot be recovered from a photograph.

A higher output size cannot restore detail absent from a source image. Large grids take more memory and some image viewers limit the maximum height or width. The encoder writes scanline bands to avoid the maximum height of a single browser canvas. The largest preset creates 360 million portrait pixels in a full batch, before spacing.

## Source

The dist directory is a standalone static site. Serve it at a web root over HTTPS or localhost with standard MIME types for JavaScript modules and WebAssembly. Use a recent browser with WebGL, WebAssembly SIMD, createImageBitmap and CompressionStream. There is no backend, external API key, analytics, or server-side photo storage.

No npm dependencies are required.

Application code lives in dist/app.js, dist/groups.js, dist/png.js, dist/style.css and dist/index.html. Licenses and model sources are in dist/assets. The sample sheet is dist/assets/portraits.png. See SAMPLE-PROMPT.txt for generation details.
