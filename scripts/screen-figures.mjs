// SPDX-License-Identifier: MPL-2.0
// 「画面を操作した後」の図の定義。写すのは scripts/render-screen-figures.mjs。
export const screens={
 'pair-programming-roles':{'practice-0':{caption:'「引出しで表示」で開くパネル：作品フォルダを開くと、二人の役割を選べる',alt:'画面の右の引出しに出た「ペアプログラミング」のパネル。作品フォルダを開くと使えるという案内と、赤い枠で囲まれた「作品フォルダーを開く」ボタンがある。',
  async steps(p,t){await p.locator('[class*="menu-bar_file-group"] [class*="menu-bar_collapsible-label"]',{hasText:t('パネル')}).click();
   await p.locator('.tw-project-file-menu__submenu-trigger:visible',{hasText:t('ペアプログラミング')}).click();
   await p.getByRole('menuitemradio',{name:t('引出しで表示')}).locator('visible=true').click();
   const drawer=p.locator('aside[data-panel-drawer="pair-programming"]'),b=drawer.getByRole('button',{name:t('作品フォルダーを開く')});await b.waitFor();await p.waitForTimeout(800);
   const box=await drawer.boundingBox(),end=await b.boundingBox();
   return {clip:[{...box,height:end.y+end.height+16-box.y}],marks:[b],text:['ペアプログラミング','作品フォルダーを開く']}}}}
};
