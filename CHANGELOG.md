# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-19

### Added

- First version of the SmartThings Find integration: Samsung SmartTag and Galaxy trackers become Gladys devices (battery and last location), read from the SmartThings Find service with a session cookie.
- Scene triggers `tracker_moved` and `tracker_battery_low`, scene actions `refresh_trackers` and `locate_tracker`, and the `trackers_overview` dashboard widget.
- Documentation and manifest texts in English, French, German and Spanish.

### Removed

- The demo devices, weather provider and demo scene entries of the template.

[Unreleased]: https://github.com/gboulvin/gladys-smartthings-find/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-smartthings-find/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-smartthings-find/releases/tag/v1.1.0
