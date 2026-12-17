# Changelog

All notable changes to this project are listed here, newest first.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- A test that `run` stops cleanly when the local model server is down.

### Fixed
- A CSV cell in quotes that held a comma, such as "Allergy, penicillin", was split in two, so every later column in that row moved one place and showed the wrong value.
- `make prepass` did nothing at all, without a word, when the project sat in a folder whose path had a space in it or was reached through a folder link.
- `make prepass` with a corpus folder that does not exist ended in a stack trace. It now says there is no corpus folder there.
- `make run` ignored a mistyped option such as `--modle`, so it ran the default model, and crashed on an option given with no value. Both are now refused before anything runs.

## [0.1.0] - 2026-09-03

First version. It finds contradictions across documents that could harm a patient, for the DCB0160 hospital IT safety standard.

- The risk matrix is checked against the DCB0160 Implementation Guidance v4.2.
- Live runs on gemma3 4B and 12B are archived and can be picked in the UI.
- A severity floor: an explicit Unknown severity left live on a clinical panel is never scored below Major.
