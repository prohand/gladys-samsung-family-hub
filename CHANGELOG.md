# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-22

- Maintenance release, no functional change.

## [1.1.0] - 2026-12-01

### Added

- First version of the Samsung Family Hub integration, created from the Gladys JavaScript template.
- One Gladys camera per interior camera of the fridge, read locally (HTTP, port 17654, no Samsung cloud) and refreshed at a configurable interval; photos over 150 KB are downscaled to fit Gladys.
- Configuration: the fridge IP address and the refresh interval, with a "Test the connection" button.
- Scene triggers "New fridge photo", "Fridge unreachable" and "Fridge reachable again".
- Scene action "Refresh the fridge photos".
- Dashboard widget "Inside the fridge": last photo, connection, last new photo and a refresh button.
- Documentation in English, French, German and Spanish, and a cover image.

### Changed

- Checked that `@gladysassistant/integration-sdk` is at its latest version (0.16.1).
- Added the `jpeg-js` dependency (pure JavaScript) to downscale the photos too large for Gladys.

### Removed

- The example code of the template (demo devices, Open-Meteo weather station) and its manifest entries, tests and documentation.

[Unreleased]: https://github.com/prohand/gladys-samsung-family-hub/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/prohand/gladys-samsung-family-hub/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/prohand/gladys-samsung-family-hub/releases/tag/v1.1.0
