// SPDX-License-Identifier: MPL-2.0
const {syncAppVersionLabels} = await import('@kubohiroya/turbowarp-plus-guides-template/src/app-version-labels.mjs');
await syncAppVersionLabels();
await import('./build-talk-lessons.ts');
const {buildAll} = await import('./build-dsl-lessons.ts');
await buildAll();
