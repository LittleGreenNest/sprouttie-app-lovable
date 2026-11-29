# Optional familiar people — 29 November 2026

Onboarding step two now offers a skippable familiar-people editor. Parents add a relationship, the child's home name and an optional target-language term. No full names or complete family count are required. No relatives are preselected. Up to twelve people can be added or removed. The same editor is available under Your Profile → Family & familiar people, with Save, Cancel and visible failure feedback.

Preferences are stored in the signed-in account's existing Auth user metadata as family_people, alongside the existing child-name preference. This requires no database migration or access-policy change. Home names and target-language words remain separate. Saving checks the returned user record; failure leaves the draft in place. Empty lists clear preferences. No other metadata or saved cards are overwritten.

The weekly generator reads preferences from the authenticated user returned by getUser, not a request-supplied owner. It supplies names as parent preferences and instructs generation to use the home names in activities, honour target-language terms, avoid assuming unlisted relatives, keep natural pairs adjacent/in the same set, and limit family words so the plan stays varied. These are generation instructions; semantic appropriateness still requires owner review. A profile with supplied family names uses personalised generation rather than the generic starter. Skipping retains the existing blank-interest behaviour.

Automated validation covers sanitisation, optional/empty data, separate translations, bounded input, rendered fields, confirmed writes, failures, clearing, unchanged other metadata and generator prompt provenance. Owner Safari checks remain required for live persistence, Cancel and generated wording. Existing plans are not automatically regenerated.

Owner retest:
1. Fresh setup: skip familiar people and confirm setup still completes.
2. Under Your Profile, add Mother → Mama → 妈妈 and Father → Papa → 爸爸. Save and refresh; verify all values remain.
3. Edit Papa, then Cancel; verify the saved name remains. Remove a person, save and refresh; verify removal.
4. Generate a new plan. Where family words are suggested, verify the supplied names and target language, no replacement of Papa with Dada, natural pairs together and varied other words. Existing cards remain unchanged.

Owner reports previous proposed everyday words pass. Pinyin preview/PDF, Swap and card autofill previously passed owner checks. The newest scheduled backup is still unverified: the run listing checked today showed the successful 28 November manual run as latest, without a newer scheduled run. The previously arranged afternoon follow-up remains relevant. No new restore drill was performed.
