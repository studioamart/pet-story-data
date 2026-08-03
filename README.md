# pet-story-data

Public dataset for **Pet Story** by Studio AM: dog-and-cat care task templates
with intervals and typical cost ranges, served through GitHub Pages so shipped
apps can fetch vetted updates without an App Store release.

- `data/pup-tasks.json` — the schema-1 dataset. Categories: dental, grooming,
  parasite, vaccines, and vet. It covers dog stages puppy/adult/senior and cat
  stages kitten/adult/senior.
- `data/manifest.json` — version + sha256, rebuilt by CI (`scripts/build-manifest.mjs`)
  on every data change.

## How updates reach users

The app ships 39 tasks as bundled version 2. At runtime it reads
`data/manifest.json` and only considers a remote version above both the bundled
and cached versions. Before activation, the app validates unique IDs, species,
life stages, categories, intervals, costs, required coverage, and exact manifest
count. Invalid or incomplete data never replaces the offline bundle.

To publish an update:

1. Edit `data/pup-tasks.json` and increment its integer `version`.
2. Run `node scripts/build-manifest.mjs`.
3. Review both files, then commit them together.

The builder applies the same structural contract, rejects a changed dataset
without a version bump, and writes the checksum and canonical
`studioamart.github.io/pet-story-data` URL. The checksum is publication metadata;
current app builds rely on HTTPS plus strict structural validation.

## Honesty contract

Intervals are **general dog-and-cat care estimates, not veterinary advice**. The
app presents them as such. Your veterinarian and your pet's individual needs
take precedence; corrections are welcome via issues.

## Consumers

- The Pet Story iOS app (version 2 ships bundled; over-the-air updates read
  `data/manifest.json`).

Sibling repo: [home-story-data](https://github.com/studioamart/home-story-data).

## Disclaimer

This dataset is provided for **general informational purposes only**. The
intervals, schedules, and cost figures are **typical-case estimates** — many are
derived from generic, rule-based heuristics rather than manufacturer or expert
data, and some descriptions are produced with the help of automated (AI) tools.

It is **not** professional, medical, veterinary, or manufacturer advice. Always
verify against your veterinarian (this is not veterinary advice) before acting. The data is provided "as is", without
warranty of any kind, and you use it at your own risk. Studio AM is not affiliated
with any manufacturer or brand referenced.

Full terms: https://studioam.art/terms
