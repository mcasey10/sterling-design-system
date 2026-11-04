# Changelog

All notable changes to Foundry are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [0.1.0] - Unreleased

### Added

- The package: `bin/foundry.mjs` (finds, validates and loads `foundry.config.json`, then runs a command), the config
  format (`config/schema.json`, `config/types.ts`, `config/load.mjs`), and the commands `check:config` and
  `typecheck`. Dependencies pinned to exact versions.
