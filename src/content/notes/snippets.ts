/** Code shown in the notes, shortened from the public repositories. */
export const HYDRATE = `TaskManager.defineTask(BACKGROUND_LOCATION_TASK, async ({ data }) => {
  // …pick the newest position from the batch…

  // If the JS process was restarted, the in-memory trip is gone:
  // restore it from storage before evaluating the geofence.
  await AlarmEngine.hydrate();
  AlarmEngine.checkLocation(latitude, longitude, speed);
});`

export const COOLDOWN = `private recordFailure(p, openNow) {
  const h = this.stateOf(p);
  h.failures += 1;
  if (openNow || h.failures >= this.options.failureThreshold) {
    const cooldown = Math.min(
      this.options.baseCooldownMs * 2 ** h.opens, // 60 s, then 2 min, 4 min…
      this.options.maxCooldownMs,                 // …up to 10 min
    );
    h.opens += 1;
    h.failures = 0;
    h.openUntil = Date.now() + cooldown;
  }
}`

export const LAYERS = `<li>
  <a href="/work/jobflow">
    <span class="tile-fill"></span>  <!-- z-index -1: the colour -->
                                     <!-- z-index  0: the 3D canvas -->
    <span class="tile-label">…</span> <!-- z-index 10: the text -->
  </a>
</li>`
