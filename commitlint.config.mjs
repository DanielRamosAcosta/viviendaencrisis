/** Conventional Commits, header up to 96 chars (see CLAUDE.md). */
export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "header-max-length": [2, "always", 96],
    // Long URLs and generated summaries in bodies are fine
    "body-max-line-length": [0],
    "footer-max-line-length": [0],
  },
};
