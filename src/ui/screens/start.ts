// @ts-nocheck
// 試作版 prototype/index.html から自動で分けたファイル(フェーズ0)。型付けは段階的に進める。
import { sceneHTML } from '../../ui/scene';
import { app, loadSave } from '../../ui/core';

export function renderStart(){
  const saved=loadSave();
  app.innerHTML=`<header class="cover"><p class="eyebrow">試作版 ・ 2年目から毎年4月に新しい政策が開きます</p><h1>国づくり</h1>
    ${sceneHTML(4,true)}<p class="lead" style="margin-top:14px">日本をモデルにした、国家運営のシミュレーションです。政治や経済にくわしくなくても、考えて学びながら遊べるようにつくっています。</p></header>
  <section><h3>遊び方</h3><ol class="steps">
    <li>毎年4月に、1年分の予算の配分を決めます。</li>
    <li>毎月、できることを1つだけ選びます。</li>
    <li>税収、借金、国民の満足度がどう動くかを見ながら、国を続けていきます。</li>
    <li>わからない言葉は「?」を押すと、解説が出ます。</li></ol></section>
  <section class="opts"><div class="opt"><span class="t" style="font-weight:700;display:block;margin-bottom:6px">難しさ</span>
    <div class="seg"><input type="radio" name="lv" id="lv-easy" value="easy" checked><label for="lv-easy">やさしい</label><input type="radio" name="lv" id="lv-norm" value="norm"><label for="lv-norm">ふつう</label></div></div>
  <div class="opt"><span class="t" style="font-weight:700;display:block;margin-bottom:6px">解説</span>
    <div class="seg"><input type="radio" name="hn" id="hn-on" value="on" checked><label for="hn-on">オン</label><input type="radio" name="hn" id="hn-off" value="off"><label for="hn-off">オフ</label></div></div></section>
  <div class="btnrow"><button class="primary" id="go">はじめる</button>${saved?'<button class="ghost" id="cont">続きから</button>':''}</div>
  <p class="note">※このゲームは日本の仕組みをもとにした簡略モデルです。数字は規模感の目安で、現実とは異なる部分があります。政策に正解は用意せず、得と損のバランスとして見せます。</p>`;
}
