# Background video

4K loop of the animated lime lines used as the background of the home page.

- `background-4k.mp4` — H.264, 3840x2160, 30 fps, 6 s, loopable
- `background-4k.webm` — VP9, 3840x2160, 30 fps, 6 s, loopable
- `poster.jpg` — first frame, for the `poster` attribute

Usage example:

```html
<video autoplay muted loop playsinline poster="video-background/poster.jpg">
  <source src="video-background/background-4k.webm" type="video/webm">
  <source src="video-background/background-4k.mp4" type="video/mp4">
</video>
```

```css
video {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  z-index: 0;
  pointer-events: none;
}
```
