// @ts-nocheck
// 試作版 prototype/index.html から自動で分けたファイル(フェーズ0)。型付けは段階的に進める。
import { seasonOf } from '../game/season';

export const ico=n=>`<span class="ico" style="--m:url(icon/${n}.png)" aria-hidden="true"></span>`;
export const SCENE_ALT={spring:'春の町。桜が咲き、棚田に水が張られている',summer:'夏の町。入道雲とひまわり、神社では夏祭り',autumn:'秋の町。山は紅葉し、田んぼは黄金色',winter:'冬の町。雪が積もり、神社に初詣の人影'};
export let lastScene=null;
export function sceneHTML(m,tall){
  const cls=seasonOf(m)[1],cur='img/'+cls+'.jpg',changed=lastScene&&lastScene!==cur;
  const prev=changed?`<img src="${lastScene}" alt="" aria-hidden="true">`:'';
  lastScene=cur;
  return `<figure class="scene ${tall?'tall':''}" style="margin-inline:0">${prev}<img class="${changed?'fadein':''}" src="${cur}" alt="${SCENE_ALT[cls]}"></figure>`;
}
