<script>
import { checkUpdate } from '@/utils/update'
export default { onLaunch(){ setTimeout(()=>checkUpdate(),900) } }
</script>
<style>
page {
  --blue: #2c53eb;
  --ink: #14254c;
  --muted: #606f90;
  --soft: #edf2ff;
  --line: #e6ebf7;
  --orange: #ff792d;
  background: #f5f7fe;
  color: var(--ink);
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: 15px;
}
.study {
  box-sizing: border-box;
  width: 100%;
  max-width: 680px;
  margin: auto;
  padding: 18px 17px calc(36px + env(safe-area-inset-bottom));
  font-variant-numeric: tabular-nums;
}
.study .row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.study .sheet {
  display: block;
  background: #fff;
  border-radius: 18px;
  padding: 18px;
  margin-bottom: 13px;
  box-shadow: 0 5px 20px #183e8b08;
}
.study .sheet.row > a, .study .avatar > a {
  display:flex;
  align-items:center;
  width:100%;
  gap:inherit;
  justify-content:inherit;
}
.study .sheet.row {
  display: flex;
}
.study .muted {
  color: var(--muted);
  font-size: 13px;
  line-height: 1.65;
}
.study .heading {
  font-size: 18px;
  font-weight: 700;
  margin: 23px 0 14px;
  display: flex;
  align-items: center;
  gap: 9px;
}
.study .heading::before {
  content: '';
  width: 5px;
  height: 17px;
  background: var(--blue);
  border-radius: 5px;
}
.study .accent {
  color: var(--blue);
  font-weight: 600;
}
.study .wordmark {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 21px;
  font-weight: 700;
  letter-spacing: 1px;
}
.wordmark image {
  width: 33px;
  height: 33px;
}
.flight-sky {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  color: white;
  background:
    radial-gradient(ellipse at 92% 125%, #acdeff 1%, transparent 50%),
    radial-gradient(ellipse at 80% -40%, #9abaff 0%, transparent 55%),
    linear-gradient(113deg, #254be5, #3667ed 56%, #669cff);
}
.flight-sky::before,
.flight-sky::after {
  content: '';
  position: absolute;
  pointer-events: none;
  z-index: -1;
}
.flight-sky::before {
  width: 88%;
  height: 94%;
  left: 26%;
  top: 30%;
  border: 1px solid #ffffff66;
  border-radius: 50%;
  transform: rotate(-18deg);
  box-shadow:
    0 0 0 13px #ffffff0c,
    0 0 0 30px #ffffff10,
    0 0 0 61px #ffffff0a;
}
.flight-sky::after {
  inset: 0;
  background-image: radial-gradient(circle, #ffffff70 1px, transparent 1.3px);
  background-size: 19px 19px;
  mask-image: linear-gradient(115deg, transparent 40%, #000 65%, transparent 85%);
}
.study .hero {
  padding: 21px;
  border-radius: 22px;
  box-shadow: 0 10px 24px #2d5ef021;
}
.study .score-card {
  background:
    radial-gradient(ellipse at 99% 10%, #517cff 0%, transparent 55%),
    linear-gradient(118deg, #2443d4, #2752e5 60%, #335ede);
}
.score-card::before {
  border-color: #ffffff38;
}
.score-card::after {
  opacity: 0.46;
}
.study .hero .muted {
  color: #fff;
}
.study .hero .name {
  font-size: 22px;
  font-weight: 700;
  line-height: 1.4;
  margin: 4px 0 7px;
  overflow-wrap: anywhere;
}
.study .hero .number {
  font: 700 48px/1.2 Arial;
  letter-spacing: -1px;
}
.study .state {
  padding: 42px 16px;
  text-align: center;
  background: white;
  border-radius: 18px;
  color: var(--muted);
  line-height: 1.75;
}
.study button {
  margin: 0;
  font: inherit;
  display: flex;
  align-items: center;
  justify-content: center;
  background: none;
  border: 0;
  color: inherit;
  font-size: 14px;
  min-height: 44px;
  border-radius: 12px;
  padding: 0 12px;
  line-height: 1.5;
  touch-action: manipulation;
}
.study button::after {
  border: 0;
}
.study button:focus-visible,
.study navigator:focus-visible {
  outline: 3px solid var(--blue);
  outline-offset: 2px;
}
.study button:active,
.study navigator:active {
  opacity: 0.78;
}
.study .primary {
  background: linear-gradient(106deg, #2952f3, #437aff);
  color: #fff;
  min-height: 50px;
  font-weight: 600;
  font-size: 16px;
  box-shadow: 0 8px 22px #2a5aff32;
  border-radius: 15px;
}
.study .state button {
  margin: 12px auto 0;
  color: var(--blue);
  background: var(--soft);
  max-width: 150px;
}
.study .arrow {
  color: var(--blue);
  font: 500 24px/1 Arial;
}
.study .notes {
  line-height: 1.85;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
  background: linear-gradient(110deg, #fff4e8, #fffefa);
  border: 1px solid #ffe0c8;
}
.study .notes::before {
  content: '“';
  display: block;
  font: 700 35px/30px Georgia;
  color: #f57021;
  height: 19px;
}
.study .track {
  position: relative;
  height: 9px;
  border-radius: 9px;
  background: #e9eefb;
  margin: 16px 0;
}
.study .fill {
  border-radius: 9px;
  background: linear-gradient(95deg, #6daeff, #3659ff);
  height: 100%;
}
/* #ifdef H5 */
uni-tabbar .uni-tabbar {
  box-shadow: 0 -6px 24px #1d3f870b;
}
uni-tabbar .uni-tabbar__item:nth-child(3) .uni-tabbar__icon {
  width: 43px;
  height: 29px;
  margin-top: 0;
}
uni-tabbar .uni-tabbar__label {
  font-weight: 600;
}
/* #endif */
.study-icon{width:17px;height:17px;display:inline-block;vertical-align:middle;flex-shrink:0}
.study-tag{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;font-size:12px;line-height:1.35;font-weight:600;border-radius:8px;background:#eaf0ff;color:#2f50c6;white-space:nowrap}
.study-tag .study-icon{width:14px;height:14px}
.study-tag.warm{background:#fff0e2;color:#aa460a}
.study-tag.glass{background:#ffffff26;color:white;border:1px solid #ffffff40}
</style>
