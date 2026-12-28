import { useId } from 'react';
import paradoxImage from '../art/paradox.webp';

const finishes = {
  shell: ['#83938d', '#2f474b', '#243137', '#131d22', '#5a5544', '#292e2d'],
  door: ['#304347', '#535853', '#565446', '#736147', '#3e4743', '#253737'],
  edge: ['#111616', '#7b8b85', '#ded6ae', '#474334', '#0b1318', '#95d5d8'],
  brass: ['#311c12', '#836041', '#f8bf79', '#ffe4a0', '#aa6c34', '#52311a', '#b69b6b'],
  face: ['#d7cba4', '#617375', '#283335', '#5c584a', '#16272a', '#081318'],
  rim: ['#f4dfaa', '#d99951', '#493321', '#b59262', '#ffcc7b'],
  tray: ['#020709', '#13262d', '#2f4244', '#182629'],
  paper: ['#f7eac3', '#d6c499', '#ab905e'],
};

function Finish({ id, name }) {
  const shades = finishes[name];
  const horizontal = name === 'brass';
  const vertical = name === 'face' || name === 'tray';
  return <linearGradient id={id} x1={vertical ? 0 : 1} x2="0" y2={horizontal ? 0 : 1}>
    {shades.map((color, i) => <stop key={i} offset={i / (shades.length - 1)} stopColor={color} />)}
  </linearGradient>;
}

export default function Safe({ mode = 'ready' }) {
  const prefix = useId().replace(/[^a-zA-Z0-9_-]/g, '') + '-vault-';
  const id = name => prefix + name;
  const paint = name => 'url(#' + id(name) + ')';
  const open = mode === 'open';
  const jammed = mode === 'jammed';
  const unlocked = open || jammed;
  const light = open ? '#54ffc1' : jammed ? '#ff3922' : '#ffc46c';
  const depth = open ? 1 : jammed ? .18 : 0;
  const screw = (x, y, size = 1) => (
    <use key={x + '-' + y} href={'#' + id('bolt')} transform={`translate(${x} ${y}) scale(${size})`} />
  );

  return <svg viewBox="0 0 440 250" className="safe-art" aria-hidden="true">
    <defs>
      {Object.keys(finishes).map(name => <Finish key={name} name={name} id={id(name)} />)}
      <radialGradient id={id('glow')}>
        <stop stopColor={light} stopOpacity=".93" />
        <stop offset=".34" stopColor={light} stopOpacity=".36" />
        <stop offset="1" stopColor={light} stopOpacity="0" />
      </radialGradient>
      <radialGradient id={id('shadow')}>
        <stop stopColor="#000509" stopOpacity=".98" />
        <stop offset="1" stopColor="#000509" stopOpacity="0" />
      </radialGradient>
      <filter id={id('patina')} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".31 .57" numOctaves="3" seed="41" />
        <feColorMatrix type="saturate" values="0" />
        <feComponentTransfer>
          <feFuncR type="linear" slope="2" intercept="-.7" />
          <feFuncG type="linear" slope="1.8" intercept="-.7" />
          <feFuncB type="linear" slope="1.6" intercept="-.7" />
        </feComponentTransfer>
      </filter>
      <pattern id={id('knurl')} width="4" height="4" patternUnits="userSpaceOnUse">
        <path d="M0 4 4 0M-1 1 1-1" stroke="#71888a" strokeOpacity=".35" />
      </pattern>
      <g id={id('bolt')}>
        <circle cy="1" r="5.6" fill="#05090a" stroke="#a39777" strokeWidth=".7" />
        <path d="M-5 0-2.5-4.3H2.5L5 0 2.5 4.3H-2.5Z" fill={paint('edge')} />
        <circle r="2.1" fill="#131619" stroke="#a19880" strokeWidth=".45" />
      </g>
      <g id={id('hinge')} stroke="#0a1013" strokeWidth="1.4">
        <rect x="-25" y="-8" width="36" height="26" rx="3" fill="#080b0b" opacity=".75" />
        <rect x="-7" y="-22" width="15" height="44" rx="3" fill={paint('brass')} />
        <rect x="-25" y="-11" width="35" height="22" rx="2" fill={paint('brass')} />
        <path d="M-24-10H7M-5-21H5M-6 12H7" stroke="#ffdc99" strokeWidth=".8" />
        <path d="M-8-10V10M-5-10V10" opacity=".65" />
        {screw(-17, 0, .66)}
      </g>
      <style>{`
        @media (prefers-reduced-motion: no-preference) {
          .safe-art .safe-slide { transition: transform .48s cubic-bezier(.27,.65,.25,1); }
          .safe-art .safe-bind { animation: safe-bind .44s .12s both; }
          @keyframes safe-bind {
            0%, 100% { transform: translateY(0); }
            36%, 65% { transform: translateY(2.5px); }
            48%, 77% { transform: translateY(-1px); }
          }
        }
      `}</style>
    </defs>

    {/* Корпус и утопленная дверца. Холодный свет слева, лампа над правой петлёй. */}
    <ellipse cx="220" cy="208" rx="217" ry="28" fill={paint('shadow')} />
    <path d="M43 22 58 5H382L397 22V204L389 212H51L43 204Z" fill={paint('shell')} stroke="#050d10" strokeWidth="3" />
    <path d="M45 22 59 6H381L395 22Z" fill={paint('edge')} />
    <rect x="45" y="17" width="350" height="188" rx="5" fill={paint('shell')} stroke={paint('edge')} strokeWidth="3" />
    <rect x="53" y="21" width="334" height="178" rx="3" fill="none" stroke="#121a1a" />
    <path d="M50 24V198M70 18H377" stroke="#99e0e0" opacity=".42" />
    <rect x="76" y="28" width="283" height="106" rx="4" fill="#080c0e" stroke={paint('edge')} strokeWidth="3" />
    <rect x="81" y="32" width="273" height="96" rx="2" fill={paint('door')} stroke="#0c1416" strokeWidth="2" />
    <path d="M82 127V33H353M87 36H347" stroke="#e9b873" fill="none" opacity=".67" />
    <path d="M84 126H352V35M86 123H348" stroke="#191d1b" fill="none" strokeWidth="2" />
    <rect x="51" y="21" width="338" height="178" filter={paint('patina')} opacity=".235" />
    <path d="M114 42 100 59M116 46 99 68M195 119l8-5m-4 9 18-11m74-75-16 4m34 79 15-3M86 187l26 4m217-1 23-5" stroke="#edc591" opacity=".39" strokeWidth=".8" />
    {[31, 79, 126, 190].map(y => screw(63, y))}
    {[31, 80, 126, 190].map(y => screw(377, y))}
    {[45, 114].map(y => screw(94, y, .7))}
    {[55, 105].map(y => <use key={y} href={'#' + id('hinge')} x="359" y={y} />)}

    {/* Маховик с шестью спицами и заглублённой ступицей. */}
    <g transform="translate(162 78)">
      <circle cx="-6" cy="7" r="37" fill="none" stroke="#090e10" strokeWidth="10" opacity=".6" />
      <circle cx="-4" cy="4" r="24" fill="#101315" stroke="#372a1f" strokeWidth="3" />
      <circle r="21" fill={paint('face')} stroke={paint('rim')} strokeWidth="2" />
      <circle r="16" fill="#101616" stroke="#03090a" strokeWidth="2" />
      <g className="safe-slide" style={{ transform: unlocked ? 'rotate(32deg)' : 'rotate(0deg)' }}>
        {[0, 60, 120, 180, 240, 300].map(angle => <g key={angle} transform={`rotate(${angle})`}>
          <rect x="-3.6" y="-38" width="7.2" height="37" rx="2" fill={paint('brass')} stroke="#161310" strokeWidth="1.6" />
          <rect x="-4.2" y="-34" width="8.4" height="5" fill={paint('brass')} stroke="#171617" />
        </g>)}
      </g>
      <circle r="37" fill="none" stroke="#0c1112" strokeWidth="11" />
      <circle r="37" fill="none" stroke={paint('rim')} strokeWidth="7.5" />
      <path d="M-36 11A38 38 0 0 1 27-27" fill="none" stroke="#fff1d2" strokeWidth="1.8" opacity=".75" />
      <circle r="13" fill={paint('rim')} stroke="#0d1315" strokeWidth="2" />
      <circle r="9" fill="#1e2221" stroke="#422811" />
      <circle r="6.8" fill={paint('rim')} />
      <path d="M-5 0H5" stroke="#3b291a" strokeWidth="2" transform={unlocked ? 'rotate(32)' : undefined} />
    </g>

    {/* Индекс и механический индикатор замка. */}
    <g transform="translate(229 48)">
      <rect x="-3" y="3" width="93" height="63" rx="5" fill="#090d0d" opacity=".72" />
      <rect width="91" height="62" rx="4" fill={paint('face')} stroke="#111516" strokeWidth="2" />
      <rect x="6" y="6" width="79" height="34" rx="2" fill="#071013" stroke="#918467" />
      <path d="M8 8H83L58 17 8 29Z" fill="#66b8be" opacity=".12" />
      <g transform="translate(21 24)" stroke={unlocked ? '#63f9cc' : '#ffbd63'} strokeWidth="2.2" fill="none">
        <path d={unlocked ? 'M5-3v-4a5 5 0 0 0-10 0' : 'M5-1v-5a5 5 0 0 0-10 0v5'} />
        <rect x="-7" y="-2" width="14" height="11" rx="1" />
        <path d="M0 1V6" />
      </g>
      <text x="36" y="29" fill="#f3d9ac" fontFamily="monospace" fontSize="15" fontWeight="bold">СФ-01</text>
      {screw(9, 51, .58)}{screw(82, 51, .58)}
      {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${21 + 5.2 * i} 46l-2 9`} stroke="#10191a" strokeWidth="3" />)}
    </g>

    {/* Горловина, направляющие и подсветка привода. */}
    <rect x="78" y="139" width="284" height="48" rx="5" fill="#030709" stroke={paint('edge')} strokeWidth="3" />
    <path d="M87 144H353L341 151H99Z" fill="#273236" />
    <rect x="102" y="144" width="236" height="2.5" fill={light} opacity={unlocked ? .9 : .2} />
    <ellipse cx="220" cy="147" rx="135" ry="9" fill={paint('glow')} opacity={unlocked ? .54 : .1} />
    <circle cx="63" cy="162" r="10" fill={paint('edge')} stroke="#0b1011" strokeWidth="2" />
    <circle cx="63" cy="162" r="7" fill={light} stroke="#200f08" strokeWidth="2" />
    <circle cx="63" cy="162" r="23" fill={paint('glow')} />
    <ellipse cx="62" cy="160" rx="3.5" ry="2" fill="#fff" opacity=".87" />

    <g transform="translate(220 149)">
      <g className="safe-slide" style={{ transform: `scaleY(${depth})` }}>
        <path d="M-131 0H131L165 65H-165Z" fill={paint('tray')} stroke="#03090c" strokeWidth="4" />
        <path d="M-115 3H115L140 63H-140Z" fill={paint('knurl')} />
        {[-1, 1].map(side => <g key={side} transform={`scale(${side} 1)`}>
          <path d="M119 1H131L165 65H146Z" fill={paint('edge')} stroke="#0a1112" strokeWidth="2" />
          <path d="M126 4 157 64" stroke="#d4cbad" strokeWidth="2" />
          <path d="M118 5 143 64" stroke="#0c1618" strokeWidth="3" />
        </g>)}
        {open && <>
          <g transform="translate(24 9) rotate(7 42 24)">
            <rect x="-3" y="5" width="86" height="49" rx="2" fill="#00080a" opacity=".85" />
            <rect width="86" height="49" rx="2" fill={paint('paper')} stroke="#7f6137" />
            <path d="M8 9H77M8 34H77M8 40H57M14 4V46" stroke="#9e684c" strokeWidth=".8" />
            <text x="20" y="28" fontFamily="monospace" fontWeight="bold" fontSize="17" fill="#33241a">№ 074</text>
            <circle cx="71" cy="38" r="7" fill="none" stroke="#993525" strokeWidth="1.7" opacity=".6" />
          </g>
          <ellipse cx="-40" cy="47" rx="92" ry="37" fill={paint('shadow')} />
          <image href={paradoxImage} width="186" height="138" transform="matrix(1 -.1 .16 .63 -136 -4)" />
        </>}
      </g>
      <g className={jammed ? 'safe-bind' : undefined}>
        <g className="safe-slide" style={{ transform: `translateY(${depth * 64}px) scaleX(${1 + depth * .23})` }}>
          <rect x="-135" width="270" height="32" rx="3" fill={paint('face')} stroke="#070e11" strokeWidth="2.5" />
          <path d="M-131 2H131M-127 29H125" stroke="#b6bea6" opacity=".66" />
          <rect x="-88" y="7" width="176" height="17" rx="4" fill="#060d10" stroke="#7f7e65" />
          <rect x="-80" y="10" width="160" height="9" rx="2" fill={paint('face')} stroke="#131615" />
          {[-1, 1].map(side => <g key={side} transform={`scale(${side} 1)`}>
            {screw(122, 16, .86)}
            <path d="M95 22l6-12m1 12 6-12m1 12 6-12" fill="none" stroke="#d69c51" strokeWidth="3.6" />
          </g>)}
        </g>
      </g>
    </g>
  </svg>;
}
