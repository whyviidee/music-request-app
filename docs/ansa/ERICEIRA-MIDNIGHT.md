# Ericeira — midnight countdown / reveal scene

Second original motion backdrop for the ANSA Live Ericeira pilot, distinct from the daytime blush coastal loop. This is a cinematic stage frame inspired by the venue artwork's blush, red, green and cream palette, with a deeper Atlantic-night field and champagne accents. Its middle remains clear for large, high-contrast live countdown and reveal typography. No event text, countdown, clock, QR code, source poster pixels or music are baked into the motion file.

The side sculptures and bottom contours are layered 3D curves. Four staggered groups of firework rays use a quadratic ballistic path under gravity, with trimmed tapered tails and moving ember tips. Foil fragments rotate and fall slowly inside the side corridors; they scale down smoothly at their loop boundaries. Distant pearls shift subtly in depth. Motion is intentionally local; there is no alternating bright/dark screen, programmed strobe, camera shake or global light flash.

## Files
- `scripts/ansa/build_ericeira_midnight.py`: deterministic Blender Python source (seed 27012027), independent of third-party art or network.
- `live/ericeira-midnight.blend`: compressed editable master, 1920×1080 at 24 fps with 96-frame periodic cycle.
- `live/ericeira-midnight.mp4`: four-second playback proxy, silent H.264 yuv420p, 960×540 / 24 fps.
- `live/ericeira-midnight-preview.webp`: 960×540 review still.

## Reproduce

From repository root, using Blender 4.3+ and optional FFmpeg:

```sh
blender -b --python scripts/ansa/build_ericeira_midnight.py -- --output-dir live --preview --loop
```

Generate a full-HD master separately, if supported by measured venue playback and storage:

```sh
blender -b --python scripts/ansa/build_ericeira_midnight.py -- --output-dir live --full-loop
```

The higher-resolution master is saved separately as `live/ericeira-midnight-full.mp4` and **was not rendered or tested in this checkpoint**. The editable source and the proxy are already available.

## Integration and safety

Use this silent background in the countdown / midnight celebration reveal scene only. Render the real number, date or result in the web interface, driven by authoritative server time; video playback is cosmetic and must never be relied upon for the timing. Use the existing original artwork or static WebP/CSS fallback if autoplay, decode, or output hardware fails. Keep operator-provided motion preferences, reduced-motion handling, full-emission cut and static fallback independent of the countdown. Original event assets are untouched. No paid resources.

## Local validation

Headless Blender generated the editable source, 96-frame playback proxy and review image. The final still was visually inspected after smoothing the bottom wave contours and refining the dark background. Video and source verification are documented below. Browser/venue certification, actual LED color/contrast, final on-site performance, autoplay support and hardware fallback remain outstanding.

- Reopened the final source in Blender 4.3.2 and confirmed 179 scene objects, camera, 1920×1080 at 24 fps and 96 frames. For the representative port firework, ember position and trimmed tail parameters differ at frame 49 and match frame 1 at the unrendered looping endpoint, frame 97 (within 1e-5).
- FFprobe confirmed H.264, yuv420p (960×540 / 24 fps), exactly 96 frames and 4.0 seconds; final MP4 is 299,488 bytes and has stream-friendly front metadata. FFmpeg decoded the complete video without error.
- At a 240×135 grayscale analysis resolution, the largest adjacent-frame mean absolute difference was 0.8174/255, with full-frame mean luminance ranging 54.6636–55.9871. The central 40% width (excluding top/bottom margins) did not vary across time. Frame 1 and frame 49 were different. These measurements document local motion and stable title space, not a medical photosensitivity or venue safety certification.
