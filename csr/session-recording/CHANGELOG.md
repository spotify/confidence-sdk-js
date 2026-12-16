# Changelog

## [0.18.29](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.28...session-recording-v0.18.29) (2026-12-16)


### 📚 Documentation

* **session-recording:** add setup instructions for coding agents ([#519](https://github.com/spotify/confidence-sdk-js/issues/519)) ([108df1a](https://github.com/spotify/confidence-sdk-js/commit/108df1a30574eba63786b667ffc5bd546ea8e1f4))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.21
    * @spotify-confidence/csr-recorder bumped to 0.17.33

## [0.18.28](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.27...session-recording-v0.18.28) (2026-12-10)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.20
    * @spotify-confidence/csr-recorder bumped to 0.17.32

## [0.18.27](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.26...session-recording-v0.18.27) (2026-12-08)


### ✨ New Features

* **csr-recorder:** strip query strings from link and form URLs ([#509](https://github.com/spotify/confidence-sdk-js/issues/509)) ([d770a53](https://github.com/spotify/confidence-sdk-js/commit/d770a534cca77f5feab4e098d9bb160e2df39ca6))
* **session-recording:** minimise the privacy review panel while recording ([#513](https://github.com/spotify/confidence-sdk-js/issues/513)) ([6e9b19b](https://github.com/spotify/confidence-sdk-js/commit/6e9b19bd2648bb2099a9cbebb1c5155b30aff0ee))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-recorder bumped to 0.17.31

## [0.18.26](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.25...session-recording-v0.18.26) (2026-12-03)


### 🐛 Bug Fixes

* **session-recording:** skip SVG geometry in reviews and fix finding jumps ([#503](https://github.com/spotify/confidence-sdk-js/issues/503)) ([86cd0e8](https://github.com/spotify/confidence-sdk-js/commit/86cd0e8cd925deb6701ff97e31784de3afa293ab))


### ✨ New Features

* **csr-common:** share privacy detection between the review tool and recording analysis ([#511](https://github.com/spotify/confidence-sdk-js/issues/511)) ([fa62bef](https://github.com/spotify/confidence-sdk-js/commit/fa62bef695a6f9309e9b5c509fa8b609a1efc3ef))
* **session-recording:** preview masking on the live page in privacy reviews ([#505](https://github.com/spotify/confidence-sdk-js/issues/505)) ([f217f1d](https://github.com/spotify/confidence-sdk-js/commit/f217f1d28879daa5ba16145c989182f964d1a08f))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.19
    * @spotify-confidence/csr-recorder bumped to 0.17.30

## [0.18.25](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.24...session-recording-v0.18.25) (2026-12-02)


### ✨ New Features

* **session-recording:** add opt-in dropdown masking, mask button values with text ([#504](https://github.com/spotify/confidence-sdk-js/issues/504)) ([d7de5d4](https://github.com/spotify/confidence-sdk-js/commit/d7de5d4b1b322952ae921ea55ba5a08a94bd077a))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-recorder bumped to 0.17.29

## [0.18.24](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.23...session-recording-v0.18.24) (2026-12-01)


### 🐛 Bug Fixes

* **session-recording:** don't start recording a hidden page ([#498](https://github.com/spotify/confidence-sdk-js/issues/498)) ([e48db93](https://github.com/spotify/confidence-sdk-js/commit/e48db9383b153b27978a1c400f51ce739d93b46a))

## [0.18.23](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.22...session-recording-v0.18.23) (2026-11-30)


### 🐛 Bug Fixes

* **session-recording:** skip recording zero-size and prerendered viewports ([#495](https://github.com/spotify/confidence-sdk-js/issues/495)) ([eaa99a1](https://github.com/spotify/confidence-sdk-js/commit/eaa99a107679d38973e2bc452c5c4de8484afea4))


### ✨ New Features

* add a live masking overlay to the privacy review panel ([#494](https://github.com/spotify/confidence-sdk-js/issues/494)) ([cf7ad75](https://github.com/spotify/confidence-sdk-js/commit/cf7ad7515be3899742657029ec725d22fb8c060a))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.18
    * @spotify-confidence/csr-recorder bumped to 0.17.28

## [0.18.22](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.21...session-recording-v0.18.22) (2026-11-25)


### ✨ New Features

* add an offline privacy review with a local leak report ([#470](https://github.com/spotify/confidence-sdk-js/issues/470)) ([b17fe5a](https://github.com/spotify/confidence-sdk-js/commit/b17fe5a73f63ea373c3c22c95031edda0884cfdf))
* include console, network and route capture in privacy reviews ([#492](https://github.com/spotify/confidence-sdk-js/issues/492)) ([028f21e](https://github.com/spotify/confidence-sdk-js/commit/028f21e58eb8c58ca7eb453432ac8beeed464737))
* **session-recording:** add setFlags() for recording flag assignments ([#493](https://github.com/spotify/confidence-sdk-js/issues/493)) ([3a6f196](https://github.com/spotify/confidence-sdk-js/commit/3a6f1968d6ac1484f3ce117c825971bbf0d42f75))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.17
    * @spotify-confidence/csr-recorder bumped to 0.17.27

## [0.18.21](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.20...session-recording-v0.18.21) (2026-11-20)


### ✨ New Features

* add masking levels, data-csr-unmask and grouped privacy options ([#488](https://github.com/spotify/confidence-sdk-js/issues/488)) ([6fa68e9](https://github.com/spotify/confidence-sdk-js/commit/6fa68e9513db3a2fa368ec2023ee80ffeaf2a79d))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-recorder bumped to 0.17.26

## [0.18.20](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.19...session-recording-v0.18.20) (2026-11-19)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.16
    * @spotify-confidence/csr-recorder bumped to 0.17.25

## [0.18.19](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.18...session-recording-v0.18.19) (2026-11-18)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.15
    * @spotify-confidence/csr-recorder bumped to 0.17.24

## [0.18.18](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.17...session-recording-v0.18.18) (2026-11-18)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.14
    * @spotify-confidence/csr-recorder bumped to 0.17.23

## [0.18.17](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.16...session-recording-v0.18.17) (2026-09-18)


### ✨ New Features

* add capture sanitization controls ([#468](https://github.com/spotify/confidence-sdk-js/issues/468)) ([971a9d9](https://github.com/spotify/confidence-sdk-js/commit/971a9d9d6ef6db8e82126e9caf91f7403512d3e2))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-recorder bumped to 0.17.22

## [0.18.16](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.15...session-recording-v0.18.16) (2026-09-17)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.13
    * @spotify-confidence/csr-recorder bumped to 0.17.21

## [0.18.15](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.14...session-recording-v0.18.15) (2026-09-14)


### 🐛 Bug Fixes

* revive expired recording sessions on activity ([#456](https://github.com/spotify/confidence-sdk-js/issues/456)) ([621d5cc](https://github.com/spotify/confidence-sdk-js/commit/621d5ccbb7f19e9545cbf36dc75ad1072f825d8a))


### ✨ New Features

* **csr:** retire force recording semantics ([#451](https://github.com/spotify/confidence-sdk-js/issues/451)) ([b1088ba](https://github.com/spotify/confidence-sdk-js/commit/b1088ba7eaf9457f4f3554d6109be2b5f4c0bbf0))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.12
    * @spotify-confidence/csr-recorder bumped to 0.17.20

## [0.18.14](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.13...session-recording-v0.18.14) (2026-09-11)


### ✨ New Features

* **csr:** log version drift between SDK and worker ([#415](https://github.com/spotify/confidence-sdk-js/issues/415)) ([4ce14ee](https://github.com/spotify/confidence-sdk-js/commit/4ce14eee2704fef6e514b1b5a3b1976705ea22ba))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.11
    * @spotify-confidence/csr-recorder bumped to 0.17.19

## [0.18.13](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.12...session-recording-v0.18.13) (2026-09-09)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.10
    * @spotify-confidence/csr-recorder bumped to 0.17.18

## [0.18.12](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.11...session-recording-v0.18.12) (2026-09-07)


### 🐛 Bug Fixes

* stop passive recording frames extending sessions ([#449](https://github.com/spotify/confidence-sdk-js/issues/449)) ([df763a1](https://github.com/spotify/confidence-sdk-js/commit/df763a10d6f16ce5b871530ca3fe8b5c153c16d7))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.9
    * @spotify-confidence/csr-recorder bumped to 0.17.17

## [0.18.11](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.10...session-recording-v0.18.11) (2026-08-28)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.8
    * @spotify-confidence/csr-recorder bumped to 0.17.16

## [0.18.10](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.9...session-recording-v0.18.10) (2026-08-20)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-recorder bumped to 0.17.15

## [0.18.9](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.8...session-recording-v0.18.9) (2026-08-20)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-recorder bumped to 0.17.14

## [0.18.8](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.7...session-recording-v0.18.8) (2026-08-18)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.7
    * @spotify-confidence/csr-recorder bumped to 0.17.13

## [0.18.7](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.6...session-recording-v0.18.7) (2026-08-18)


### ✨ New Features

* **csr:** ship standalone worker file and expose workerUrl option ([#412](https://github.com/spotify/confidence-sdk-js/issues/412)) ([7b38441](https://github.com/spotify/confidence-sdk-js/commit/7b38441e439d28496ee72b2d5a2fdfe6f6ab9b40))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.6
    * @spotify-confidence/csr-recorder bumped to 0.17.12

## [0.18.6](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.5...session-recording-v0.18.6) (2026-08-12)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.5
    * @spotify-confidence/csr-recorder bumped to 0.17.11

## [0.18.5](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.4...session-recording-v0.18.5) (2026-08-05)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.4
    * @spotify-confidence/csr-recorder bumped to 0.17.10

## [0.18.4](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.3...session-recording-v0.18.4) (2026-07-16)


### 🐛 Bug Fixes

* **csr:** attempt to detect worker load failures caused by CSP ([#409](https://github.com/spotify/confidence-sdk-js/issues/409)) ([d0e38dc](https://github.com/spotify/confidence-sdk-js/commit/d0e38dc746bc571ee020d09f8922acb14ae7d7ae))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.3
    * @spotify-confidence/csr-recorder bumped to 0.17.9

## [0.18.3](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.2...session-recording-v0.18.3) (2026-07-06)


### ✨ New Features

* **sdk:** add assignmentOrigin to window API ([#396](https://github.com/spotify/confidence-sdk-js/issues/396)) ([9dd17d5](https://github.com/spotify/confidence-sdk-js/commit/9dd17d5f3af787e39406785f85f0d2e79703e656))


### 📚 Documentation

* **csr:** add debug logging section to README ([#395](https://github.com/spotify/confidence-sdk-js/issues/395)) ([6e6d1c3](https://github.com/spotify/confidence-sdk-js/commit/6e6d1c3c28460ef222f07fe053f2dc8d35fdc365))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.2
    * @spotify-confidence/csr-recorder bumped to 0.17.8

## [0.18.2](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.1...session-recording-v0.18.2) (2026-07-01)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.1
    * @spotify-confidence/csr-recorder bumped to 0.17.7

## [0.18.1](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.18.0...session-recording-v0.18.1) (2026-07-01)


### ✨ New Features

* **csr:** expose userTriggeredOnInput option ([#389](https://github.com/spotify/confidence-sdk-js/issues/389)) ([9780b29](https://github.com/spotify/confidence-sdk-js/commit/9780b29f87a8847fed6190ce0322c8f48cc27d98))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-recorder bumped to 0.17.6

## [0.18.0](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.17.4...session-recording-v0.18.0) (2026-06-30)


### ⚠ BREAKING CHANGES

* **csr:** remove targetingKey from session recording API ([#381](https://github.com/spotify/confidence-sdk-js/issues/381))

### 🐛 Bug Fixes

* **csr:** use workspace:* for inter-package deps ([#383](https://github.com/spotify/confidence-sdk-js/issues/383)) ([cb46378](https://github.com/spotify/confidence-sdk-js/commit/cb46378716d7c2402e400167dec2e31c1c6ffe4b))


### ✨ New Features

* **csr:** remove targetingKey from session recording API ([#381](https://github.com/spotify/confidence-sdk-js/issues/381)) ([4d2a930](https://github.com/spotify/confidence-sdk-js/commit/4d2a9301d700ad8d68cfcf28b9d620f24c55aee5))


### 📚 Documentation

* add session recording packages to README ([#380](https://github.com/spotify/confidence-sdk-js/issues/380)) ([10c3541](https://github.com/spotify/confidence-sdk-js/commit/10c354177627e3f6889be09943f9cb49e65ea8e7))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.18.0
    * @spotify-confidence/csr-recorder bumped to 0.17.5

## [0.17.4](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.17.3...session-recording-v0.17.4) (2026-06-24)


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-recorder bumped to 0.17.4

## [0.17.3](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.17.2...session-recording-v0.17.3) (2026-06-16)


### ✨ New Features

* add route parameterization for route change and meta events ([#370](https://github.com/spotify/confidence-sdk-js/issues/370)) ([6efbee0](https://github.com/spotify/confidence-sdk-js/commit/6efbee08776c88b05dfa0949844f6c330bb0bcaa))
* emit flag evaluations into session recordings ([#369](https://github.com/spotify/confidence-sdk-js/issues/369)) ([3728c6d](https://github.com/spotify/confidence-sdk-js/commit/3728c6d682f97c3b2f18c8979dc91c50328b2345))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.17.3
    * @spotify-confidence/csr-recorder bumped to 0.17.3

## [0.17.2](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.17.1...session-recording-v0.17.2) (2026-06-15)


### 🐛 Bug Fixes

* improve csr package READMEs ([#367](https://github.com/spotify/confidence-sdk-js/issues/367)) ([3c5a254](https://github.com/spotify/confidence-sdk-js/commit/3c5a254b6b7bd23142ffe7ce6d99f327e67ff478))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.17.2
    * @spotify-confidence/csr-recorder bumped to 0.17.2

## [0.17.1](https://github.com/spotify/confidence-sdk-js/compare/session-recording-v0.17.0...session-recording-v0.17.1) (2026-06-15)


### 🐛 Bug Fixes

* add csr packages to release-please ([#363](https://github.com/spotify/confidence-sdk-js/issues/363)) ([f868e03](https://github.com/spotify/confidence-sdk-js/commit/f868e036ee27fcdd26ee26c8a47d2466a47e2a60))


### ✨ New Features

* add session recording packages ([#360](https://github.com/spotify/confidence-sdk-js/issues/360)) ([4584f50](https://github.com/spotify/confidence-sdk-js/commit/4584f502f17d01a15390789519c99308797a513d))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/csr-common bumped to 0.17.1
    * @spotify-confidence/csr-recorder bumped to 0.17.1
