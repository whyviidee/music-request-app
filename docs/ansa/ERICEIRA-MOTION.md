# Ericeira — animated coastal frame (first motion asset)

**Implementation status:** Blender source, first playback proxy and still rendered and checked locally on 22 December 2026. Not a venue or final-quality rehearsal. No original event media changed.

The original Ericeira art uses a blush pink canvas, red and green accents, cream lettering and coastal/festive decoration. This separate original 3D asset draws on that palette and mood: sculpted tidal strands, gently drifting confetti, buoy shapes and fireworks silhouettes. It contains no event copy, countdown, QR, song data or baked clock. The center is kept clear for server-driven web overlays. Avoid using it to replace the original poster: retain the original artwork as the fallback and cue style.

## Files
- `scripts/ansa/build_ericeira_motion.py`: deterministic Blender Python source (seed 20261231). No plugin, online asset, font or third-party media needed.
- `live/ericeira-motion.blend`: compressed editable Blender 4.3.2 source. Locked 16:9 orthographic camera, 96-frame periodic cycle at 24 fps, 1920×1080.
- `live/ericeira-motion.mp4`: compact silent H.264 playback proxy (640×360, 12 fps, 48 frames, exactly 4.0 seconds, yuv420p; metadata moved to the beginning for streaming).
- `live/ericeira-motion-preview.webp`: compressed still at 960×540 for review.

## Reproduce

From the repository root, using Blender 4.3+ and optionally FFmpeg:

```sh
blender -b --python scripts/ansa/build_ericeira_motion.py -- --output-dir live --preview --loop
```

For the optional higher-quality 1920×1080/24 fps master (not generated or validated in this checkpoint):

```sh
blender -b --python scripts/ansa/build_ericeira_motion.py -- --output-dir live --full-loop
```

The latter deliberately renders to a different file, `live/ericeira-motion-full.mp4`, allowing a quality/performance comparison before replacing the proxy. The saved source already contains the full-HD settings. Blender can also render additional codecs or resolutions from that source; do not commit a large master without checking repository size.

## Local verification and limitations

- Headless Blender 4.3.2 produced the scene and rendered the 48-frame proxy; the renderer emitted EGL warnings but completed the render and exited normally.
- Reopened the saved blend; confirmed camera, 1920×1080 scene resolution, 24 fps, 96 frames, and 96 scene objects. Tested representative animated transform at frame 49 differs from frame 1, and frame 97 (the unrendered looping endpoint) exactly matches frame 1 within 1e-5.
- Inspected the rendered 960×540 still. FFprobe confirmed H.264, 640×360, yuv420p, 12 fps, 48 frames and four-second duration. FFmpeg decoded the complete proxy without errors; decoded frame 0 and frame 24 have different MD5 hashes.
- Attempted local browser playback; the installed Chromium launcher references a missing `/usr/lib/chromium/chromium` executable, so browser verification was blocked before playback. Browser autoplay policy, projected text contrast, physical LED output, reduced-motion handling, synchronization with the application and venue hardware have not been independently certified here. Integrate with muted/loop/playsinline and a static image/CSS fallback, never make the countdown depend on the video. Test on the actual equipment. A four-second proxy is not a finished scene pack or production GO.
- No rapid strobes or intermittent flashes are programmed; actual venue review is still required.
- Original poster unchanged, no paid resources, no user Windows session accessed.
