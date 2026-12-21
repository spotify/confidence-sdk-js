# Changelog

## [0.3.28](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.27...sdk-v0.3.28) (2026-12-21)


### 🐛 Bug Fixes

* **sdk:** set visitor id cookie on the root path ([#522](https://github.com/spotify/confidence-sdk-js/issues/522)) ([eb98851](https://github.com/spotify/confidence-sdk-js/commit/eb988516344190264ae350a36e8692e8c3a2555b))

## [0.3.27](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.26...sdk-v0.3.27) (2026-12-03)


### 🐛 Bug Fixes

* **sdk:** keep telemetry uploads within the buffer limit ([#502](https://github.com/spotify/confidence-sdk-js/issues/502)) ([ed6071a](https://github.com/spotify/confidence-sdk-js/commit/ed6071aff9e110b7dfe0a972fc133392de1db0c5))

## [0.3.26](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.25...sdk-v0.3.26) (2026-11-05)


### 🐛 Bug Fixes

* **sdk:** defer pageViews updates triggered by pushState/replaceState ([#476](https://github.com/spotify/confidence-sdk-js/issues/476)) ([7188fe4](https://github.com/spotify/confidence-sdk-js/commit/7188fe4b499ef85af63815b6a0ebf20c48c829e4))

## [0.3.25](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.24...sdk-v0.3.25) (2026-10-16)


### 🐛 Bug Fixes

* **sdk:** include sdk id and version in event publish requests ([#473](https://github.com/spotify/confidence-sdk-js/issues/473)) ([9cc03e9](https://github.com/spotify/confidence-sdk-js/commit/9cc03e96c03ae43947f7129de25d0d03bd4543f1))

## [0.3.24](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.23...sdk-v0.3.24) (2026-10-05)


### ✨ New Features

* **sdk:** expose flush method to immediately send queued events ([#471](https://github.com/spotify/confidence-sdk-js/issues/471)) ([d7ec3e7](https://github.com/spotify/confidence-sdk-js/commit/d7ec3e7c21535c01ea93b4580897c8e8b4e8d7a1))

## [0.3.23](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.22...sdk-v0.3.23) (2026-09-17)


### ✨ New Features

* support custom base URLs for events ([#465](https://github.com/spotify/confidence-sdk-js/issues/465)) ([e298d49](https://github.com/spotify/confidence-sdk-js/commit/e298d497d646f332d326ad2215c53863421bdc6b))

## [0.3.22](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.21...sdk-v0.3.22) (2026-08-19)


### 🐛 Bug Fixes

* **build:** ship .d.cts so CJS TypeScript consumers can resolve types ([#424](https://github.com/spotify/confidence-sdk-js/issues/424)) ([4f5de22](https://github.com/spotify/confidence-sdk-js/commit/4f5de2299aa565b2aee06aa32ae76bdad2899f15)), closes [#422](https://github.com/spotify/confidence-sdk-js/issues/422)


### ✨ New Features

* support tracking in OpenFeature providers ([#438](https://github.com/spotify/confidence-sdk-js/issues/438)) ([93b89b4](https://github.com/spotify/confidence-sdk-js/commit/93b89b4a9a7c2cca89b2c7518523218a4f0fa800))

## [0.3.21](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.20...sdk-v0.3.21) (2026-08-04)


### 🐛 Bug Fixes

* **js:** make ConfidenceClient usable from a Cloudflare Worker ([#427](https://github.com/spotify/confidence-sdk-js/issues/427)) ([5d9a1d5](https://github.com/spotify/confidence-sdk-js/commit/5d9a1d595052b6aedf5c7b81c155a9678dfc7ce3))
* textEncoder not defined in Node.js test environments ([#416](https://github.com/spotify/confidence-sdk-js/issues/416)) ([6a0c219](https://github.com/spotify/confidence-sdk-js/commit/6a0c219c8e55311c8a47cb6e369202aa1d8b04e0))


### ✨ New Features

* stateless remote client ([#426](https://github.com/spotify/confidence-sdk-js/issues/426)) ([39ad1bf](https://github.com/spotify/confidence-sdk-js/commit/39ad1bf9f91644617c1d3df49d17645f0d61e213))

## [0.3.20](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.19...sdk-v0.3.20) (2026-07-06)


### 🐛 Bug Fixes

* **sdk:** use sendBeacon for visibilitychange flush ([#388](https://github.com/spotify/confidence-sdk-js/issues/388)) ([42747fc](https://github.com/spotify/confidence-sdk-js/commit/42747fc7d0f24c7fed8577bfc898a1a29c1b2615))


### ✨ New Features

* **sdk:** add assignmentOrigin to window API ([#396](https://github.com/spotify/confidence-sdk-js/issues/396)) ([9dd17d5](https://github.com/spotify/confidence-sdk-js/commit/9dd17d5f3af787e39406785f85f0d2e79703e656))

## [0.3.19](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.18...sdk-v0.3.19) (2026-06-16)


### ✨ New Features

* emit flag evaluations into session recordings ([#369](https://github.com/spotify/confidence-sdk-js/issues/369)) ([3728c6d](https://github.com/spotify/confidence-sdk-js/commit/3728c6d682f97c3b2f18c8979dc91c50328b2345))

## [0.3.18](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.17...sdk-v0.3.18) (2026-06-12)


### ✨ New Features

* **sdk:** add domain option to visitorIdentity cookie ([#356](https://github.com/spotify/confidence-sdk-js/issues/356)) ([521e72f](https://github.com/spotify/confidence-sdk-js/commit/521e72fcd9ac4e1e89623b429abd7c5ee1cdf887))

## [0.3.17](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.16...sdk-v0.3.17) (2026-06-11)


### 🐛 Bug Fixes

* **sdk:** remove telemetry header and batch uploads ([#354](https://github.com/spotify/confidence-sdk-js/issues/354)) ([8170166](https://github.com/spotify/confidence-sdk-js/commit/8170166cfd7725e8db4d8535669f92de990a6151))

## [0.3.16](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.15...sdk-v0.3.16) (2026-06-05)


### 🐛 Bug Fixes

* **sdk:** preserve typed error code on resolve failure ([#316](https://github.com/spotify/confidence-sdk-js/issues/316)) ([65178af](https://github.com/spotify/confidence-sdk-js/commit/65178af03f633f2179051c048bfd7f7035d05d37))

## [0.3.15](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.14...sdk-v0.3.15) (2026-05-28)


### 🐛 Bug Fixes

* **sdk:** return default value when resolved property is null ([#315](https://github.com/spotify/confidence-sdk-js/issues/315)) ([0d3c117](https://github.com/spotify/confidence-sdk-js/commit/0d3c1171137bb31d678ef02aa55b763f651e7f4b))


### ✨ New Features

* migrate e2e tests to new Confidence workspace ([#313](https://github.com/spotify/confidence-sdk-js/issues/313)) ([2e449f7](https://github.com/spotify/confidence-sdk-js/commit/2e449f74ccdd739eaf24b07e98a40437667e629e))

## [0.3.14](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.13...sdk-v0.3.14) (2026-05-13)


### 🐛 Bug Fixes

* prevent event loss on tab close ([#309](https://github.com/spotify/confidence-sdk-js/issues/309)) ([5491b45](https://github.com/spotify/confidence-sdk-js/commit/5491b454af1f98e7791900a09bc309f8774a365c))

## [0.3.13](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.12...sdk-v0.3.13) (2026-04-17)


### 🐛 Bug Fixes

* prevent AbortError from leaving flag state stuck in NOT_READY ([#304](https://github.com/spotify/confidence-sdk-js/issues/304)) ([1390b2b](https://github.com/spotify/confidence-sdk-js/commit/1390b2b20275041b53e368a9dfa7709c8ca66b9d))

## [0.3.12](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.11...sdk-v0.3.12) (2026-03-26)


### 🐛 Bug Fixes

* prevent apply request with empty flags array ([#302](https://github.com/spotify/confidence-sdk-js/issues/302)) ([568b173](https://github.com/spotify/confidence-sdk-js/commit/568b17361cff71c31b784c36f28474559cf26020))

## [0.3.11](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.10...sdk-v0.3.11) (2026-03-20)


### ✨ New Features

* tracing client evaluations ([#297](https://github.com/spotify/confidence-sdk-js/issues/297)) ([6de4fda](https://github.com/spotify/confidence-sdk-js/commit/6de4fda919172e1a29eaf6f784310f900cef3552))

## [0.3.10](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.9...sdk-v0.3.10) (2026-03-10)


### ✨ New Features

* add applyBaseUrl config option ([#294](https://github.com/spotify/confidence-sdk-js/issues/294)) ([a07ce90](https://github.com/spotify/confidence-sdk-js/commit/a07ce90208ce2ac74ad2ccd95ba014df3aa76e26))


### 📚 Documentation

* recommendations against standalone SDK usage ([#291](https://github.com/spotify/confidence-sdk-js/issues/291)) ([e63662f](https://github.com/spotify/confidence-sdk-js/commit/e63662fd614efbfce45991cb4aa9a12edcf11f11))

## [0.3.9](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.8...sdk-v0.3.9) (2025-11-21)


### 🐛 Bug Fixes

* use yarn pack + npm publish for OIDC compatibility ([#289](https://github.com/spotify/confidence-sdk-js/issues/289)) ([9559ff9](https://github.com/spotify/confidence-sdk-js/commit/9559ff9e1cced337b3c2483d33c777a07a8b13eb))

## [0.3.8](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.7...sdk-v0.3.8) (2025-11-19)


### 🐛 Bug Fixes

* use npm publish instead of yarn ([#286](https://github.com/spotify/confidence-sdk-js/issues/286)) ([819dac2](https://github.com/spotify/confidence-sdk-js/commit/819dac2fe2e3ba233fa6d488280e1e21065504ac))

## [0.3.7](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.6...sdk-v0.3.7) (2025-11-19)


### 🐛 Bug Fixes

* catch errors from apply endpoint to prevent crash ([#280](https://github.com/spotify/confidence-sdk-js/issues/280)) ([e42e59f](https://github.com/spotify/confidence-sdk-js/commit/e42e59fc887b54a2edc0b4de142e6ec178761ea9))
* fix oidc deployment ([#283](https://github.com/spotify/confidence-sdk-js/issues/283)) ([9a8bc13](https://github.com/spotify/confidence-sdk-js/commit/9a8bc139b7d2713366a184beb94f5277b22e7657))

## [0.3.6](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.5...sdk-v0.3.6) (2025-09-12)


### 📚 Documentation

* restructure and update to docs ([#273](https://github.com/spotify/confidence-sdk-js/issues/273)) ([e340363](https://github.com/spotify/confidence-sdk-js/commit/e34036361c6faceb3bc31d60e1c130465c465cf9))

## [0.3.5](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.4...sdk-v0.3.5) (2025-07-01)


### 🐛 Bug Fixes

* prevent lib check errors ([#272](https://github.com/spotify/confidence-sdk-js/issues/272)) ([33fc18a](https://github.com/spotify/confidence-sdk-js/commit/33fc18ae6a090647ff9f3496b58a619e548915cc))


### 📚 Documentation

* add docs about caching ([#269](https://github.com/spotify/confidence-sdk-js/issues/269)) ([36b853b](https://github.com/spotify/confidence-sdk-js/commit/36b853bd75381329f1eb1ec1bd8a8f05c0ced980))

## [0.3.4](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.3...sdk-v0.3.4) (2025-05-20)


### 🐛 Bug Fixes

* defensively reject if aborted during response.json() ([#266](https://github.com/spotify/confidence-sdk-js/issues/266)) ([58f7724](https://github.com/spotify/confidence-sdk-js/commit/58f772476800315894e877538e72dee3b787cbee))


### 📚 Documentation

* add docs about logging ([#260](https://github.com/spotify/confidence-sdk-js/issues/260)) ([97f46bb](https://github.com/spotify/confidence-sdk-js/commit/97f46bb0cf9b27db0f7d7d3914efe5e9620a4c65))

## [0.3.3](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.2...sdk-v0.3.3) (2025-05-07)


### 🐛 Bug Fixes

* null Value treated as undefined, fix crashes ([#262](https://github.com/spotify/confidence-sdk-js/issues/262)) ([491596d](https://github.com/spotify/confidence-sdk-js/commit/491596d85c06e762a6779e4fba7624a351870576))

## [0.3.2](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.1...sdk-v0.3.2) (2025-04-29)


### 🐛 Bug Fixes

* update the resolver tester message to exclude link ([#252](https://github.com/spotify/confidence-sdk-js/issues/252)) ([fe23946](https://github.com/spotify/confidence-sdk-js/commit/fe2394619f1ee5cfc6e2230c693602048f2472e1))


### ✨ New Features

* Add status to telemetry data ([#257](https://github.com/spotify/confidence-sdk-js/issues/257)) ([02769b9](https://github.com/spotify/confidence-sdk-js/commit/02769b98b1d17831ec32fc583230f3c06ace89c2))

## [0.3.1](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.3.0...sdk-v0.3.1) (2025-04-03)


### 🔄 Refactoring

* make AccessiblePromise react compatible ([#244](https://github.com/spotify/confidence-sdk-js/issues/244)) ([1eec775](https://github.com/spotify/confidence-sdk-js/commit/1eec7758831a33cfa27b2bfcaaea045c0d55d382))

## [0.3.0](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.2.5...sdk-v0.3.0) (2025-04-03)


### ⚠ BREAKING CHANGES

* The SDK now requires a runtime compatible with es2018. ---------

### ✨ New Features

* scoped caching support ([#242](https://github.com/spotify/confidence-sdk-js/issues/242)) ([e73f1d2](https://github.com/spotify/confidence-sdk-js/commit/e73f1d21ccdb06c0bc6aee97d98a904c54e1f541))


### 🛠️ Build

* prepare for multiple exports ([#241](https://github.com/spotify/confidence-sdk-js/issues/241)) ([c63ea46](https://github.com/spotify/confidence-sdk-js/commit/c63ea460fa04acf7ca8e57ce41c91970145f03e0))

## [0.2.5](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.2.4...sdk-v0.2.5) (2025-03-07)


### 🐛 Bug Fixes

* avoid cloning requests in FetchBuilder ([#228](https://github.com/spotify/confidence-sdk-js/issues/228)) ([5f4cceb](https://github.com/spotify/confidence-sdk-js/commit/5f4cceb2bb1b21271472597cc85a2a5e645c09cd))
* create a safe environment ([#224](https://github.com/spotify/confidence-sdk-js/issues/224)) ([664741c](https://github.com/spotify/confidence-sdk-js/commit/664741cb0b62a81da35d1e4dd77587d39e808099))
* make telemetry Logger optional (and don't pass it) ([#227](https://github.com/spotify/confidence-sdk-js/issues/227)) ([7145f2e](https://github.com/spotify/confidence-sdk-js/commit/7145f2ebde455864b9f7d0ab54c04662c5deeaf4))


### 🔄 Refactoring

* add better logging for invalid or missing client key ([#226](https://github.com/spotify/confidence-sdk-js/issues/226)) ([794cf8f](https://github.com/spotify/confidence-sdk-js/commit/794cf8f42f97e5995deaea6e95411798a96e15ca))

## [0.2.4](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.2.3...sdk-v0.2.4) (2025-02-26)


### ✨ New Features

* waitUntil option to register async side-effects ([#222](https://github.com/spotify/confidence-sdk-js/issues/222)) ([0e035e8](https://github.com/spotify/confidence-sdk-js/commit/0e035e888144ab1c6224318bfd6d995f7589934b))

## [0.2.3](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.2.2...sdk-v0.2.3) (2025-02-24)


### ✨ New Features

* base apply functionality on backend response ([#216](https://github.com/spotify/confidence-sdk-js/issues/216)) ([a190086](https://github.com/spotify/confidence-sdk-js/commit/a1900862c3879e40e6baa87c27b604ba03245c9d))
* configurable apply debounce ([#220](https://github.com/spotify/confidence-sdk-js/issues/220)) ([502c994](https://github.com/spotify/confidence-sdk-js/commit/502c9946eda0bc463b1f082a8989424ec86ad61e))


### 📚 Documentation

* Revamp readme ([#219](https://github.com/spotify/confidence-sdk-js/issues/219)) ([489bd02](https://github.com/spotify/confidence-sdk-js/commit/489bd02445f918e99305ebfef7184214c8af2fb6))

## [0.2.2](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.2.1...sdk-v0.2.2) (2025-01-10)


### 🐛 Bug Fixes

* hanging resolve bug ([#212](https://github.com/spotify/confidence-sdk-js/issues/212)) ([7b22bc0](https://github.com/spotify/confidence-sdk-js/commit/7b22bc07d266226528fa511fec4465ad96570d1c))


### ✨ New Features

* Resolve Debug to redirect to UI tool on web ([#209](https://github.com/spotify/confidence-sdk-js/issues/209)) ([988707e](https://github.com/spotify/confidence-sdk-js/commit/988707e1ff607713093369cfcc4d615270c36856))
* Telemetry header ([#208](https://github.com/spotify/confidence-sdk-js/issues/208)) ([b0c8acb](https://github.com/spotify/confidence-sdk-js/commit/b0c8acbeddc2db68902bb6856ea11a6dee78f898))

## [0.2.1](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.2.0...sdk-v0.2.1) (2024-10-03)


### 🐛 Bug Fixes

* react-native runtime incompatibilities ([#202](https://github.com/spotify/confidence-sdk-js/issues/202)) ([f594e77](https://github.com/spotify/confidence-sdk-js/commit/f594e773db1a6077558a619513ba872bd5e15640))

## [0.2.0](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.1.6...sdk-v0.2.0) (2024-09-12)


### ⚠ BREAKING CHANGES

* visitor id disabled by default ([#199](https://github.com/spotify/confidence-sdk-js/issues/199))
* mark Confidence constructor as internal ([#195](https://github.com/spotify/confidence-sdk-js/issues/195))

### 🐛 Bug Fixes

* mark Confidence constructor as internal ([#195](https://github.com/spotify/confidence-sdk-js/issues/195)) ([1eb79c0](https://github.com/spotify/confidence-sdk-js/commit/1eb79c039dfcde30dd4a279f96b8b903e5b356ff))
* visitor id disabled by default ([#199](https://github.com/spotify/confidence-sdk-js/issues/199)) ([aea60c4](https://github.com/spotify/confidence-sdk-js/commit/aea60c466f9780e0fb252a74dd80a2834230a0b1))


### ✨ New Features

* add a custom baseURL for sidecar resolves ([#200](https://github.com/spotify/confidence-sdk-js/issues/200)) ([f838752](https://github.com/spotify/confidence-sdk-js/commit/f838752046abb0afa383dc2c8d421f196fddf8c7))


### 📚 Documentation

* clarify importance of withContext in server usage ([#197](https://github.com/spotify/confidence-sdk-js/issues/197)) ([57aad0a](https://github.com/spotify/confidence-sdk-js/commit/57aad0a31cf14fd0e97f606630a2ac8d056d9fe4))
* fix styling of alert box ([#198](https://github.com/spotify/confidence-sdk-js/issues/198)) ([935a195](https://github.com/spotify/confidence-sdk-js/commit/935a19548b462dd886a5128f30b7b61559dbfdc3))


### 🔄 Refactoring

* remove the widen type ([#193](https://github.com/spotify/confidence-sdk-js/issues/193)) ([99c9659](https://github.com/spotify/confidence-sdk-js/commit/99c9659e857ad862f6273fe2209abdd47073440c))

## [0.1.6](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.1.5...sdk-v0.1.6) (2024-08-20)


### 🐛 Bug Fixes

* use main&module instead of exports ([5cc01b6](https://github.com/spotify/confidence-sdk-js/commit/5cc01b6c4f7cc9d0857e35ddfcca5cad3ae4d85b))


### 🧹 Chore

* update package json to expose both es and cjs ([5cc01b6](https://github.com/spotify/confidence-sdk-js/commit/5cc01b6c4f7cc9d0857e35ddfcca5cad3ae4d85b))


### 📚 Documentation

* add documentation to the SDK to resolve MD warnings ([#177](https://github.com/spotify/confidence-sdk-js/issues/177)) ([956594b](https://github.com/spotify/confidence-sdk-js/commit/956594b3f666de3eb9567f7b4855d69a6057d2d0))

## [0.1.5](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.1.4...sdk-v0.1.5) (2024-07-08)


### 🐛 Bug Fixes

* infinite in memory flag cache ([#170](https://github.com/spotify/confidence-sdk-js/issues/170)) ([9156dd7](https://github.com/spotify/confidence-sdk-js/commit/9156dd70942f295c4f45125137c022526b15ffdb))
* shared requests aborted ([#169](https://github.com/spotify/confidence-sdk-js/issues/169)) ([9dc6314](https://github.com/spotify/confidence-sdk-js/commit/9dc6314fab1028af940a672adc5811ec35c570ea))

## [0.1.4](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.1.3...sdk-v0.1.4) (2024-06-05)


### 🐛 Bug Fixes

* invalid d.ts generation ([#162](https://github.com/spotify/confidence-sdk-js/issues/162)) ([ac1c415](https://github.com/spotify/confidence-sdk-js/commit/ac1c415b35d4a2a31d73791097ae5bc43047d994))

## [0.1.3](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.1.2...sdk-v0.1.3) (2024-06-04)


### 🐛 Bug Fixes

* cache timeouts ([#157](https://github.com/spotify/confidence-sdk-js/issues/157)) ([357bb02](https://github.com/spotify/confidence-sdk-js/commit/357bb025b02183f26700fa5df857d3528a51f747)), closes [#155](https://github.com/spotify/confidence-sdk-js/issues/155)

## [0.1.2](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.1.0...sdk-v0.1.2) (2024-06-03)


### 🐛 Bug Fixes

* excessive promises created by PendingResolution ([f0b97ef](https://github.com/spotify/confidence-sdk-js/commit/f0b97efd5b6b49654be61117d2aa7415ff8b87e9))

## [0.1.0](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.0.7...sdk-v0.1.0) (2024-05-31)


### ⚠ BREAKING CHANGES

* react support ([#145](https://github.com/spotify/confidence-sdk-js/issues/145))

### 🐛 Bug Fixes

* pageviews: handle missed load event ([#148](https://github.com/spotify/confidence-sdk-js/issues/148)) ([ae6bd43](https://github.com/spotify/confidence-sdk-js/commit/ae6bd436c8c66993f722d82d3dbbba7734c79543))


### ✨ New Features

* react support ([#145](https://github.com/spotify/confidence-sdk-js/issues/145)) ([0493005](https://github.com/spotify/confidence-sdk-js/commit/04930050ef970b8e0481b01fe005321723532ff3))

## [0.0.7](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.0.6...sdk-v0.0.7) (2024-05-28)


### 🐛 Bug Fixes

* npm deployment ([#146](https://github.com/spotify/confidence-sdk-js/issues/146)) ([0c93173](https://github.com/spotify/confidence-sdk-js/commit/0c931732a8c8df4b73d5e7a5b3bcda21684cb441))

## [0.0.6](https://github.com/spotify/confidence-sdk-js/compare/sdk-v0.0.5...sdk-v0.0.6) (2024-05-27)


### 🐛 Bug Fixes

* widen flag return types ([#142](https://github.com/spotify/confidence-sdk-js/issues/142)) ([6554e8c](https://github.com/spotify/confidence-sdk-js/commit/6554e8c83c6c49103f11fbdcf3f53c5576870788))


### ✨ New Features

* confidence flag api ([#141](https://github.com/spotify/confidence-sdk-js/issues/141)) ([3583415](https://github.com/spotify/confidence-sdk-js/commit/3583415957915a4d181316b66e5549071836799f))
* send context as a struct ([#144](https://github.com/spotify/confidence-sdk-js/issues/144)) ([2f73b3b](https://github.com/spotify/confidence-sdk-js/commit/2f73b3b519082fa58a64de3d3be957571dc72a00))


### 📚 Documentation

* update main README.md ([#134](https://github.com/spotify/confidence-sdk-js/issues/134)) ([730fceb](https://github.com/spotify/confidence-sdk-js/commit/730fcebbc87fdab7b39817ab61e1ef23951e3466))

## [0.0.5](https://github.com/spotify/confidence-openfeature-provider-js/compare/sdk-v0.0.4...sdk-v0.0.5) (2024-05-03)


### ✨ New Features

* default info logging to console in development ([#133](https://github.com/spotify/confidence-openfeature-provider-js/issues/133)) ([cd1420c](https://github.com/spotify/confidence-openfeature-provider-js/commit/cd1420cefa6b1e2c48a688aee3c15019598412d0))
* resolve flags on context change ([#128](https://github.com/spotify/confidence-openfeature-provider-js/issues/128)) ([184d5c5](https://github.com/spotify/confidence-openfeature-provider-js/commit/184d5c56f3ee4e428c72a1fa500197b9e7aca8d7))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/client-http bumped from 0.1.5 to 0.1.6

## [0.0.4](https://github.com/spotify/confidence-openfeature-provider-js/compare/sdk-v0.0.3...sdk-v0.0.4) (2024-04-30)


### 🔄 Refactoring

* remove message container ([#122](https://github.com/spotify/confidence-openfeature-provider-js/issues/122)) ([fbc8c2a](https://github.com/spotify/confidence-openfeature-provider-js/commit/fbc8c2a12fd2b560b1722869c831dbf6b60c8cd4))

## [0.0.3](https://github.com/spotify/confidence-openfeature-provider-js/compare/sdk-v0.0.2...sdk-v0.0.3) (2024-04-24)


### ✨ New Features

* managed contexts and events ([#102](https://github.com/spotify/confidence-openfeature-provider-js/issues/102)) ([a6dc75c](https://github.com/spotify/confidence-openfeature-provider-js/commit/a6dc75c147b50cda9ce27a1c0ca622cd191c7142))


### 📚 Documentation

* update sendEvent in example app ([#114](https://github.com/spotify/confidence-openfeature-provider-js/issues/114)) ([a19ba68](https://github.com/spotify/confidence-openfeature-provider-js/commit/a19ba683ffbb8cfc959d2484adc4f564b2278a41))


### 🔄 Refactoring

* add message container to payload ([#106](https://github.com/spotify/confidence-openfeature-provider-js/issues/106)) ([31b0eec](https://github.com/spotify/confidence-openfeature-provider-js/commit/31b0eecdefb1d1cb947a0fada0d6683d13dbc9ea))
* rename sendEvent to track ([#113](https://github.com/spotify/confidence-openfeature-provider-js/issues/113)) ([1d4cade](https://github.com/spotify/confidence-openfeature-provider-js/commit/1d4cadec1ac2ad2dd14a3b845e0abc6fa9d29660))

## [0.0.2](https://github.com/spotify/confidence-openfeature-provider-js/compare/sdk-v0.0.1...sdk-v0.0.2) (2024-04-04)


### ✨ New Features

* total confidence sdk ([fe6ae99](https://github.com/spotify/confidence-openfeature-provider-js/commit/fe6ae9979fba51886005542ab5f3cc06a392bcc3))


### Dependencies

* The following workspace dependencies were updated
  * dependencies
    * @spotify-confidence/client-http bumped from 0.1.4 to 0.1.5

## Changelog
