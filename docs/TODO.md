# Muster — current worklist and future editions

Updated 2026-11-29. This is the active project worklist.

## Scope now

Military uniforms only. No additional video generation and no additional public-sector uniforms. Existing public-service entries and videos remain available. Future ideas below are recorded for planning, not authorization to implement or generate media.

## Completed milestones

- [x] Replace the 22 military portraits from the initial restoration list. The two public-service replacements remain deferred below.
- [x] Provide portraits for all 45 current military catalog entries.
- [x] Build the Army milestone timeline: 18 historical examples across service and field clothing.
- [x] Expand historical coverage: Navy 13, Marines 10, Air Force 11, Coast Guard 10. Total: 62 historical portraits. These fulfill the initial milestone expansion, not every war, role, or regulation variation.
- [x] Keep historical traversal on the selected uniform line and return to the exact present-day variant; automated timeline checks pass.
- [x] Replace crowded sliders with category-based current-uniform selection and a separate history view.
- [x] Introduce the large uniform-card interface: portrait and compact controls on the front, details and sources on the reverse, optional catalog search. Front/back switching verified in Chrome.
- [x] Inventory existing videos: 25 distinct clips, with 25 derived loops (50 MP4 files); 23 military and 2 public service. All 25 linked video URLs returned successfully. No new videos generated.

## Remaining work — carried forward

### Card interface and playback

- [ ] Review the new card with the maintainer, especially image scale, visual hierarchy, and ease of changing uniforms.
- [ ] Complete desktop/mobile interaction and accessibility checks: category selection, previous/next, direct historical links, return to today, search opening/closing and focus, reverse-side actions, keyboard navigation, and small screens.
- [ ] Check the Foundry monitor demo after the card redesign.
- [ ] Verify actual browser playback for all 25 existing clips; successful HTTP delivery alone does not establish playback quality.

### Uniform accuracy and coverage

- [ ] Review generated portraits against sources, including maternity silhouette, Air Force mess versus Coast Guard dinner dress, insignia placement, rank, buttons, and historical equipment. Generated images remain illustrative, not regulation references.
- [ ] Resolve noted historical image concerns: Navy 1918 aviation cuff braid, Navy 1918 yeoman sleeve placement, Navy 1898 chief rating, Coast Guard historical rating/button details, and modern background markings in the 1944 white-uniform scene.
- [ ] Audit the old proposed Army sequence against the delivered examples; decide whether a distinct 2008-era ASU stop is needed beyond the current ASU entry.
- [ ] Reconcile the documented coverage with the current catalog; list specific missing current variants and war/era examples before further generation. Do not describe the catalog as exhaustive.
- [ ] Replace broad branch references with uniform-specific sources where available and strengthen historical captions with source-specific context.
- [ ] Obtain The project's review of the timeline experience and historical portraits; implementation is not the same as approval of every example.

### Designer — initial implementation, not finished

- [x] Add a first 3D designer with original/concept comparison, garment controls, local saves, and JSON export.
- [ ] Complete browser QA of every applicable control and save/load/reset/export behavior; verify source catalog data remains unchanged and storage failures are understandable.
- [ ] Gather The project's Crackerjack critique and use it to refine the controls and first redesign.
- [ ] Review garment-specific limitations and preview fidelity, particularly closures, collars, pockets, buttons, and trouser cuts. Do not claim unrestricted tailoring.
- [ ] Decide later whether redesigned photoreal portraits should supplement the 3D concepts.

### Documentation

- [ ] Refresh the README's outdated counts, multi-panel instructions, designer status, and generation examples to reflect the card interface and current scope.

## Deferred — do not start now

- [ ] Public-service portrait replacements: `noaa-sdb` and `usps-carrier` from the original restoration list.
- [ ] Further public-service coverage and catalog expansion.
- [ ] Fine-grained historical regulation changes or on-demand historical image generation beyond milestone examples.
- [ ] Additional video generation of any kind, including the future edition below. Requires a later explicit decision to resume.

## Future edition: the wearer explains the uniform

The project's idea, recorded 2026-11-28: as video generation improves and Muster eventually resumes producing videos, the depicted soldier, Marine, sailor, airman, Guardian, or Coast Guardsman could explain their own uniform in detail. The presenter could point to and demonstrate the features as they speak, rather than simply moving in place. This is an AI-forward product direction: plan for improving capabilities without pretending the complete experience is ready now.

Possible experience:

- An optional “Explain this uniform” action on the card starts a guided presentation.
- The wearer introduces the uniform, its era and purpose, then explains the cover, collar, coat or blouse, insignia, pockets, trousers or skirt, and footwear.
- Gestures, turns, and close-ups show the feature being discussed. Chapters could offer a short overview or a detailed tour, with captions and a transcript.
- Historical presenters explain the depicted period and distinguish their specific role or rank from other variants. Clearly identify the presentation as a generated reconstruction.

When this edition is explicitly resumed:

- [ ] Draft and review a source-linked script for one uniform before generating narration or video. Separate documented facts from interpretation.
- [ ] Evaluate whether the available models can preserve garment construction and insignia through speech, gestures, turns, and close-ups, with reliable lip synchronization.
- [ ] Estimate cost and choose a single pilot; review the pilot before scaling across the catalog.
- [ ] Plan chapters, captions, transcripts, playback controls, and accessible alternatives.
- [ ] Validate spoken claims and visible features together; reject clips that contradict the reviewed specification.
- [ ] Preserve the quick portrait experience: detailed presentations are optional, not required to browse.

No scripts, narration, audio, or videos are commissioned by this entry. It is a future concept only.
