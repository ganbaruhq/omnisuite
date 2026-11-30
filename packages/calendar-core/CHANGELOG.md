# @omnisuite/calendar-core

## 0.2.0

### Minor Changes

- 3b02799: `@omnisuite/calendar-core` now owns the editing wording and guards every renderer shares:
  `PreviewDescription`, `previewDescriptionOf` and `describePreviewInEnglish` describe a preview;
  `cancelMessageOf`, `unchangedMessageOf` and `untargetedMessageOf` say how a gesture went;
  `editFingerprintOf` tells a changed event from a re-render; `evaluationKeyOf` tells a new result
  from the same one; `editCapabilityOf` and `resizableEdgesOf` say what a gesture may change. The steps of a gesture
  are shared too: `gestureStartOf` says whether a gesture may begin and gives its `gestureStarted`
  event, `canStepGesture` whether a keyboard step may move it, `gestureRowOf` which resource row a
  keyboard move goes to, `evaluateGesture` what releasing it now would do, and
  `unreportedRuleErrorOf` with the gesture store's new `ruleReported` event (and
  `EditGesture.reportedRules`) report each rule that threw once per gesture.
- d34dd71: `@omnisuite/calendar-core` adds `pointerSlotOf`, which turns a pointer's position over a measured
  lane into slots from the lane's inline start, so a drag follows the pointer under `dir="rtl"`
  instead of being mirrored; it is undefined over a lane without width. `describePreviewInEnglish`
  keeps one date formatter per time zone.
- ab2d783: `@omnisuite/calendar-core` now owns the arithmetic and wording every renderer of the resource
  timeline shares: `slotBoxOf` and `placementBoxOf` give the box of a slot or an occurrence in
  percent; `laneLabelOf`, `disclosureLabelOf` and `disclosureDescriptionOf` give the accessible
  names; `expansionToggleOf` gives the `setExpanded` event a disclosure asks for; and
  `windowAttemptOf` and `isWindowRetry` tell which window signal is a retry.
- d34dd71: `timelineWindowOf` takes an optional range, and gives the window of that part of the timeline:
  a renderer that shows a long range can load it a piece at a time, each piece under the key it
  would have as a timeline of its own.
