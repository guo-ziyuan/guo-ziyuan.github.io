# Ziyuan Guo — Project portfolio

Static, accessible portfolio for GitHub Pages. Open `index.html` through an HTTP server; interactive charts load aggregate data from `assets/data.json`.

## Local preview

```sh
python -m http.server 8765 --bind 127.0.0.1
```

The homepage links to the Gesture-Controlled Table Tennis Robot (`ipong.html`) and the interactive 2024 US Open analysis (`us-open.html`). The design case study covers customer research, persona, before/after system models, concept generation and selection, prototypes, feedback, beta CAD and future work. `hoq.html` contains the complete 26 × 33 relationship matrix, correlation roof, proposed targets, protocols, benchmarks and evidence traceability.

## Content conventions

- Source: the user's curated `Final portfolio` materials. Only aggregate survey results and de-identified evidence references are included.
- Survey means display one decimal; source precision is retained for calculations. Qualitative weights are identified as provisional judgments.
- Engineering targets and the beta CAD are proposals for future testing.
- Decision matrices are retrospective designer screening. They do not imply that the built gesture system ranked first.
- The video is a compressed copy of the provided demonstration; WebVTT supplies visual descriptions, not a speech transcript.

No build step, dependencies, analytics or external font requests.
