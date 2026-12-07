import { mount } from 'svelte';
// 試作版と同じく、スタイルはページ内の<style>として入れる(アイコンの url(icon/...) をページ基準で解決させるため)。
import css from './app.css?inline';
import App from './App.svelte';

const style = document.createElement('style');
style.textContent = css;
document.head.appendChild(style);

mount(App, { target: document.getElementById('root')! });
