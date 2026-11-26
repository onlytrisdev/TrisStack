# Screen Equivalence

Use for UI changes that must preserve rendered pixels. Follow [tris-mode](../SKILL.md).

1. **Freeze before editing.** Enumerate the component x state matrix (including error, empty, and interaction states where applicable). Capture each baseline from the original revision. Pin the renderer and browser build, viewport, DPI/device scale, fonts, deterministic seed data, and either an exact animation frame or reduced motion. Wait for fonts, assets, and the target state; repeat captures to check stability.
2. **Lock the evidence.** Record the baseline revision and hashes of the baseline images and capture/diff harness. Keep both immutable: no harness edits, golden tampering, masks, or component restructuring just to dodge a diff. If a baseline looks wrong, stop and ask; do not replace it.
3. **Measure the candidate.** Use the same Playwright or CDP driver and settings. Compare actual image pixels with a pixel diff tool at zero tolerance, never by eye. For each matrix row report baseline, candidate, and diff image paths, dimensions, and changed-pixel count. A size mismatch is a failure; report both dimensions rather than rescaling.
4. **Fix the cause.** Even one changed pixel is FAIL for exact parity. Inspect the delta region, trace the CSS, layout, or state cause, fix it, and rerun the locked matrix until the count is zero everywhere. Intentional visual changes need separate explicit baseline approval; never silently update goldens.

**Verdict:** PASS only when the full matrix is stable, the locks match, and every image has zero changed pixels. Any mismatch in a stable run is FAIL. An unstable or unreproducible rendering environment or an uncaptured row is UNVERIFIED, not a pass.
