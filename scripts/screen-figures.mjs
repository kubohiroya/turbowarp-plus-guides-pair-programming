// SPDX-License-Identifier: MPL-2.0
// 「画面を操作した後」の図の定義。写すのは scripts/render-screen-figures.mjs。
export const screens={
 'pair-programming-roles':{'practice-0':{caption:'ペアのボタンを押すと出る画面：開始ボタンは、まだ薄い色で押せない',alt:'「アカウント・ペアプロ」の画面。「ペアプロ」のタブに、ドライバーとナビゲーターを選ぶ欄と、薄い色の「ペア作業を開始」ボタンがある。ボタンが赤い枠で囲まれている。',
  async steps(p,t){await p.getByText('👥').first().click();await p.waitForTimeout(1200);const b=p.getByRole('button',{name:t('ペア作業を開始')});
   return {clip:[p.locator('dialog.tw-pair-dialog')],marks:[b],text:['アカウント・ペアプロ','ドライバー','ナビゲーター','ペア作業を開始']}}}}
};
