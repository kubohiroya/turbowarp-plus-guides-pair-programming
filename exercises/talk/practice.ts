// SPDX-License-Identifier: MPL-2.0
import {starPractice} from '../../scripts/talk-star-practice.ts';
export function createPractice(unit: string, title: string) {
    return starPractice('pair-programming', unit, title, ['switch', 'disagree', 'handoff'].includes(unit) ? 6 : 5,
        false, unit === 'disagree' ? -40 : -160);
}
