<script lang="ts">
  import { onMount } from 'svelte';
  import { initDom } from './ui/core';
  import { bindEvents, start } from './ui/router';

  let appEl: HTMLDivElement;
  let sheetEl: HTMLDivElement;

  // フェーズ0: 各画面は試作版の描画関数(HTML文字列)をそのまま使う。画面ごとのSvelte部品への置き換えは次の段階で進める。
  onMount(() => {
    initDom(appEl, sheetEl);
    bindEvents();
    start({});
  });
</script>

<div id="app" bind:this={appEl}></div>
<div id="sheet" bind:this={sheetEl} hidden>
  <div class="scrim" data-close="1"></div>
  <div class="panel" role="dialog" aria-modal="true" aria-label="解説">
    <button class="close" data-close="1">閉じる</button>
    <div class="sheet-body"></div>
  </div>
</div>
