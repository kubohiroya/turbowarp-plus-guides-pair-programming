// SPDX-License-Identifier: MPL-2.0
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {dslBuilder, lessonWorkspace as workspace} from '@kubohiroya/turbowarp-plus-guides-template/src/specialist-build.mjs';
export {guideTargets, isolatePractice, recordCourseBuild} from '@kubohiroya/turbowarp-plus-guides-template/src/specialist-build.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const scale = () => 0.625;
export const lessonWorkspace = (project: any, providerId: string, documentId: string, practiceName: string) =>
    workspace(project, providerId, documentId, practiceName, scale());
export const {buildDslLessons, buildAll, main} = dslBuilder(root, {
    scale
});
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
