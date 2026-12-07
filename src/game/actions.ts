// @ts-nocheck
// 試作版 prototype/index.html から自動で分けたファイル(フェーズ0)。型付けは段階的に進める。
import { GENS, clamp, r1, S, ratio, growthWith, approval, bump } from '../game/core';
import { LANDMARKS, siteState, survey, stars, SURVEY_COST, PROTECT_COST } from './sites';
import { unlocked, space, outbreak, health, boj, diplo, actEnergySubsidy, actLaunchShow, actVaccine, actRelief, actSummit } from './stages';
import { topTrend, trendDef, boostTrend, BOOST_COST, genName } from './trends';
import { DISCOVERIES, discovered, hiredIn, surveyDiscovery, regionName } from './experts';
import { PREF } from '../data/prefectures';

export const ACTIONS={
  talk:{name:'国民と対話する',cat:'people',short:'全世代の満足度が少し上がる',meta:'費用なし ・ すぐ効く',
    can:()=>true,whyNot:()=>'',
    detail:e=>`各地で対話の場を設け、全世代の満足度が約${r1(3*e)}ポイント上がります。費用はかかりません。`,
    run(e,L){GENS.forEach(k=>bump(k,3*e));L.push('各地で国民との対話を行いました。全世代の満足度が少し上がります。');}},
  stim:{name:'補正予算で景気を支える',cat:'economy',short:'数か月のあいだ景気を押し上げる',meta:'費用 2兆円(国債) ・ 効果は6か月',
    can:()=>true,whyNot:()=>'',
    detail:e=>`2兆円を追加で支出し、今後6か月、経済成長率を約${r1(0.5*e)}ポイント押し上げます。財源は国債(借金)なので、借金は2兆円増えます。`,
    run(e,L,c){c.oneOff+=2;S.stim={left:6,pp:0.5*e};bump('work',2*e);bump('young',1*e);L.push('補正予算2兆円を計上しました。財源は国債で、今後6か月は景気が押し上げられます。');}},
  child:{name:'子育て支援を上乗せする',cat:'people',short:'若者の満足度と、将来の成長力に効く',meta:'費用 1兆円(国債) ・ すぐ+長期',
    can:()=>true,whyNot:()=>'',
    detail:e=>`1兆円を追加し、若者の満足度が約${r1(4*e)}ポイント上がります。将来の成長力もわずかに高まります。`,
    run(e,L,c){c.oneOff+=1;bump('young',4*e);bump('work',1*e);S.potG=clamp(S.potG+0.03*e,-0.5,2.5);L.push('子育て支援に1兆円を上乗せしました。若者の満足度が上がり、将来の成長力もわずかに高まります。');}},
  care:{name:'医療・介護を手当てする',cat:'people',short:'高齢者の満足度が上がる',meta:'費用 1兆円(国債) ・ すぐ効く',
    can:()=>true,whyNot:()=>'',
    detail:e=>`1兆円を追加し、高齢者の満足度が約${r1(4*e)}ポイント上がります。`,
    run(e,L,c){c.oneOff+=1;bump('old',4*e);bump('work',1*e);L.push('医療・介護の現場に1兆円を手当てしました。高齢者の満足度が上がります。');}},
  admin:{name:'行政の無駄を見直す',cat:'economy',short:'毎年の支出が減るが、反発も出る',meta:'費用なし ・ 毎年0.5兆円の節約 ・ 3回まで',
    can:()=>S.adminUsed<3&&S.other>3.01,whyNot:()=>'これ以上は削れません。',
    detail:()=>'行政経費を毎年0.5兆円減らします。長く効く節約ですが、反発で現役と若者の満足度が少し下がります。',
    run(e,L){S.other=r1(S.other-0.5);S.adminUsed++;bump('work',-2);bump('young',-1.5);bump('old',-1);L.push('行政経費を毎年0.5兆円削減することにしました。反発で満足度が少し下がります。');}},
  survey:{name:'文化財を調査する',cat:'culture',short:'世界遺産などを探して、図鑑に登録する',meta:'費用 0.1兆円(国債) ・ 見つかる確率 75%',
    can:()=>LANDMARKS.some(l=>!siteState(l.id))||DISCOVERIES.some(d=>!discovered()[d.id]&&hiredIn(d.field)),whyNot:()=>'すべて発見済みです。',
    detail:()=>`調査団を送り、まだ見つけていない文化財を探します。地図で県を選んでいると、その地方を優先して探します。見つけたら、図鑑から予算をつけて保護できます(1件 年${PROTECT_COST}兆円)。`,
    run(e,L,c){c.oneOff+=SURVEY_COST;const dv=surveyDiscovery(S.selPref);
      if(dv){L.push(`専門家が「${dv.name}」(${regionName(dv.region)}地方・${stars(dv.rarity)})を発見しました! ${dv.summary} 図鑑に登録されました。`);return;}
      const f=survey(S.selPref);
      L.push(f?`調査団が「${f.name}」(${PREF[f.prefId-1].n}・${stars(f.rarity)})を見つけました。図鑑に登録されました。保護すると、国民の満足度が少し上がります。`:'調査を行いましたが、今回は新しい発見はありませんでした。');}},
  boost:{name:'流行を後押しする',cat:'culture',short:'いちばん勢いのあるブームを長引かせる',meta:'費用 0.2兆円(国債) ・ トレンドがあるときだけ',
    can:()=>!!topTrend(),whyNot:()=>'いまは目立つ流行がありません。',
    detail:()=>{const a=topTrend();if(!a)return '';const d=trendDef(a.id);return `いま勢いのある「${d.name}」をキャンペーンで後押しします。ブームのピークが3か月のび、関係する産業が少し発展し、${genName(d.gen)}の満足度が少し上がります。`;},
    run(e,L,c){c.oneOff+=BOOST_COST;boostTrend(L);}},
  eco:{name:'省エネ家電を補助する',cat:'culture',short:'温室効果ガスを減らし、家計も助ける',meta:'費用 0.3兆円(国債) ・ 環境・SDGs',show:()=>unlocked('env'),
    can:()=>true,whyNot:()=>'',detail:()=>'省エネ家電への買い替えを補助します。温室効果ガスが少し減り、災害の起きやすさが下がります。若者と現役の満足度が少し上がります。',
    run(e,L,c){c.oneOff+=0.3;actEnergySubsidy(L);}},
  launch:{name:'ロケット打ち上げを公開する',cat:'culture',short:'宇宙開発の成果を国民に見せる',meta:'費用 0.1兆円(国債) ・ 宇宙開発',show:()=>unlocked('space'),
    can:()=>space().done>0,whyNot:()=>'宇宙開発の最初の成果(人工衛星)が出てから使えます。宇宙予算をつけて研究を進めましょう。',
    detail:()=>'打ち上げを全国に中継します。若い世代の満足度が上がります。',run(e,L,c){c.oneOff+=0.1;actLaunchShow(L);}},
  vaccine:{name:'ワクチン接種を進める',cat:'people',short:'感染症の流行を早く収める',meta:'費用 0.5兆円(国債) ・ 感染症と医療',show:()=>unlocked('health'),
    can:()=>outbreak(),whyNot:()=>'いまは感染症がはやっていません。はやったときに使えます。',
    detail:()=>`流行の残り期間を3か月短くし、高齢者の満足度を上げます。(いまの流行はあと${health().left}か月)`,run(e,L,c){c.oneOff+=0.5;actVaccine(L);}},
  relief:{name:'物価高対策の給付金',cat:'people',short:'家計を助ける。物価は少し上がりやすくなる',meta:'費用 0.8兆円(国債) ・ 日銀(金融政策)',show:()=>unlocked('boj'),
    can:()=>boj().infl>2,whyNot:()=>'物価上昇率が2%を超えたときに使えます。',
    detail:()=>`全世代の満足度が上がります(高齢者が大きめ)。お金が出回るので、物価はわずかに上がりやすくなります。いまの物価上昇率は${boj().infl.toFixed(1)}%。`,run(e,L,c){c.oneOff+=0.8;actRelief(L);}},
  summit:{name:'首脳会談を開く',cat:'economy',short:'国際的な信頼を高め、輸出を伸ばす',meta:'費用 0.05兆円(国債) ・ 外交と防衛',show:()=>unlocked('diplo'),
    can:()=>true,whyNot:()=>'',detail:()=>`国際的な信頼が上がり(いま${Math.round(diplo().trust)})、3か月のあいだ成長率が少し上がります。信頼が70以上だと、毎年4月に貿易協定を結べることがあります。`,
    run(e,L,c){c.oneOff+=0.05;actSummit(L);}},
  wait:{name:'様子を見る',cat:'neutral',short:'何もせず、状況を見守る',meta:'費用なし',
    can:()=>true,whyNot:()=>'',
    detail:()=>'今月は何もしません。数字の動きを見守るのも、大切な判断です。',
    run(e,L){L.push('今月は大きな動きはなく、状況を見守りました。');}},
  tax:{name:'緊急増税',cat:'emerg',short:'税収が大きく増えるが、反発も大きい',meta:'税収 年約+6兆円 ・ 1年に1回まで',
    can:()=>S.t-S.lastTax>=12&&S.taxRate<0.139,whyNot:()=>S.taxRate>=0.139?'税率はこれ以上上げられません。':'前回から1年はあけないと使えません。',
    detail:()=>'税率を1ポイント引き上げ、税収が年に約6兆円増えます。ただし全世代の満足度が大きく下がります。',
    run(e,L){S.taxRate+=0.01;S.lastTax=S.t;bump('young',-7);bump('work',-9);bump('old',-4);L.push('緊急の増税を決めました。年約6兆円の増収になりますが、国民の反発は大きくなります。');}},
  sale:{name:'国の資産を売却する',cat:'emerg',short:'借金を一度に減らせるが、反発もある',meta:'借金 -8兆円 ・ 2年に1回まで',
    can:()=>S.t-S.lastSale>=24,whyNot:()=>'前回から2年はあけないと使えません。',
    detail:()=>'国の資産を売って8兆円を得て、借金の返済にあてます。1回限りの収入で、全世代の満足度は少し下がります。',
    run(e,L,c){c.oneOff-=8;S.lastSale=S.t;GENS.forEach(k=>bump(k,-2));L.push('国の資産を売却し、8兆円を借金の返済にあてました。一度きりの手立てです。');}}
};
export const MAIN_ACTIONS=['talk','stim','child','care','admin','survey','boost','eco','launch','vaccine','relief','summit','wait'];
export const EMERG_ACTIONS=['tax','sale'];

export function hintAction(){
  if(ratio()>=2.3&&ACTIONS.tax.can())return 'tax';
  if(ratio()>=2.0&&ACTIONS.sale.can())return 'sale';
  if(S.sat.old<45)return 'care';
  if(S.sat.young<45)return 'child';
  if(approval()<45)return 'talk';
  if(growthWith(S.alloc)<1.0)return 'stim';
  return 'wait';
}
