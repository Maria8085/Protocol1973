import { useId } from 'react';

const finishes = {
  case: ['#9caec0', '#526477', '#304156', '#263344', '#101a29'],
  edge: ['#253044', '#6c8191', '#263342', '#0b1321', '#4d6170', '#131d2b'],
  steel: ['#445469', '#bacfda', '#f0f5f2', '#9eb6c4', '#687e91', '#38495c', '#192739', '#506476'],
  brass: ['#79411e', '#e89a47', '#ffedb4', '#dc8c38', '#8e451b', '#4a2515', '#bb6b29'],
  face: ['#eef7fa', '#708899', '#d2e3e3', '#5b7083', '#303c4d'],
  latch: ['#fff0ae', '#ffb346', '#ef821f', '#d66412', '#923804'],
};

// Twelve teeth with a flat crown and a flared root.
const pinion = Array.from({ length: 12 }, (_, i) =>
  [[16, -11], [20.5, -7], [20.5, 7], [16, 11]].map(([r, offset]) => {
    const a = (i * 30 + offset) * Math.PI / 180;
    return [r * Math.cos(a), r * Math.sin(a)].map(n => n.toFixed(2)).join(',');
  }).join(' ')
).join(' ');

export default function Drive({ long = false, clips = 2, back = false, damaged = false }) {
  const prefix = useId();
  const id = name => prefix + '-' + name;
  const paint = name => 'url(#' + id(name) + ')';
  const w = long ? 164 : 112;
  const x = (200 - w) / 2;
  const shell = `M0 39 10 29H23L30 22H${w - 30}L${w - 23} 29H${w - 10}L${w} 39V95L${w - 11} 106H${w - 28}L${w - 34} 112H34L28 106H11L0 95Z`;

  function latch(right) {
    const broken = right && damaged;
    const outline = broken
      ? 'M15 49H-1L-5 56 1 61 -6 70 0 74 -3 83H15Z'
      : 'M15 49H-5L-9 45H-14V83L-10 87H-5L-2 83H15Z';
    return <g transform={right ? `translate(${w} 0) scale(-1 1)` : undefined}>
      <rect x="-1" y="43" width="21" height="49" rx="4" fill="#060d14" stroke="#718192" />
      <path d={outline} transform="translate(0 4)" fill="#67310e" stroke="#100f13" strokeWidth="2" />
      <path d={outline} fill={paint('latch')} stroke="#572907" strokeWidth="1.5" />
      <path d="M1 50H14M3 81H14" stroke="#ffce69" strokeWidth="2" />
      {broken ? <>
        <path d="m-4 56 5 5-6 9 5 4-2 7" fill="none" stroke="#ffda8a" strokeWidth="2" />
        <path d="M0 73 5 67 4 63 12 57 7 64 8 68Z" fill="#581e0b" />
      </> : <>
        <path d="M-13 81V46H-9L-5 50H0V83L-6 86H-9Z" fill="#ffb135" />
        <path d="M-12 80V47H-9" fill="none" stroke="#ffe494" strokeWidth="2" />
        <path d="M-8 55H10M-8 61H10M-8 67H10M-8 73H10" stroke="#9e480e" strokeWidth="3" />
        <path d="M-8 57H10M-8 63H10M-8 69H10M-8 75H10" stroke="#ffdd86" strokeWidth="1.3" />
      </>}
      <rect x="13" y="46" width="5" height="40" rx="2" fill={paint('steel')} stroke="#131d28" />
    </g>;
  }

  return <svg viewBox="0 0 200 140" className="drive-art" aria-hidden="true"
    xmlns="http://www.w3.org/2000/svg" strokeLinejoin="round">
    <defs>
      {Object.entries(finishes).map(([name, stops]) =>
        <linearGradient key={name} id={id(name)} x1="0" y1="0" x2={name === 'face' ? '.7' : '0'} y2="1">
          {stops.map((color, i) => <stop key={i} offset={i / (stops.length - 1)} stopColor={color} />)}
        </linearGradient>
      )}
      <radialGradient id={id('shadow')}>
        <stop stopColor="#020711" stopOpacity=".93" />
        <stop offset=".65" stopColor="#020711" stopOpacity=".55" />
        <stop offset="1" stopColor="#020711" stopOpacity="0" />
      </radialGradient>
      <g id={id('screw')}>
        <circle cy="1" r="4.3" fill="#080d16" stroke="#8193a1" strokeWidth=".7" />
        <circle r="3.25" fill={paint('face')} />
        <path d="m-2 -2 4 4m0-4-4 4" stroke="#1b2a37" strokeWidth="1.3" />
      </g>
    </defs>
    <ellipse cx="100" cy="117" rx={w / 2 + 17} ry="17" fill={paint('shadow')} />
    <g transform={`translate(${x} 0)`}>
      <path d={shell} transform="translate(0 8)" fill="#0c121d" stroke="#050b13" strokeWidth="3" />
      <path d={shell} transform="translate(0 5)" fill={paint('edge')} stroke="#111a24" strokeWidth="2" />
      <path d={shell} fill={paint('case')} stroke="#0a1422" strokeWidth="2" />
      <path d={`M2 40 11 31H24L31 24H${w - 31}L${w - 24} 31H${w - 11}L${w - 2} 40`}
        fill="none" stroke="#d7e6ea" strokeWidth="1.7" />
      <path d={`M1 93 12 104H29L35 110H${w - 35}L${w - 29} 104H${w - 12}L${w - 1} 93`}
        stroke="#536271" fill="none" strokeWidth="2" />
      <path d={`M34 28H${w - 34}`} stroke="#182431" strokeWidth="4" strokeDasharray="4 3" />
      {back ? <>
        <rect x="22" y="36" width={w - 44} height="60" rx="7" stroke="#71808b" fill="#091320" />
        <rect x="25" y="38" width={w - 50} height="54" rx="5" fill={paint('case')} stroke="#060e15" />
        <path d={`M29 43H${w - 29}M29 87H${w - 29}`} stroke="#abc2d0" strokeOpacity=".57" />
        {Array.from({ length: long ? 11 : 5 }, (_, i) =>
          <g key={i} transform={`translate(${w / 2 + (i - (long ? 5 : 2)) * 9} 65) skewX(-12)`}>
            <rect x="-3" y="-15" width="6" height="32" fill="#697989" rx="3" />
            <rect x="-3" y="-16" width="6" height="31" fill="#0a1520" rx="3" />
          </g>
        )}
        {clips >= 1 && latch(false)}
        {clips >= 2 && latch(true)}
      </> : <>
        <rect x="6" y="41" width={w - 13} height="49" rx="10" stroke="#a1b5b9" fill="#101825" />
        <path d={`M13 68V80Q13 95 27 95H${w / 2}`} stroke="#081220" strokeWidth="8" fill="none" />
        <path d={`M13 68V80Q13 95 27 95H${w / 2}`} stroke="#348fb7" strokeWidth="4" fill="none" />
        <rect x="5" y="47" width="19" height="30" rx="6" fill={paint('brass')} stroke="#161b26" strokeWidth="2" />
        <rect x="13" y="40" width={w - 46} height="44" rx="8" fill={paint('steel')} stroke="#0c1823" strokeWidth="2" />
        <rect x="18" y="39" width="7" height="46" rx="2" fill={paint('brass')} stroke="#523520" />
        <path d={`M27 44H${w - 49}M27 79H${w - 49}`} stroke="#ecf8ff" strokeOpacity=".45" />
        {Array.from({ length: long ? 10 : 4 }, (_, i) =>
          <rect key={i} x={31 + i * 8} y="52" width="4.5" height="16" rx="2.25"
            fill="#1d2c3b" stroke="#d8e9f1" strokeWidth=".8" />
        )}
        <g transform={`translate(${w - 27} 59)`}>
          <circle cy="5" r="26" fill="#0b121e" stroke="#111d2a" strokeWidth="2" />
          <circle r="26" fill={paint('edge')} stroke="#192430" strokeWidth="1.5" />
          <circle r="23" fill="#101724" stroke="#8ba1ac" strokeWidth="1.3" />
          <polygon points={pinion} fill="#744027" transform="translate(0 2.8)" />
          <polygon points={pinion} fill={paint('brass')} stroke="#ffd387" strokeWidth=".8" />
          <circle r="12" fill="#3c2c25" stroke="#7b461d" strokeWidth="2" />
          <circle r="9" fill={paint('face')} stroke="#fff1cd" />
          <rect x="-6" y="-8" width="12" height="10" rx="3" fill={paint('steel')} />
          <circle cy="-6" r="6.4" fill={paint('face')} stroke="#182636" />
          <path d="M-3 -8H3V-5A3 3 0 0 1 -3 -5Z" fill="#1b2634" />
        </g>
      </>}
      <g transform={`translate(${w / 2} 0)`}>
        <rect x="-21" y="96" width="42" height="14" rx="3" fill="#0a111c" stroke="#5d7484" />
        <path d="M-16 101H16" stroke="#76d9f9" strokeWidth="3" />
        <path d="M-15 106H16" stroke="#bc8246" strokeWidth="3" strokeDasharray="3 4" />
      </g>
      {[10, w - 10].map(sx => <g key={sx}>
        <use href={'#' + id('screw')} x={sx} y="37" />
        <use href={'#' + id('screw')} x={sx} y="96" />
      </g>)}
    </g>
  </svg>;
}
