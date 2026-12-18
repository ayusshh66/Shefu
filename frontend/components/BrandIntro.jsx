import { useEffect, useRef, useState } from 'react';

// Original seven-row lettering, including the Japanese katakana "shi".
const letters = {
  S: '01111/10000/10000/01110/00001/00001/11110',
  h: '1000/1000/1010/1101/1001/1001/1001',
  e: '0000/0000/0110/1001/1111/1000/0111',
  f: '0011/0100/1110/0100/0100/0100/0100',
  u: '0000/0000/1001/1001/1001/1001/0111',
  シ: '01100000/00010001/11000001/00100010/00000100/00011000/11100000',
  Y: '10001/10001/01010/00100/00100/00100/00100',
  o: '0000/0000/0110/1001/1001/1001/0110',
  r: '0000/0000/1011/1100/1000/1000/1000',
  ' ': '00',
  A: '01110/10001/10001/11111/10001/10001/10001',
  I: '111/010/010/010/010/010/111',
  '-': '000/000/000/111',
  p: '0000/1110/1001/1001/1110/1000/1000',
  w: '00000/00000/10001/10001/10101/10101/01010',
  d: '0001/0001/0111/1001/1001/1001/0111',
  k: '1000/1000/1001/1010/1100/1010/1001',
  i: '1/0/1/1/1/1/1',
  t: '000/010/111/010/010/010/001',
  c: '0000/0000/0111/1000/1000/1000/0111',
  n: '0000/0000/1110/1001/1001/1001/1001',
};
const title = 'Shefuシ';
const subtitle = 'Your AI-powered kitchen';
const widthOf = (text) => Array.from(text).reduce((n, c) => n + letters[c].split('/')[0].length + 1, -1);

function drawIntro(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const css = getComputedStyle(canvas);
  const color = (name) => css.getPropertyValue('--' + name).trim();
  const palette = [color('cream'), color('butter'), color('clay')];
  const width = canvas.clientWidth,
    height = canvas.clientHeight;
  const density = Math.min(devicePixelRatio, 2);
  canvas.width = width * density;
  canvas.height = height * density;
  ctx.scale(density, density);
  const unit = Math.min(((width * 0.82) / widthOf(subtitle)) * 2, height / 21);
  const cells = [];
  function line(text, y, size) {
    let left = (width - widthOf(text) * size) / 2;
    for (const char of text) {
      const rows = letters[char].split('/');
      rows.forEach((row, j) =>
        Array.from(row).forEach((on, i) => {
          if (on === '1') cells.push({ x: left + i * size, y: y + j * size, size, hit: false });
        }),
      );
      left += (rows[0].length + 1) * size;
    }
  }
  line(title, height / 2 - unit * 7, unit);
  line(subtitle, height / 2 + unit * 3, unit / 2);

  // The two opposing sides track the same coordinate. Simulate at 60 Hz
  // so a high-refresh display doesn't accelerate the ball or paddles.
  const speed = Math.min(width, height) * 0.006;
  let x = width * 0.9,
    y = height * 0.1,
    vx = -speed,
    vy = speed;
  let px = width / 2,
    py = height / 2;
  const radius = unit / 2,
    half = 5 * unit;
  function tick() {
    x += vx;
    y += vy;
    const edge = unit + radius;
    if (x < edge || x > width - edge) vx = x < edge ? speed : -speed;
    if (y < edge || y > height - edge) vy = y < edge ? speed : -speed;
    px += (Math.min(width - half, Math.max(half, x)) - px) * 0.1;
    py += (Math.min(height - half, Math.max(half, y)) - py) * 0.1;
    for (const cell of cells) {
      const a = Math.abs(x - cell.x - cell.size / 2),
        b = Math.abs(y - cell.y - cell.size / 2);
      if (!cell.hit && Math.max(a, b) < radius + cell.size / 2) {
        cell.hit = true;
        if (a > b) vx = -vx;
        else vy = -vy;
        break;
      }
    }
  }
  let last = performance.now(),
    frame;
  function paint(now) {
    // Don't simulate time spent in a background tab.
    last = Math.max(last, now - 100);
    for (; last < now; last += 1000 / 60) tick();
    ctx.clearRect(0, 0, width, height);
    for (const cell of cells) {
      ctx.fillStyle = cell.hit ? palette[2] : cell.size === unit ? palette[0] : palette[1];
      ctx.fillRect(cell.x, cell.y, cell.size + 0.25, cell.size + 0.25);
    }
    ctx.fillStyle = palette[2];
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = palette[1];
    for (const side of [0, 1]) {
      ctx.fillRect((width - unit) * side, py - half, unit, 2 * half);
      ctx.fillRect(px - half, (height - unit) * side, 2 * half, unit);
    }
    frame = requestAnimationFrame(paint);
  }
  paint(last);
  return () => cancelAnimationFrame(frame);
}

const sessionKey = 'shefu.intro';
export default function BrandIntro() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => {
    try {
      return (
        !matchMedia('(prefers-reduced-motion: reduce)').matches && !sessionStorage.getItem(sessionKey)
      );
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (!visible) return;
    const finish = () => setVisible(false);
    const timer = setTimeout(finish, 1800);
    let stop;
    function start() {
      stop?.();
      stop = drawIntro(ref.current);
      if (!stop) finish();
    }
    try {
      sessionStorage.setItem(sessionKey, 'seen');
      start();
    } catch {
      finish();
    }
    window.addEventListener('resize', start);
    window.addEventListener('keydown', finish);
    window.addEventListener('pointerdown', finish);
    return () => {
      clearTimeout(timer);
      stop?.();
      window.removeEventListener('resize', start);
      window.removeEventListener('keydown', finish);
      window.removeEventListener('pointerdown', finish);
    };
  }, [visible]);
  return visible ? (
    <div className="brand-intro">
      <canvas ref={ref} aria-label={title + ' · ' + subtitle} />
    </div>
  ) : null;
}
