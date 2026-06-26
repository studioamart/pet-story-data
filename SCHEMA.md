# Pet Story data schema

Public reference data for the native **Pet Story** app — pet-care task templates by species
and life stage, served via GitHub Pages. The app fetches `manifest.json`, then the per-species
file for each pet.

> Reference only — not veterinary advice. Always defer to your vet.

## manifest.json
```json
{ "schema": 1, "version": 1, "petTypes": [
  { "type": "dog", "dataModel": "taskTemplate", "url": ".../data/dog.json", "lifeStages": ["puppy","adult","senior"] },
  { "type": "cat", "dataModel": "taskTemplate", "url": ".../data/cat.json", "lifeStages": ["kitten","adult","senior"] }
] }
```

## taskTemplate (dog, cat)
```json
{ "schema": 1, "version": 1, "tasks": [ {
  "id": "vax-rabies", "task": "Rabies Vaccine", "system": "vaccines",
  "monthInterval": 36, "season": null, "estimatedCost": [20, 50], "diy": false,
  "appliesTo": ["adult","senior"], "description": "..."
} ] }
```
`system`: vaccines / parasite / vet / dental / grooming. `appliesTo`: life stages this task
applies to. App filters tasks by the pet's species file + current life stage.

This care-schedule layer is what Pet Story adds on top of Paws Story's camera + owner-handoff.
Provenance: merged from pupstory-data + kittystory-data (Team AM Story consolidation, 2026-06-23).

## Hosting
Enable GitHub Pages (branch `main`, root) so the manifest URLs resolve.
