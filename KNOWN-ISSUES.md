# Known Issues & Hardware Verification Gaps

1. **Physical Mobile Hardware & Browser Matrix Remaining**
   - Real-device passes (physical iPhone Safari `.heic` decode, budget <= INR 15,000 Android Chrome 3 GB RAM concurrency and shader degradation, and desktop Firefox / Safari / Edge smoke passes) have not yet been executed on real phones in CI.
   - Core math, binary encoders, PDF coordinate frames, HEIC magic bytes, size-target bounds, and contrast ratios are covered by 69 automated unit tests (`npm test`).

2. **Next.js Static App Router `script-src` Constraint**
   - Because `next.config.ts` uses `cacheComponents: true` (Partial Prerendering / static HTML shell for offline Service Worker caching), Next.js emits inline `self.__next_f.push(...)` hydration scripts that require `'unsafe-inline'` in `script-src`.
   - Load-bearing data-exfiltration protection is enforced via `form-action 'none'`, `frame-ancestors 'none'`, `object-src 'none'`, and strict `connect-src` scoped only to `'self'` plus the explicitly consented `huggingface.co` / `cdn.jsdelivr.net` model CDNs.

3. **Portal KB Rules Change Across Exam Cycles**
   - Official portal specifications in `src/lib/student/portal-presets.ts` carry explicit `sourceUrl` and `verifiedOn` dates (`2026-12-14`) and display `"Verified Dec 2026 — always check the current notification"`. For instance, SSC (`ssc.gov.in`) transitioned candidate photographs to live camera capture during form submission while retaining scanned JPG signatures (`10–20 KB`). Always verify against active exam bulletins.

4. **Perspective Skew Correction in Clean Note Scans**
   - `processNoteScanImage` performs automatic outer desk/wall border trimming (`autoTrim`), rotation, and shadow/contrast cleanup. Full 4-point trapezoidal perspective warping is currently out of scope until user-dragged corner handles are added.
