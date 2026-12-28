import { memo } from 'react';

// The camera looks straight down. All coordinates measure the same 800 × 480 work surface.
const screws = [[237,63],[563,63],[237,430],[563,430],[288,89],[512,89],[288,304],[512,304]];
const shades = {
  steel:['#20303b','#788790','#c4ced0','#6c8088','#374754','#10181e'],
  edge:['#a6bbc2','#576971','#24323c','#162531','#0c151d'],
  housing:['#536773','#32424e','#243139','#15242b','#344851'],
  rim:['#131e22','#405567','#bcc8c1','#3d525c','#1d2b37'],
  vane:['#263b44','#a5b7b9','#71868b','#374c56','#19272d'],
  burnt:['#202426','#7d8074','#575e58','#363f3c','#171f22'],
  gold:['#73421f','#f4ac52','#ffda86','#b67539','#542d18'],
  cloth:['#121d24','#38505b','#637b7f','#334953','#192b34','#0f191e'],
  glove:['#151c21','#3f5055','#26343a','#172327'],
  pad:['#533921','#b48650','#e6b16a','#ac7745','#493120'],
};

function Definitions() {
  return <defs>
    {Object.entries(shades).map(([name,colors]) =>
      <linearGradient key={name} id={'cam-'+name} x2={['edge','housing'].includes(name) ? '20%' : '95%'}
        y2={['edge','housing'].includes(name) ? '100%' : '30%'}>
        {colors.map((color,i) => <stop key={color} offset={i/(colors.length-1)} stopColor={color} />)}
      </linearGradient>)}
    <radialGradient id="cam-light" cx="47%" cy="35%" r="67%">
      <stop stopColor="#518684"/><stop offset="1" stopColor="#162832"/>
    </radialGradient>
    <radialGradient id="cam-shade" r="67%">
      <stop offset=".48" stopColor="#020a10" stopOpacity="0"/><stop offset="1" stopColor="#010608" stopOpacity=".84"/>
    </radialGradient>
    {['#ff6a41','#56fca4'].map((color,i)=>
      <radialGradient id={'cam-led-'+i} key={color}>
        <stop stopColor="#fff" stopOpacity=".92"/><stop offset=".19" stopColor={color} stopOpacity=".78"/>
        <stop offset="1" stopColor={color} stopOpacity="0"/>
      </radialGradient>)}
    <pattern id="cam-mat" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M32 0H0V32" fill="none" stroke="#abd3c9" strokeOpacity=".25" strokeWidth="1.5"/>
      <path d="M12 16h8m-4-4v8" fill="none" stroke="#acd2ce" strokeOpacity=".19"/>
    </pattern>
    <pattern id="cam-vents" width="16" height="9" patternUnits="userSpaceOnUse">
      <rect x="1" y="1" width="12" height="5" rx="2" fill="#060d12" stroke="#77848a" strokeOpacity=".42"/>
    </pattern>
    <pattern id="cam-stripe" width="24" height="14" patternTransform="skewX(-35)" patternUnits="userSpaceOnUse">
      <path d="M0 0h12v14H0z" fill="#e1a34b"/>
    </pattern>
    <pattern id="cam-fins" width="7" height="200" patternUnits="userSpaceOnUse">
      <rect width="7" height="200" fill="#1a2328"/><path d="M2 0v200" stroke="#87999f" strokeWidth="2"/>
      <path d="M4 0v200" stroke="#475960"/>
    </pattern>
    <g id="cam-screw">
      <circle r="8" fill="#091217" stroke="#a2acaf" strokeOpacity=".5"/>
      <circle r="5.6" fill="url(#cam-steel)"/>
      <path d="M-4 0h8M0-4v8" stroke="#142431" strokeWidth="2" transform="rotate(35)"/>
    </g>
    <g id="cam-driver">
      <rect x="-7" y="-120" width="15" height="175" rx="4" fill="url(#cam-steel)"/>
      <rect x="-24" y="-5" width="48" height="132" rx="19" fill="url(#cam-glove)" stroke="#0f171c" strokeWidth="3"/>
      <rect x="-25" y="-3" width="50" height="14" rx="6" fill="url(#cam-gold)"/>
      <rect x="-10" y="20" width="16" height="85" rx="8" fill="url(#cam-gold)"/>
    </g>
    <g id="cam-shell">
      <path d="M-101-114H101L114-101V95L101 108H-101L-114 95V-101Z" stroke="#071018" strokeWidth="5" fill="#0c1419"/>
      <path d="M-101-120H101L114-107V89L101 102H-101L-114 89V-107Z" stroke="url(#cam-rim)" strokeWidth="4" fill="url(#cam-housing)"/>
      <circle cy="-9" r="105" fill="#071013" stroke="#030b0f" strokeWidth="3"/>
      <circle cy="-9" r="102" fill="none" stroke="url(#cam-edge)" strokeWidth="5"/>
      {[-1,1].flatMap(x=>[-1,1].map(y=><use key={x+','+y} href="#cam-screw" x={x*96} y={y*94-9}/>))}
      <path d="M-72 94v18H72V94" stroke="#071017" strokeWidth="13" fill="none"/>
      <path d="M-72 91v17H72V91" stroke="url(#cam-steel)" strokeWidth="9" fill="none"/>
      <rect x="-56" y="99" width="112" height="17" rx="5" fill="url(#cam-edge)" stroke="#0d1318" strokeWidth="3"/>
      <rect x="-49" y="104" width="98" height="6" fill="url(#cam-stripe)"/>
    </g>
    {['burnt','vane'].map(name=><g key={name} id={'cam-'+name+'s'}>
      {Array.from({length:9},(_,i)=><path key={i} transform={'rotate('+40*i+')'}
        d="M-5-21Q-38-44-31-85Q-11-97 17-92Q-6-65 11-27L6-18Z"
        fill={'url(#cam-'+name+')'} stroke="#cbdbd7" strokeOpacity=".3" strokeWidth="1.4"/>)}
      <circle r="32" fill="url(#cam-rim)" stroke="#0c161b" strokeWidth="3"/>
      <circle r="27" fill="#18252d"/>
      <circle r="23" fill="none" stroke={name==='burnt'?'#ff8b4e':'#8de1dd'} strokeWidth="3"/>
      <path d="M-12 8L0-12 12 8M-5 8H5" fill="none" stroke="#b8c2c0" strokeWidth="4"/>
    </g>)}
  </defs>;
}

const Bench = memo(function Bench({ includeDefs }) {
  return <>
    {includeDefs && <Definitions/>}
    <rect width="800" height="480" fill="url(#cam-light)"/>
    <rect width="800" height="480" fill="url(#cam-mat)"/>
    <g fill="none" strokeLinecap="round">
      {['#12191e','#b7552c','#132022','#15262a'].map((wire,i)=>
        <g key={wire} transform={'translate(0 '+(i*14)+')'}>
          <path d="M-30 47C120 3 62 114 229 95" stroke="#111a1e" strokeWidth="18"/>
          <path d="M-30 47C120 3 62 114 229 95" stroke={wire} strokeWidth="13"/>
          <path d="M-30 43C120-1 62 110 229 91" stroke="#ccd7d3" strokeOpacity=".22" strokeWidth="3"/>
        </g>)}
      <path d="M470 48C490-12 638 68 616-40M497 48C546 6 645 100 673-34" stroke="#111d20" strokeWidth="18"/>
      <path d="M470 44C490-16 638 64 616-44M497 44C546 2 645 96 673-38" stroke="#5b7174" strokeWidth="4"/>
    </g>
    <use href="#cam-driver" transform="translate(113 399) rotate(63)"/>
    <use href="#cam-screw" x="170" y="429"/><use href="#cam-screw" x="185" y="398"/>
    <g transform="translate(581 23) rotate(10)">
      <rect width="254" height="81" rx="9" fill="url(#cam-edge)" stroke="#021014" strokeWidth="3"/>
      <rect x="8" y="10" width="228" height="59" rx="6" fill="#112129"/>
      {Array.from({length:10},(_,i)=><g key={i} transform={'translate('+(24+i*22)+' 16)'}>
        <rect width="13" height="41" rx="2" fill="url(#cam-steel)"/><rect x="3" y="-3" width="7" height="10" fill="#7e8d8e"/>
        <rect width="13" y="24" height="8" fill={i<4?'#bc7940':'#3e8891'}/>
      </g>)}
    </g>
    <g transform="translate(697 424) rotate(-17)">
      <rect x="-77" y="-37" width="191" height="118" fill="#bcb8a1" stroke="#675f49" strokeWidth="2"/>
      <path d="M-62-23H94M-62-12H73M-62 0H91M-62 12H76M-62 24H95M-62 36H66" stroke="#676759" strokeWidth="3"/>
      <path d="M-67 29L80-31" stroke="#232c30" strokeWidth="13"/><path d="M-69 27L78-33" stroke="#6b8281" strokeWidth="4"/>
    </g>
    <rect x="210" y="54" width="395" height="417" rx="25" fill="#00080a" opacity=".58"/>
    <rect x="213" y="41" width="374" height="419" rx="19" fill="#111e24" stroke="#071014" strokeWidth="6"/>
    <rect x="214" y="36" width="372" height="411" rx="17" fill="url(#cam-housing)" stroke="url(#cam-edge)" strokeWidth="6"/>
    <rect x="255" y="46" width="290" height="12" rx="3" fill="url(#cam-stripe)"/>
    <rect x="271" y="64" width="258" height="268" rx="14" fill="#08161b" stroke="#6d8288" strokeWidth="3"/>
    {[228,537].map(x=><g key={x} transform={'translate('+x+' 0)'}>
      <rect y="91" width="34" height="236" rx="6" fill="#23363c" stroke="#0f2125" strokeWidth="3"/>
      <rect x="2" y="95" width="30" height="227" fill="url(#cam-vents)"/>
    </g>)}
    <rect x="285" y="84" width="230" height="215" fill="#0e3c3a"/>
    {Array.from({length:12},(_,i)=><path key={i} d={'M'+(310+i*16)+' 283v-16l15-18V118l-15-16V82'} fill="none" stroke="#b67a49" strokeWidth="5"/>)}
    <rect x="309" y="109" width="180" height="151" fill="url(#cam-fins)" stroke="#060d0f" strokeWidth="8"/>
    <rect x="343" y="71" width="113" height="20" fill="#080f11" stroke="#988a69" strokeWidth="3"/>
    {Array.from({length:12},(_,i)=><rect key={i} x={351+i*8.6} y="76" width="5" height="10" fill="#f3bd72"/>)}
    <rect x="295" y="93" width="210" height="218" fill="url(#cam-shade)"/>
    {screws.map(([x,y])=><use key={x+','+y} href="#cam-screw" x={x} y={y}/>)}
    <rect x="230" y="344" width="340" height="70" rx="9" fill="#111d22" stroke="#586971" strokeWidth="2"/>
    <rect x="242" y="354" width="174" height="50" rx="5" fill="#050e14" stroke="#3b4b50" strokeWidth="3"/>
    <circle cx="516" cy="379" r="32" fill="url(#cam-steel)" stroke="#050e14" strokeWidth="4"/>
  </>;
});

// The hand is drawn around the pull handle. Its local origin is the centre of the grip.
const Glove = memo(function Glove({ right, point }) {
  // Dorsal view. The index is the finger next to the thumb.
  return <g>
    <g transform={right ? 'scale(-1 1)' : undefined}>
      <path d="M-46 88Q-71 103-72 141L-103 340H101L55 120Q52 99 45 85Z"
        fill="url(#cam-cloth)" stroke="#111a20" strokeWidth="5"/>
      <path d="M-57 118L-33 106 5 125 40 122M-53 169L-17 153 38 160M-69 204L-46 194 40 207M56 178L34 188" fill="none" stroke="#1b2b35" strokeWidth="9" strokeLinejoin="round"/>
      <path d="M-56 127L-33 117 5 135M-53 178L-17 163 38 170M-70 214L-46 203 40 215" fill="none" stroke="#7d9291" strokeWidth="3" opacity=".7"/>
      <path d="M-50 129L-73 339M42 130L73 338" fill="none" stroke="#bdc6b6" opacity=".55" strokeDasharray="5 6" strokeWidth="2"/>
      <path d="M-44 97Q-46 82-57 61L-60 23Q-58 4-41-1L26-5Q43-3 47 29L45 64 36 96Z"
        fill="url(#cam-glove)" stroke="#0a141b" strokeWidth="4"/>
      <path d="M35 28Q50 27 53 14Q56 4 66 8Q79 13 71 33L60 57Q54 69 37 81L21 48Z"
        fill="url(#cam-glove)" stroke="#0b151a" strokeWidth="3" transform={point ? 'translate(-8 4)' : ''}/>
      <path d="M41 39Q54 32 59 20L69 25Q60 51 41 63" fill="url(#cam-pad)" transform={point ? 'translate(-8 4)' : ''}/>
      <path d="M-50 26L26 24 33 51Q24 77 9 86L-26 80Q-45 63-50 26Z"
        fill="none" stroke="#85908c" strokeWidth="2" strokeDasharray="4 3"/>
      <path d="M-54 18Q-51-3 19 2L38 17 30 40Q-11 34-51 42Z" fill="url(#cam-pad)" stroke="#0d181b" strokeWidth="3"/>
      <path d="M-45 34L-40 20H28L30 31" fill="none" stroke="#493321" strokeWidth="4" strokeDasharray="6 4"/>
      {[-51,-28,-4,20].map((x,i) => {
        const y = point && i===3 ? -71 : [2,-8,-11,-7][i];
        const w=i===0?20:24;
        return <g key={x} transform={'translate('+x+' 0) rotate('+[-13,-6,1,6][i]+')'}>
          <rect x={-w/2} y={y} width={w} height={26-y} rx={w/2} fill="url(#cam-glove)" stroke="#10181b" strokeWidth="3"/>
          <rect x={-w/2+3} y={y+4} width={w-6} height="12" rx="5" fill="#9d764d"/>
          {y < -30 && <path d="M-7-40H7M-7-35H7M-7-16H7M-7-11H7" stroke="#738483" strokeWidth="2"/>}
          <path d="M-6 14H6" stroke="#839290" strokeWidth="2.5"/>
        </g>;
      })}
      <path d="M-33 58Q-13 51 16 53M-31 63Q-9 58 13 60M-26 69L6 66" fill="none" stroke="#536468" strokeWidth="2"/>
      <rect x="-52" y="82" width="103" height="32" rx="9" fill="#182329" stroke="#0c1416" strokeWidth="4"/>
      {Array.from({ length: 14 },(_,i)=><path key={i} d={'M'+(i*7-46)+' 87v22'} stroke="#394a4e" strokeWidth="3"/>)}
      <rect x="-37" y="86" width="73" height="22" rx="4" fill="url(#cam-pad)"/>
      <path d="M-30 98H29" stroke="#412d22" strokeDasharray="3 4" strokeWidth="2"/>
    </g>
    <g transform="translate(-2 135) rotate(-2)">
      <rect x="-49" y="-22" width="98" height="44" rx="4" fill="#161f26" stroke="#778480" strokeWidth="3"/>
      <rect x="-45" y="-18" width="90" height="36" rx="2" fill="#eee7c9"/>
      <path d="M-42-15H42V15H-42Z" fill="none" stroke="#968c74" strokeDasharray="4 3"/>
      <text y="12" textAnchor="middle" fill="#16292f" fontFamily="Consolas,monospace" fontSize="36" letterSpacing="3" fontWeight="bold">001</text>
    </g>
  </g>;
});

function Fan({ old, angle, lift }) {
  return <>
    <path d="M-106-118H105L116-104V105L102 117H-107L-118 107V-103Z"
      transform={'translate('+(5+lift*9)+' '+(6+lift*20)+')'} fill="#02090d" opacity=".62"/>
    <use href="#cam-shell"/>
    <circle cy="-9" r="95" fill="none" stroke={old?'#e9844a':'#93d7d4'} strokeWidth="4"/>
    <use href={old?'#cam-burnts':'#cam-vanes'} transform={'translate(0 -9) rotate('+angle+')'}/>
    {old && <path d="M-68-61L-35-42M-60-63L-42-53M46 41L67 66M-86 11L-66 16"
      stroke="#d7c6a9" strokeOpacity=".44" strokeWidth="2"/>}
  </>;
}

function Display({ running, pressure, passed }) {
  const color=running?'#6efbc4':'#ff845d';
  return <g>
    <text x="329" y="388" textAnchor="middle" fill={color} fontSize={running ? 27:29} fontWeight="bold" fontFamily="Consolas,monospace">
      {passed?'ИСПРАВЕН':running?'РАБОТА':'ПЕРЕГРЕВ'}
    </text>
    {[360,379,398].map((y,i)=><g key={i}>
      <circle cx="451" cy={y} r="8" fill="#0b121a" stroke="#485e62" strokeWidth="3"/>
      {(running ? i===2 : !i) && <>
        <circle cx="451" cy={y} r="7" fill={color}/>
        <circle cx="451" cy={y} r="33" fill={running?'url(#cam-led-1)':'url(#cam-led-0)'}/>
      </>}
    </g>)}
    <circle cx="516" cy="379" r="25" fill="#0a1a1e"/>
    <g transform={'translate(516 '+(375+pressure*5)+')'}>
      <circle r="23" fill={running ? '#51ebaf':'#18604e'} stroke="#0d272c" strokeWidth="3"/>
      <path d="M-7-9a12 12 0 1 0 14 0M0-15V-2" stroke={running ? '#104033':'#92d0c4'} strokeWidth="4" strokeLinecap="round" fill="none"/>
    </g>
  </g>;
}

function Module({ frame, old }) {
  // The hand and handle stay in one coordinate system throughout the lift.
  const side = old ? -1 : 1;
  const outside = old ? frame.removal : 1-frame.insertion;
  const lift = old ? frame.oldLift : frame.newLift;
  const reach = old ? frame.leftReach : frame.rightReach;
  const move = old ? 0 : frame.toSwitch;
  const x = 400 + side*289*outside;
  const y = 201 + 32*outside - 28*lift;
  const angle = side*(-9*outside+5*lift);
  const scale = 1 - .16*outside + .09*lift;
  const handX = (1-reach)*side*95 + 141*move;
  const handY = 103 + (1-reach)*260 + 139*move + 6*frame.pressure;
  const point=move>.25;
  return <g transform={'translate('+x+' '+y+') rotate('+angle+') scale('+scale+')'}>
    <Fan old={old} angle={old ? -17 : frame.angle} lift={lift}/>
    {reach>0 && <g transform={'translate('+handX+' '+handY+') rotate('+(side*(1-reach)*24)+')'}>
      <path d="M-50 30Q-45-14 40 14L67 76 74 280H-65Z" fill="#030609" opacity=".49"/>
      <Glove right={!old} point={point}/>
    </g>}
  </g>;
}

export default function RepairScene({ frame, viewBox = '0 0 800 480', includeDefs = true }) {
  return <svg className="repair-scene" viewBox={viewBox} xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <Bench includeDefs={includeDefs}/>
    <Display running={frame.running} passed={frame.passed} pressure={frame.pressure}/>
    <Module frame={frame} old/>
    <Module frame={frame} />
    <rect width="800" height="480" fill="url(#cam-shade)"/>
    <path d="M18 77V56H39M761 56H782V77M18 435V456H39M761 456H782V435"
      fill="none" stroke="#d3efdf" strokeOpacity=".64" strokeWidth="3"/>
  </svg>;
}
