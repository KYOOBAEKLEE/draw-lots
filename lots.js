// 제비뽑기·당첨자 추첨 — 확인일 2026-12-07. 결과를 먼저 암호용 난수로 섞어 두고, 카드를 뒤집으면 보여 준다.
function randInt(n, rnd) { // 0..n-1 균등. rnd: 0~2^32-1 정수(브라우저는 crypto). 나머지 치우침은 거절 표본으로 제거
  var lim = Math.floor(4294967296 / n) * n, x;
  do { x = rnd(); } while (x >= lim);
  return x % n;
}
function shuffle(a, rnd) { // 피셔–예이츠: 모든 순서가 같은 확률. 원본은 그대로 두고 새 배열을 돌려준다
  a = a.slice();
  for (var i = a.length - 1; i > 0; i--) { var j = randInt(i + 1, rnd), t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
function parseDeck(text) { // '당첨*2, 꽝*8' → ['당첨','당첨','꽝',...]. 별표 없는 줄은 1장
  var out = [];
  text.split(/[\n,]/).map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (s) {
    var m = s.match(/^(.*?)\s*\*\s*(\d+)$/), n = m ? +m[2] : 1, name = (m ? m[1] : s).trim() || '?';
    for (var k = 0; k < n && out.length <= 100; k++) out.push(name);
  });
  if (out.length < 2) throw new Error('제비를 2장 이상 만들어 주세요');
  if (out.length > 100) throw new Error('제비는 100장까지입니다');
  return out;
}
function parseNames(text, dedupe) { // 명단: 줄·쉼표 구분, 앞뒤 공백·앞 '@' 제거, dedupe면 같은 이름 한 번만
  var seen = {}, out = [];
  text.split(/[\n,]/).map(function (s) { return s.trim().replace(/^@/, '').trim(); }).filter(Boolean).forEach(function (s) {
    if (dedupe && seen[s]) return; seen[s] = 1; out.push(s);
  });
  return out;
}
function drawWinners(names, n, reserve, rnd) { // 당첨 n명 + 예비 reserve명, 서로 중복 없음
  if (!(n >= 1)) throw new Error('당첨 인원은 1명 이상이어야 합니다');
  if (n + reserve > names.length) throw new Error('당첨+예비(' + (n + reserve) + '명)가 명단(' + names.length + '명)보다 많습니다');
  var s = shuffle(names, rnd).slice(0, n + reserve);
  return { win: s.slice(0, n), reserve: s.slice(n) };
}
if (typeof module !== 'undefined') module.exports = { randInt: randInt, shuffle: shuffle, parseDeck: parseDeck, parseNames: parseNames, drawWinners: drawWinners };

// 검증: node lots.js
if (typeof require !== 'undefined' && require.main === module) {
  var a = require('assert');
  var seed = 2026, rnd = function () { var z = (seed = (seed + 0x6D2B79F5) | 0); z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61); return (z ^ (z >>> 14)) >>> 0; }; // 시험용 mulberry32
  var c = {}, t; // 4장 순서 24가지가 각 1/24 (24만 번 → 각 1만 ±4%)
  for (t = 0; t < 240000; t++) { var k = shuffle([1, 2, 3, 4], rnd).join(''); c[k] = (c[k] || 0) + 1; }
  a.strictEqual(Object.keys(c).length, 24); Object.keys(c).forEach(function (k) { a.ok(Math.abs(c[k] - 10000) < 400, k + ':' + c[k]); });
  var pos = [0, 0, 0, 0, 0]; // 당첨 1장+꽝 4장: 당첨이 각 자리(뽑는 순서)에 올 확률 1/5 → 먼저 뽑든 나중에 뽑든 같다
  for (t = 0; t < 100000; t++) pos[shuffle(parseDeck('당첨, 꽝*4'), rnd).indexOf('당첨')]++;
  pos.forEach(function (x) { a.ok(Math.abs(x - 20000) < 800, pos.join()); });
  a.deepStrictEqual(parseDeck('1등, 2등*2\n꽝*3'), ['1등', '2등', '2등', '꽝', '꽝', '꽝']);
  a.throws(function () { parseDeck('당첨'); }); a.throws(function () { parseDeck('꽝*101'); }); a.strictEqual(parseDeck('꽝*100').length, 100);
  a.deepStrictEqual(parseNames(' @철수\n영희, 철수 ,\n\n민수', true), ['철수', '영희', '민수']);
  a.strictEqual(parseNames('a\na\nb', false).length, 3);
  var names = []; for (t = 0; t < 50; t++) names.push('n' + t);
  for (t = 0; t < 2000; t++) { var r = drawWinners(names, 3, 2, rnd), all = r.win.concat(r.reserve); a.strictEqual(r.win.length, 3); a.strictEqual(new Set(all).size, 5); all.forEach(function (x) { a.ok(names.indexOf(x) >= 0); }); }
  a.throws(function () { drawWinners(['a', 'b'], 2, 1, rnd); }); a.throws(function () { drawWinners(['a', 'b'], 0, 0, rnd); });
  var hit = {}; for (t = 0; t < 50000; t++) drawWinners(['a', 'b', 'c', 'd', 'e'], 1, 0, rnd).win.forEach(function (x) { hit[x] = (hit[x] || 0) + 1; });
  Object.keys(hit).forEach(function (k) { a.ok(Math.abs(hit[k] - 10000) < 400, JSON.stringify(hit)); });
  a.deepStrictEqual(shuffle([1, 2, 3], rnd).sort(), [1, 2, 3]);
  console.log('ok', pos.join(), JSON.stringify(hit));
}
