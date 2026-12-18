import './mascot.css';

function GroceryBag({ right }) {
  return (
    <g transform={right ? 'translate(234 0) scale(-1 1)' : 'translate(6 0)'}>
      <g className={right ? 'grocery-bag right-bag' : 'grocery-bag'}>
        <path d="M10 72h62l-4 54H16Z" fill="#ab602b" />
        <g transform="rotate(-12 25 62)">
          <path d="M15 91V36c0-18 22-18 22 0v55" fill="#f6b653" />
          <path d="m16 39 9 4m-9 9 9 4m-9 9 9 4" stroke="#aa532a" strokeWidth="4" />
        </g>
        <path
          d="M40 83C32 71 17 52 32 51c-3-17 18-23 20-4 12-14 24 1 12 14 13 9-10 15-12 22Z"
          fill="#89ad57"
        />
        <path d="m46 48 4 30-12-16m12 5 9-13" fill="none" stroke="#48693d" />
        <circle cx="31" cy="71" r="14" fill={right ? '#ffbe43' : '#ed6851'} />
        <path d="M31 60q-12 2-10-9 11 0 10 9" fill="#54763a" />
        <path d="M10 72l10 4 9-4 9 4 9-4 9 4 9-4 7 2-4 56H16Z" fill="#e6aa5e" />
        <path d="m17 82 4 42h8" stroke="#ffd599" strokeWidth="5" fill="none" />
        <path d="M28 85c0 22 25 22 25 0" stroke="#865834" strokeWidth="4" fill="none" />
        <path d="M67 105c-15-7-9-20-3-18-1-8 9-10 16 1l-3 13Z" fill="#fff5dc" />
      </g>
    </g>
  );
}

function Pot() {
  return (
    <>
      <ellipse cx="123" cy="160" rx="89" ry="7" stroke="none" fill="#294634" opacity=".15" />
      <path d="M128 104q2-26 32-21l26 15-8 17-22-6" fill="#fff8df" />
      <g className="stir">
        <path d="m133 133 62-66c6-7 16 1 9 9l-62 62" fill="#cc8649" />
        <path d="M164 99c-7-5-4-16 5-15 2-12 22-7 21 7 0 11-12 20-23 12Z" fill="#fff3d7" />
        <path d="m165 97 5 2" stroke="#cd9268" />
      </g>
      <path d="M52 118H35c-8 0-8 11 0 11h19m131-11h17c8 0 8 11 0 11h-17" fill="#5e795a" />
      <path d="M46 112h146l-7 28q-3 18-22 18H75q-19 0-23-18Z" fill="#43654f" />
      <path d="M57 122q6 26 16 26" stroke="#8ea483" strokeWidth="5" fill="none" />
      <rect x="42" y="106" width="154" height="12" rx="6" fill="#92ac85" />
      <path d="M57 108h65" stroke="#fff6db" strokeWidth="3" />
      <g stroke="#fffef6" strokeWidth="5" fill="none">
        {[0, 1, 2].map((i) => (
          <path
            key={i}
            className="steam"
            style={{ animationDelay: i * -0.55 + 's' }}
            d={'M' + (90 + 26 * i) + ' 107q8-8 1-16t2-14'}
          />
        ))}
      </g>
      <path d="M47 105c-8 5-11-7-6-12 8-10 27-6 26 6 6 11-9 17-16 8Z" fill="#fff5dc" />
    </>
  );
}

// The leaf sprout and round red cheeks echo the tomato on the wordmark.
export default function Mascot({ chef = false }) {
  return (
    <svg
      className={'mascot ' + (chef ? 'is-cooking' : 'is-shopping')}
      viewBox={chef ? '0 0 240 170' : '0 0 240 132'}
      fill="none"
      stroke="#352a20"
      strokeWidth="3.5"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden
    >
      <path fill="#fff5dc" d="M57 129q10-49 63-49t63 49" />
      <path fill="#5a7954" d="M86 127v-24l35 4 32-4v24" />
      <g className="tomato">
        <path d="M120 33C62 12 39 75 81 101c17 11 60 11 78 0 42-26 19-89-39-68Z" fill="#ea6748" />
        <path d="M78 55q4-10 14-11" stroke="#ffb780" strokeWidth="6" />
        <ellipse cx="87" cy="82" rx="8" ry="5" stroke="none" fill="#ffac83" />
        <ellipse cx="153" cy="82" rx="8" ry="5" stroke="none" fill="#ffac83" />
        <g fill="#352a20" className="mascot-eyes">
          <ellipse cx="98" cy="71" rx="3" ry="5" />
          <ellipse cx="142" cy="71" rx="3" ry="5" />
        </g>
        <path d="M111 79q9 12 18 0" strokeWidth="4" />
        {chef ? (
          <g transform="rotate(-9 120 36)" fill="#fff9e6">
            <path d="M87 38C63 24 84 3 100 14c7-17 37-15 40 1 23-12 35 16 13 24v11q-31-9-66 0Z" />
            <path d="m107 28 1 8m22-8-2 8M89 39q32-9 63 0" stroke="#c8ad84" />
          </g>
        ) : (
          <g fill="#739753">
            <path d="M119 36Q93 37 93 9q24 1 26 27M120 34q-4-27 29-29 0 26-29 29" />
            <path d="M120 31q-21-8-32 4l20 2-5 11 17-9 16 9-4-11 18-2q-16-11-30-4Z" />
          </g>
        )}
      </g>
      {chef ? (
        <Pot />
      ) : (
        <>
          <GroceryBag />
          <GroceryBag right />
        </>
      )}
    </svg>
  );
}
