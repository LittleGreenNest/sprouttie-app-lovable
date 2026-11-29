# Print preview side controls — 29 November 2026

Owner reported that tapping Back did nothing. The screenshot showed Front only selected. Back was disabled for that print mode but had no visual or explanatory distinction.

Front/Back preview now works independently of the PDF print-sides setting once a preview is generated. Viewing Back does not silently add PDF pages or change print quota. A visible status note explains that the PDF remains front-only and points to Front + matching backs. Before preview preparation both controls are visibly disabled with instructions to generate a preview. Controls expose their selected state with aria-pressed. Duplex radio behaviour and PDF generation remain unchanged.

Owner Safari retest: select Front only, generate preview, tap Back and verify reverse content plus the front-only PDF note. Tap Front and verify Chinese fronts. Select Front + matching backs, download and verify matching PDF backs. Existing pinyin/PDF tests were previously owner-approved; this is a focused navigation retest.

Only a screenshot arrived with the request; the video attachment was not available for review.
