// Badge illustrations, premium pass. Each takes a unique id prefix so its gradients never clash.
// Style: solid volumes with gradients lit from the upper left, an outline in the object's own
// darker colour, soft highlights as shapes (not thin lines), and a soft contact shadow.
const LG=(id,stops,x1=0,y1=0,x2=0,y2=1)=>`<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o,c,a=1])=>`<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
const RG=(id,stops,cx=.5,cy=.5,r=.5,fx,fy)=>`<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${fx!=null?` fx="${fx}" fy="${fy}"`:''}>${stops.map(([o,c,a=1])=>`<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('')}</radialGradient>`;
const CS=(u,cx,cy,rx,ry=4)=>`<defs>${RG(u+'cs',[[0,'#000',.42],[1,'#000',0]])}</defs><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${u}cs)"/>`;
const ln=(c,w=1.8)=>`stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const spark=(x,y,r,f='#fff')=>`<path d="M${x} ${y-r}C${x+r*.18} ${y-r*.18} ${x+r*.18} ${y-r*.18} ${x+r} ${y}C${x+r*.18} ${y+r*.18} ${x+r*.18} ${y+r*.18} ${x} ${y+r}C${x-r*.18} ${y+r*.18} ${x-r*.18} ${y+r*.18} ${x-r} ${y}C${x-r*.18} ${y-r*.18} ${x-r*.18} ${y-r*.18} ${x} ${y-r}z" fill="${f}"/>`;
const gloss=(d,o=.55)=>`<path d="${d}" fill="#fff" opacity="${o}"/>`;
const dkI=(h,f)=>'#'+[1,3,5].map(i=>Math.round(parseInt(h.substr(i,2),16)*f).toString(16).padStart(2,'0')).join('');
const GOLD=[[0,'#FFF3B0'],[.35,'#FFD84A'],[.75,'#F5A623'],[1,'#C8740B']], GOLD_O='#9A5A07';
const STEEL=[[0,'#FFFFFF'],[.4,'#DCE3EC'],[1,'#8D99AA']], STEEL_O='#5C6778';

const ILL={
 first_rep:u=>{const n=16,R1=21,R2=18;const sc=Array.from({length:n*2},(_,i)=>{const a=i/(n*2)*Math.PI*2-Math.PI/2,r=i%2?R2:R1;return `${(50+r*Math.cos(a)).toFixed(2)},${(42+r*Math.sin(a)).toFixed(2)}`}).join(' ');
  return `<defs>${LG(u+'g',GOLD,0,0,.6,1)}${LG(u+'g2',[[0,'#FFE680'],[1,'#F7B731']],0,0,0,1)}${LG(u+'rb',[[0,'#5B9BFF'],[1,'#1E56C7']])}</defs>${CS(u,50,79,15,3.4)}
  <path d="M40 54l-7 24 8-3 5 7 4-24z" fill="url(#${u}rb)" ${ln('#123B8A')}/><path d="M60 54l7 24-8-3-5 7-4-24z" fill="url(#${u}rb)" ${ln('#123B8A')}/><path d="M53 58l-3 18" stroke="#8FBCFF" stroke-width="2" opacity=".6"/>
  <polygon points="${sc}" fill="url(#${u}g)" stroke="${GOLD_O}" stroke-width="1.8" stroke-linejoin="round"/>
  <circle cx="50" cy="42" r="13.5" fill="url(#${u}g2)" stroke="${GOLD_O}" stroke-width="1.4"/><circle cx="50" cy="42" r="11" fill="none" stroke="#fff" stroke-width="1" opacity=".55"/>
  <path d="M51.8 33.5v16.5h-4.4V38.8l-3 1.6-1.6-3.6 5.6-3.3z" fill="#B8690A"/><path d="M51.8 33.5v16.5h-4.4V38.8l-3 1.6-1.6-3.6 5.6-3.3z" fill="#E08A12" transform="translate(-.6 -.8)"/>
  ${gloss('M38 36c2-6 8-9 14-8-6 1-10 5-12 11z',.7)}`;},
 in_the_game:u=>`<defs>${LG(u+'t',[[0,'#FFE680'],[.6,'#FFC93C'],[1,'#F29D12']],0,0,.4,1)}</defs>${CS(u,50,76,22,3.6)}<g transform="rotate(-10 50 50)">
  <path d="M24 34h52a5 5 0 005 5v6a6 6 0 000 12v6a5 5 0 00-5 5H24a5 5 0 00-5-5v-6a6 6 0 000-12v-6a5 5 0 005-5z" fill="url(#${u}t)" ${ln(GOLD_O,2)}/>
  <path d="M26 40h48v28H26z" fill="none" stroke="#fff" stroke-width="1.2" opacity=".55" stroke-dasharray="0" rx="3"/>
  ${[0,1,2,3,4,5].map(i=>`<circle cx="62" cy="${39+i*5.6}" r="1.3" fill="${GOLD_O}" opacity=".75"/>`).join('')}
  <path d="M40 43l2.6 5.4 6 .8-4.4 4.2 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.4-4.2 6-.8z" fill="#fff" stroke="${GOLD_O}" stroke-width="1.2" stroke-linejoin="round"/>
  <rect x="67" y="45" width="7" height="14" rx="2" fill="#E08A12" opacity=".5"/>
  ${gloss('M24 36h46c-14 2-30 2-46 6z',.55)}</g>`,
 got_em:u=>`<defs>${LG(u+'w',[[0,'#fff',0],[1,'#fff',.55]],0,0,1,0)}${LG(u+'p',[[0,'#FFFFFF'],[1,'#D9E1EC']],0,0,1,1)}${LG(u+'p2',[[0,'#C7D1DE'],[1,'#9AA7B8']],0,0,1,1)}</defs>
  <path d="M12 60c10-2 18-4 26-8l2 5c-8 4-18 6-28 6z" fill="url(#${u}w)"/><path d="M16 70c8-2 14-4 20-7l2 4c-6 3-14 5-22 5z" fill="url(#${u}w)" opacity=".7"/>${CS(u,58,78,17,3.4)}
  <path d="M28 56L82 26 60 74z" fill="url(#${u}p)" ${ln('#7D8A9C')}/><path d="M48 58L82 26 60 74z" fill="url(#${u}p2)" ${ln('#7D8A9C')}/><path d="M48 58l6 18 6-10z" fill="#8392A6" ${ln('#5C6778',1.4)}/>
  ${gloss('M32 55L76 30 40 54z',.85)}`,
 squad_up:u=>`<g transform="translate(50 50) scale(.84) translate(-54 -50)"><defs>${LG(u+'m',[[0,'#FF8A8E'],[.5,'#FF5A5F'],[1,'#C9303A']],0,0,.3,1)}${LG(u+'b',[[0,'#FFFFFF'],[1,'#E6EBF2']],0,0,1,0)}</defs>${CS(u,50,78,22,3.6)}
  <path d="M30 56h7l4 16c.4 2-1 3-3 3h-3c-2 0-3-1-3.4-3z" fill="#A82730" ${ln('#7A1A22')}/>
  <path d="M22 44h12l30-16v44L34 56H22a5 5 0 01-5-5v-2a5 5 0 015-5z" fill="url(#${u}m)" ${ln('#8E1E27',2)}/>
  <ellipse cx="66" cy="50" rx="6" ry="22.5" fill="url(#${u}b)" ${ln('#8E99A8')}/><ellipse cx="66.5" cy="50" rx="3" ry="15" fill="#C8D0DB"/>
  <path d="M77 40a12 12 0 010 20" fill="none" ${ln('#fff',4)}/><path d="M83 34a20 20 0 010 32" fill="none" ${ln('#fff',4)} opacity=".7"/>
  ${gloss('M22 46h12l26-14c-8 6-18 10-26 14H20z',.5)}</g>`,
 pushup_power:u=>`<defs>${LG(u+'k',[[0,'#5D6880'],[.5,'#353D50'],[1,'#1C2130']],0,0,.4,1)}${LG(u+'g',GOLD,0,0,0,1)}</defs>${CS(u,50,80,22,3.6)}
  <path d="M37 42V33a13 13 0 0126 0v9" fill="none" stroke="#141823" stroke-width="12" stroke-linecap="round"/><path d="M37 42V33a13 13 0 0126 0v9" fill="none" stroke="url(#${u}k)" stroke-width="8" stroke-linecap="round"/>
  <path d="M40 31a10 10 0 017-7" fill="none" stroke="#9AA6BE" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M50 37c15 0 25 11 25 23 0 7-2.5 12-6 16H31c-3.5-4-6-9-6-16 0-12 10-23 25-23z" fill="url(#${u}k)" stroke="#141823" stroke-width="2" stroke-linejoin="round"/>
  <rect x="31" y="73" width="38" height="5" rx="2.5" fill="#141823"/>
  ${gloss('M30 56c2-10 9-15 17-16-7 3-12 9-13 17z',.28)}
  <rect x="40" y="52" width="20" height="13" rx="4" fill="url(#${u}g)" stroke="${GOLD_O}" stroke-width="1.4"/><text x="50" y="61.6" text-anchor="middle" font-family="Archivo Black" font-size="8" fill="#8A4F05">KG</text>`,
 leg_day:u=>{const plate=(x,h)=>`<rect x="${x-4.5}" y="${50-h/2}" width="9" height="${h}" rx="3.2" fill="url(#${u}pl)" ${ln('#8E1E27')}/><rect x="${x-2.6}" y="${52-h/2}" width="2.2" height="${h-6}" rx="1.1" fill="#fff" opacity=".5"/>`;
  return `<defs>${LG(u+'pl',[[0,'#FF7A7E'],[.5,'#FF4D55'],[1,'#B9232D']],0,0,1,0)}${LG(u+'bar',STEEL)}</defs>${CS(u,50,74,30,3.4)}
  <rect x="14" y="46.5" width="72" height="7" rx="3.5" fill="url(#${u}bar)" ${ln(STEEL_O,1.4)}/>
  ${plate(22,26)}${plate(31,36)}${plate(69,36)}${plate(78,26)}
  <rect x="38" y="45" width="5" height="10" rx="1.6" fill="#C5CEDA" ${ln(STEEL_O,1.2)}/><rect x="57" y="45" width="5" height="10" rx="1.6" fill="#C5CEDA" ${ln(STEEL_O,1.2)}/>`;},
 iron_plank:u=>`<defs>${LG(u+'c',[[0,'#FF8A8E'],[.55,'#FF4D55'],[1,'#B9232D']],0,0,.4,1)}${RG(u+'d',[[0,'#FFFFFF'],[1,'#E3E9F1']],.4,.35,.7)}${LG(u+'s',STEEL)}</defs>${CS(u,50,80,18,3.4)}
  <rect x="45" y="17" width="10" height="7" rx="2.4" fill="url(#${u}s)" ${ln(STEEL_O,1.4)}/><rect x="47.6" y="23" width="4.8" height="6" fill="#AEB8C6"/>
  <rect x="64" y="25" width="7" height="5" rx="2" fill="url(#${u}s)" ${ln(STEEL_O,1.2)} transform="rotate(40 67 27)"/>
  <circle cx="50" cy="53" r="23" fill="url(#${u}c)" ${ln('#8E1E27',2)}/><circle cx="50" cy="53" r="17.5" fill="url(#${u}d)" ${ln('#B9232D',1.4)}/>
  ${Array.from({length:12},(_,i)=>{const a=i/12*Math.PI*2,r1=i%3?14.6:13,r2=16;return `<path d="M${(50+r1*Math.sin(a)).toFixed(2)} ${(53-r1*Math.cos(a)).toFixed(2)}L${(50+r2*Math.sin(a)).toFixed(2)} ${(53-r2*Math.cos(a)).toFixed(2)}" stroke="#5C6778" stroke-width="${i%3?1.2:2}" stroke-linecap="round"/>`}).join('')}
  <path d="M50 53V40" stroke="#1C2130" stroke-width="3" stroke-linecap="round"/><path d="M50 53l7 6" stroke="#FF4D55" stroke-width="2.4" stroke-linecap="round"/><circle cx="50" cy="53" r="2.8" fill="#1C2130"/>
  ${gloss('M35 46a16 16 0 0110-10c-5 4-7 8-8 13z',.75)}`,
 no_breaks:u=>{
  const link=(x,y)=>`<rect x="${x-21}" y="${y-11}" width="42" height="22" rx="11" fill="none" stroke="${GOLD_O}" stroke-width="10"/><rect x="${x-21}" y="${y-11}" width="42" height="22" rx="11" fill="none" stroke="url(#${u}g)" stroke-width="6.6"/><path d="M${x-12} ${y-11}h22" stroke="#FFF6C8" stroke-width="2.2" stroke-linecap="round"/>`;
  return `<defs>${LG(u+'g',GOLD,0,0,0,1)}<clipPath id="${u}k"><circle cx="50" cy="39.8" r="7"/></clipPath></defs>${CS(u,50,79,24,3.4)}
  <g transform="rotate(-30 50 50)">${link(36,50)}${link(64,50)}<g clip-path="url(#${u}k)">${link(36,50)}</g></g>${spark(80,26,4.4)}${spark(22,70,3)}`;},
 core_memory:u=>`<defs>${RG(u+'h',[[0,'#FFE680',.6],[1,'#FFE680',0]])}${RG(u+'o',[[0,'#FFFDE8'],[.3,'#FFE680'],[.75,'#FBB024'],[1,'#D97706']],.5,.5,.55,.36,.32)}</defs>
  <circle cx="50" cy="50" r="32" fill="url(#${u}h)"/>${CS(u,50,79,15,3)}
  <circle cx="50" cy="50" r="22" fill="url(#${u}o)" ${ln('#B45309',1.8)}/>
  <path d="M38 58c8 5 18 3 22-4s1-14-5-16" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>
  <ellipse cx="42" cy="40" rx="7" ry="4.6" fill="#fff" opacity=".85" transform="rotate(-30 42 40)"/>
  ${spark(72,28,5)}${spark(28,66,3.4)}`,
 star_jumper:u=>{const pts=Array.from({length:10},(_,i)=>{const a=i/10*Math.PI*2-Math.PI/2,r=i%2?12:27;return `${(50+r*Math.cos(a)).toFixed(2)},${(52+r*Math.sin(a)).toFixed(2)}`}).join(' ');
  return `<defs>${LG(u+'s',[[0,'#FFF1A6'],[.45,'#FFD23F'],[1,'#F29D12']],0,0,.4,1)}</defs>${CS(u,50,80,16,3.2)}
  <polygon points="${pts}" fill="url(#${u}s)" stroke="url(#${u}s)" stroke-width="7" stroke-linejoin="round"/><polygon points="${pts}" fill="none" stroke="${GOLD_O}" stroke-width="1.8" stroke-linejoin="round" transform="translate(50 52) scale(1.08) translate(-50 -52)"/>
  <ellipse cx="43" cy="51" rx="2.4" ry="3" fill="#7A4205"/><ellipse cx="57" cy="51" rx="2.4" ry="3" fill="#7A4205"/><circle cx="43.8" cy="50" r=".9" fill="#fff"/><circle cx="57.8" cy="50" r=".9" fill="#fff"/>
  <path d="M45 58c3 3 7 3 10 0" fill="none" ${ln('#7A4205',2.2)}/><ellipse cx="39" cy="57" rx="3" ry="1.8" fill="#FF8A5C" opacity=".6"/><ellipse cx="61" cy="57" rx="3" ry="1.8" fill="#FF8A5C" opacity=".6"/>
  ${gloss('M50 27l5 11c-3-2-6-2-9 0z',.7)}`;},
 summit:u=>`<defs>${LG(u+'m',[[0,'#A3B1C6'],[1,'#56637A']],0,0,.3,1)}${LG(u+'m2',[[0,'#7F8DA5'],[1,'#3E4A60']],0,0,0,1)}${LG(u+'f',[[0,'#FF7A7E'],[1,'#D6303A']],0,0,1,0)}</defs>${CS(u,50,78,30,3)}
  <path d="M52 76l16-26 18 26z" fill="url(#${u}m2)" ${ln('#2E3748')}/><path d="M68 50l-5 8 3 1 2-2 3 2 2-1z" fill="#EEF3F9"/>
  <path d="M14 76l28-46 26 46z" fill="url(#${u}m)" ${ln('#2E3748',2)}/><path d="M42 30l14 46H68z" fill="#000" opacity=".16"/>
  <path d="M42 30l-9 15 5 2 4-4 4 5 4-2z" fill="#F6F9FC" ${ln('#B9C4D3',1.2)}/>
  <path d="M42 31V12" stroke="#4B566A" stroke-width="2.6" stroke-linecap="round"/><path d="M43 12c6-2 10 2 15 0v9c-5 2-9-2-15 0z" fill="url(#${u}f)" ${ln('#8E1E27',1.4)}/><circle cx="42" cy="11" r="2" fill="#FFD23F"/>`,
 long_stride:u=>`<defs>${LG(u+'up',[[0,'#FF8A8E'],[.5,'#FF4D55'],[1,'#C9303A']],0,0,.15,1)}${LG(u+'mid',[[0,'#FFFFFF'],[1,'#DCE3EC']],0,0,0,1)}${LG(u+'out',[[0,'#3A4256'],[1,'#1C2130']],0,0,0,1)}</defs>${CS(u,52,77,32,3.4)}
  <path d="M15 66h76c0 4-3 7-7 7H21c-4 0-6-3-6-7z" fill="url(#${u}out)" ${ln('#0E111A',1.6)}/>
  <path d="M14 57c10 1 30 2 48 2s24-1 28-1c3 0 4 3 3 6-1 2-3 3-6 3H19c-3 0-5-2-5-5z" fill="url(#${u}mid)" ${ln('#7D8A9C',1.8)}/>
  <path d="M22 63h20M50 64h22" stroke="#C5CEDA" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M16 58C14 48 17 40 23 36c3-2 7-1 9 2 3 3 6 4 9 3 2-4 5-7 9-7 3 0 5 2 6 4 5 4 11 8 19 10 8 2 13 6 15 11z" fill="url(#${u}up)" ${ln('#8E1E27',2)}/>
  <path d="M24 37c3-1 6 0 8 2 3 3 6 4 9 3-2 2-4 3-7 3-4 0-8-3-10-8z" fill="#5A1218" opacity=".7"/>
  <path d="M17 50c0-6 1-10 4-13l3 9c-2 1-5 3-7 4z" fill="#B9232D"/>
  <path d="M75 48c8 2 13 6 15 10H72c0-4 1-7 3-10z" fill="#B9232D" opacity=".55"/>
  <path d="M28 55c10-7 22-10 36-9l-1 4c-12 0-23 3-32 8z" fill="#fff" ${ln('#C9303A',1)}/>
  ${[[52,38],[57,41],[62,44]].map(([x,y])=>`<path d="M${x-2} ${y+2.4}l4.4-5" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/>`).join('')}
  ${gloss('M58 40c6 4 12 7 18 8-7 0-13-3-18-6z',.6)}${gloss('M19 46c0-4 1-7 3-9-1 3-1 6-1 9z',.6)}`,
 long_way_round:u=>`<defs>${LG(u+'a',[[0,'#FFFDF5'],[1,'#F2E6C8']])}${LG(u+'b',[[0,'#EFE3C2'],[1,'#D9C79B']])}${LG(u+'p',[[0,'#FF7A7E'],[1,'#D6303A']],0,0,.4,1)}</defs>${CS(u,50,80,26,3.4)}
  <path d="M18 34l20-7 22 7 20-7v42l-20 7-22-7-20 7z" fill="url(#${u}a)" ${ln('#A88C52',1.8)}/><path d="M38 27l22 7v42l-22-7z" fill="url(#${u}b)"/><path d="M60 34l20-7v42l-20 7z" fill="url(#${u}a)" opacity=".7"/>
  <path d="M38 27v42M60 34v42" stroke="#A88C52" stroke-width="1.2"/>
  <path d="M24 64c8 0 6-14 16-14s10 10 18 8 8-12 14-14" fill="none" stroke="#22C55E" stroke-width="3.2" stroke-linecap="round" stroke-dasharray=".1 6"/>
  <circle cx="24" cy="64" r="3.4" fill="#22C55E" stroke="#fff" stroke-width="1.4"/>
  <path d="M70 14c-6 0-10.5 4.5-10.5 10.3 0 7.8 10.5 17.2 10.5 17.2s10.5-9.4 10.5-17.2C80.5 18.5 76 14 70 14z" fill="url(#${u}p)" ${ln('#8E1E27',1.8)}/><circle cx="70" cy="24.4" r="4" fill="#fff"/>${gloss('M63 20c1-3 4-5 7-5-3 1-5 3-6 6z',.6)}`,
 on_a_run:u=>`<defs>${LG(u+'o',[[0,'#FFB347'],[.5,'#FF6A2B'],[1,'#D7261E']],0,0,0,1)}${LG(u+'i',[[0,'#FFF3A0'],[1,'#FFB020']],0,0,0,1)}${RG(u+'g',[[0,'#FFB347',.55],[1,'#FFB347',0]])}</defs>
  <circle cx="50" cy="56" r="30" fill="url(#${u}g)"/>${CS(u,50,81,16,3.2)}
  <path d="M51 16c3 12 23 19 23 39a24 24 0 01-48 0c0-10 6-16 10-20 1 6 3 9 6 10-1-12 3-21 9-29z" fill="url(#${u}o)" ${ln('#A81E16',2)}/>
  <path d="M50 40c7 7 13 11 13 19a13 13 0 01-26 0c0-7 6-11 13-19z" fill="url(#${u}i)"/>
  <path d="M50 54c4 4 6 6 6 9.5a6 6 0 01-12 0c0-3.5 2.5-5.5 6-9.5z" fill="#FFFDE8"/>
  ${gloss('M34 48c-3 5-4 10-3 15 1-5 3-10 6-14z',.5)}`,
 year_one:u=>`<defs>${LG(u+'p',[[0,'#FFFFFF'],[1,'#E6EBF2']])}${LG(u+'h',[[0,'#FF7A7E'],[1,'#D6303A']])}${LG(u+'r',STEEL,0,0,1,0)}</defs>${CS(u,50,80,22,3.4)}
  <rect x="26" y="26" width="48" height="50" rx="8" fill="url(#${u}p)" ${ln('#7D8A9C',1.8)}/>
  <path d="M26 34a8 8 0 018-8h32a8 8 0 018 8v8H26z" fill="url(#${u}h)" ${ln('#8E1E27',1.8)}/>
  <rect x="35" y="19" width="6" height="14" rx="3" fill="url(#${u}r)" ${ln(STEEL_O,1.4)}/><rect x="59" y="19" width="6" height="14" rx="3" fill="url(#${u}r)" ${ln(STEEL_O,1.4)}/>
  <text x="50" y="66" text-anchor="middle" font-family="Archivo Black" font-size="16" fill="#1C2130" letter-spacing="-.8">365</text>
  <path d="M74 64v4a8 8 0 01-8 8h-4z" fill="#C5CEDA"/>${gloss('M30 30c2-2 4-3 7-3h-4c-2 1-3 2-3 3z',.6)}`,
 champion:u=>{const tips=[[20,35],[35,29],[50,21],[65,29],[80,35]], vals=[[29,50],[42,47],[58,47],[71,50]];
  const body=`M24 62L${tips[0]}L${vals[0]}L${tips[1]}L${vals[1]}L${tips[2]}L${vals[2]}L${tips[3]}L${vals[3]}L${tips[4]}L76 62Q50 67 24 62Z`;
  const fac=[[tips[0],vals[0],[27,62]],[tips[1],vals[1],[42,64]],[tips[2],vals[2],[58,64]],[tips[3],vals[3],[71,63]],[tips[4],[76,62],[76,62]]];
  return `<defs>${LG(u+'g',GOLD,0,0,.25,1)}${LG(u+'bd',[[0,'#FFE680'],[.5,'#F5A623'],[1,'#B8690A']],0,0,0,1)}${RG(u+'v',[[0,'#D9465A'],[1,'#7A1428']],.5,.3,.7)}${RG(u+'r',[[0,'#FFB3BA'],[.5,'#E8243C'],[1,'#8A1424']],.35,.3,.75)}${RG(u+'s',[[0,'#C7E0FF'],[.5,'#2F7CF6'],[1,'#123B8A']],.35,.3,.75)}${RG(u+'pl',[[0,'#FFFFFF'],[1,'#D6DEE8']],.35,.3,.75)}</defs>${CS(u,50,80,26,3.4)}
  <path d="M27 56C27 38 38 30 50 30s23 8 23 26z" fill="url(#${u}v)"/>
  <path d="${body}" fill="url(#${u}g)" ${ln(GOLD_O,2)}/>
  ${fac.map(([t,v,b])=>`<path d="M${t}L${v}L${b}Z" fill="#B8690A" opacity=".28"/>`).join('')}
  ${tips.map(([x,y],i)=>`<circle cx="${x}" cy="${y-2}" r="${i==2?4.4:3.6}" fill="url(#${u}pl)" ${ln('#8E99A8',1.2)}/>`).join('')}
  <path d="M23 61Q50 67 77 61v9Q50 77 23 70z" fill="url(#${u}bd)" ${ln(GOLD_O,2)}/>
  <path d="M25 63Q50 68.6 75 63" fill="none" stroke="#FFF3B0" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M44 66.5l6-4.5 6 4.5-6 5z" fill="url(#${u}r)" ${ln('#6E0F1C',1.3)}/>
  <circle cx="33" cy="66.2" r="2.8" fill="url(#${u}s)" ${ln('#0E2E6E',1.1)}/><circle cx="67" cy="66.2" r="2.8" fill="url(#${u}s)" ${ln('#0E2E6E',1.1)}/>
  <circle cx="50" cy="45" r="4" fill="url(#${u}r)" ${ln('#6E0F1C',1.2)}/>
  ${gloss('M23 37l5 9 3-3c-2 5-3 10-3 16z',.5)}${spark(84,20,4.4)}`;},
 comeback:u=>{const B='M16 63C24 46 36 31 47 23c3-2 7-2 10 0 11 9 22 22 29 35 2 4-1 8-6 7-4-1-6-5-9-9-6-9-13-15-19-19-6 5-13 13-19 23-3 5-6 8-10 7-5-1-8-3-7-4z';
  return `<defs>${LG(u+'w',[[0,'#FFD9A8'],[.45,'#F2A65A'],[1,'#C9712A']],0,0,.4,1)}${LG(u+'tr',[[0,'#fff',0],[1,'#fff',.4]],0,0,1,0)}<clipPath id="${u}bc"><path d="${B}"/></clipPath></defs>
${CS(u,50,82,26,3)}
  <path d="${B}" transform="translate(0 4)" fill="#8A4A12"/>
  <path d="${B}" fill="url(#${u}w)" ${ln('#7A4410',2)}/>
  <g clip-path="url(#${u}bc)"><path d="M22 54l9 6-4 5-9-6zM73 46l-6 7 5 4 6-7z" fill="#2F7CF6"/><path d="M28 47l8 6-3 4-8-6zM66 39l-6 7 4 3 6-7z" fill="#fff"/></g>
  <path d="M22 58C30 45 40 33 49 27" fill="none" stroke="#FFE7C7" stroke-width="3.2" stroke-linecap="round"/><path d="M57 28c8 7 16 16 22 26" fill="none" stroke="#FFE7C7" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`;},
 photo_finish:u=>{const flag='M33 19c12-5 23 5 40 0v32c-17 5-28-5-40 0z';
  return `<defs>${LG(u+'pole',STEEL,0,0,1,0)}<clipPath id="${u}fc"><path d="${flag}"/></clipPath>${LG(u+'sh',[[0,'#000',0],[.5,'#000',.18],[1,'#000',0]],0,0,1,0)}</defs>${CS(u,40,81,18,3.2)}
  <rect x="28" y="16" width="5" height="66" rx="2.5" fill="url(#${u}pole)" ${ln(STEEL_O,1.4)}/>
  <path d="${flag}" fill="#fff"/><g clip-path="url(#${u}fc)">${Array.from({length:4},(_,y)=>Array.from({length:4},(_,x)=>((x+y)%2)?`<rect x="${33+x*10}" y="${13+y*10+Math.sin(x*1.3)*3}" width="10.2" height="10.2" fill="#1C2130"/>`:'').join('')).join('')}<rect x="33" y="10" width="40" height="50" fill="url(#${u}sh)"/></g>
  <path d="${flag}" fill="none" ${ln('#4B566A',1.8)}/><circle cx="30.5" cy="15" r="4" fill="#FFD23F" ${ln(GOLD_O,1.4)}/>`;},
 fastest_set:u=>`<defs>${LG(u+'b',[[0,'#FFF3A0'],[.45,'#FFD23F'],[1,'#F28A0C']],0,0,.5,1)}${LG(u+'t',[[0,'#fff',0],[1,'#fff',.6]],0,0,1,0)}</defs>
  <path d="M10 46h18l-2 4H12zM14 58h14l-2 4H16z" fill="url(#${u}t)"/>${CS(u,54,82,14,3)}
  <path d="M60 14L32 53h17l-7 29 31-42H56z" fill="url(#${u}b)" ${ln('#A85F05',2.2)}/>
  <path d="M58 20L40 47h8z" fill="#fff" opacity=".7"/>`,
 best_set:u=>`<defs>${LG(u+'g',GOLD,0,0,.6,1)}${LG(u+'w',[[0,'#7A5A44'],[1,'#3E2C20']])}</defs>${CS(u,50,82,20,3.4)}
  <path d="M33 30h-5a7 7 0 007 13M67 30h5a7 7 0 01-7 13" fill="none" stroke="${GOLD_O}" stroke-width="6" stroke-linecap="round"/><path d="M33 30h-5a7 7 0 007 13M67 30h5a7 7 0 01-7 13" fill="none" stroke="url(#${u}g)" stroke-width="3.4" stroke-linecap="round"/>
  <path d="M32 22h36v16c0 11-8 20-18 20s-18-9-18-20z" fill="url(#${u}g)" ${ln(GOLD_O,2)}/>
  <path d="M46 57h8l2 9H44z" fill="#E08A12" ${ln(GOLD_O,1.6)}/>
  <rect x="34" y="66" width="32" height="11" rx="3.4" fill="url(#${u}w)" ${ln('#2A1D14',1.6)}/><rect x="42" y="69" width="16" height="5" rx="1.4" fill="url(#${u}g)"/>
  <path d="M50 29l2.6 5.4 6 .9-4.3 4.2 1 5.9-5.3-2.8-5.3 2.8 1-5.9-4.3-4.2 6-.9z" fill="#FFF6C8" stroke="${GOLD_O}" stroke-width="1" stroke-linejoin="round"/>
  ${gloss('M36 26c0 8 2 16 8 22-8-4-10-13-10-22z',.55)}`,
 biggest_day:u=>{const P=(a,r)=>[50+r*Math.cos(a*Math.PI/180),63+r*Math.sin(a*Math.PI/180)].map(v=>v.toFixed(2)).join(' ');
  const arc=(a0,a1,c)=>`<path d="M${P(a0,21)}A21 21 0 0 1 ${P(a1,21)}" fill="none" stroke="${c}" stroke-width="10"/>`;
  const na=-10, tip=P(na,26), b1=P(na+90,4.2), b2=P(na-90,4.2), tail=P(na+180,5);
  return `<defs>${LG(u+'pl',[[0,'#FFFFFF'],[1,'#DCE3EC']])}${LG(u+'g',[[0,'#5BE38E'],[1,'#16A34A']])}${LG(u+'y',[[0,'#FFE680'],[1,'#F5B31C']])}${LG(u+'r',[[0,'#FF7A80'],[1,'#E11D2E']])}${LG(u+'n',[[0,'#3A4256'],[1,'#141823']])}</defs>${CS(u,50,80,28,3.4)}
  <path d="M16 63a34 34 0 0168 0v5a5 5 0 01-5 5H21a5 5 0 01-5-5z" fill="url(#${u}pl)" ${ln(STEEL_O,2)}/>
  ${arc(180,234,`url(#${u}g)`)}${arc(237,301,`url(#${u}y)`)}${arc(304,360,`url(#${u}r)`)}
  <path d="M${tail}L${b1}L${tip}L${b2}Z" fill="url(#${u}n)" stroke="#0E111A" stroke-width="1.6" stroke-linejoin="round"/>
  <circle cx="50" cy="63" r="6.4" fill="url(#${u}n)" ${ln('#0E111A',1.6)}/><circle cx="48.4" cy="61.4" r="1.8" fill="#fff" opacity=".7"/>
  ${gloss('M21 58c2-11 10-20 21-23-9 5-15 13-18 23z',.7)}${spark(82,26,4.6)}`;},
 first_score:u=>`<defs>${RG(u+'r',[[0,'#FF7A7E'],[1,'#C9203A']],.4,.35,.7)}${LG(u+'d',STEEL,0,0,1,0)}${LG(u+'f',[[0,'#FFE680'],[1,'#F29D12']])}</defs>${CS(u,48,82,20,3.4)}
  <circle cx="47" cy="54" r="25" fill="url(#${u}r)" ${ln('#8A1424',2)}/><circle cx="47" cy="54" r="18" fill="#fff"/><circle cx="47" cy="54" r="11.5" fill="url(#${u}r)"/><circle cx="47" cy="54" r="5" fill="#fff"/>
  <path d="M47 54l24-22" stroke="#1C2130" stroke-width="4.4" stroke-linecap="round"/><path d="M47 54l24-22" stroke="url(#${u}d)" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M69 34l4-13 4 5 6-1-5 13z" fill="url(#${u}f)" ${ln(GOLD_O,1.6)}/>
  ${gloss('M28 44a20 20 0 0110-10c-4 4-6 7-7 12z',.6)}`,
 iron_week:u=>`<defs>${LG(u+'a',[[0,'#AEB8C9'],[.45,'#6F7A8E'],[1,'#3B4456']],0,0,.3,1)}</defs>${CS(u,50,82,26,3.4)}
  <path d="M18 34h54c2 6 8 10 16 10-3 7-13 10-24 8l-4 10H40l-3-12c-11-1-18-8-19-16z" fill="url(#${u}a)" ${ln('#232A38',2)}/>
  <path d="M38 62h24l7 13H31z" fill="#4B5568" ${ln('#232A38',1.8)}/><rect x="26" y="74" width="48" height="6" rx="2.4" fill="#2C3444" ${ln('#1A1F2A',1.4)}/>
  ${gloss('M20 35h50c1 2 2 3 3 4H23c-2-1-3-2-3-4z',.55)}
  <circle cx="48" cy="47" r="7.6" fill="#FFD23F" ${ln(GOLD_O,1.6)}/><text x="48" y="51.2" text-anchor="middle" font-family="Archivo Black" font-size="11" fill="#8A4F05">7</text>${spark(80,30,4)}`,
 early_bird:u=>`<defs>${LG(u+'s',[[0,'#FFF6C8'],[.5,'#FFD23F'],[1,'#FF9F1C']],0,0,0,1)}${RG(u+'g',[[0,'#FFE680',.7],[1,'#FFE680',0]])}${LG(u+'h',[[0,'#FFFFFF'],[1,'#F7D6E8']])}<clipPath id="${u}cl"><rect x="0" y="0" width="100" height="61"/></clipPath></defs>
  <circle cx="50" cy="60" r="34" fill="url(#${u}g)"/>
  ${Array.from({length:7},(_,i)=>{const a=Math.PI+(i+.5)/7*Math.PI,w=.09;const p=(r,o)=>`${(50+r*Math.cos(a+o)).toFixed(2)},${(60+r*Math.sin(a+o)).toFixed(2)}`;return `<polygon points="${p(23,-w)} ${p(33,0)} ${p(23,w)}" fill="#FFD23F" stroke="#FFD23F" stroke-width="3" stroke-linejoin="round"/>`}).join('')}
  <g clip-path="url(#${u}cl)"><circle cx="50" cy="61" r="19" fill="url(#${u}s)" ${ln('#E08A12',1.8)}/>${gloss('M37 52a15 15 0 019-8c-4 3-6 6-7 10z',.7)}</g>
  <path d="M22 72a9 9 0 019-9 12 12 0 0122-4 10 10 0 0117 5 8 8 0 018 8z" fill="url(#${u}h)" ${ln('#C25A93',1.8)}/>
  ${gloss('M30 66a6 6 0 016-3 9 9 0 0114-3c-6 0-10 2-12 5z',.85)}`,
 after_dark:u=>`<defs>${LG(u+'m',[[0,'#FFF8D6'],[.55,'#FFE680'],[1,'#F5B92E']],0,0,.5,1)}${RG(u+'g',[[0,'#FFE680',.45],[1,'#FFE680',0]])}</defs>
  <circle cx="46" cy="48" r="32" fill="url(#${u}g)"/>${CS(u,48,81,14,3)}
  <path d="M56 18a26 26 0 1021 38A21 21 0 0156 18z" fill="url(#${u}m)" ${ln('#B57A0E',2)}/>
  <circle cx="38" cy="52" r="4" fill="#EBC04C" opacity=".7"/><circle cx="47" cy="65" r="2.6" fill="#EBC04C" opacity=".7"/><circle cx="35" cy="38" r="2.2" fill="#EBC04C" opacity=".6"/>
  ${gloss('M44 22c-8 4-13 12-13 22 2-9 7-16 15-20z',.7)}
  ${spark(74,24,6)}${spark(82,42,3.6)}${spark(66,36,2.4)}`,
 giant_slayer:u=>`<defs>${LG(u+'b',[[0,'#FFFFFF'],[.5,'#D6DEE8'],[1,'#8D99AA']],0,0,1,0)}${LG(u+'g',GOLD,0,0,0,1)}${LG(u+'h',[[0,'#8B5A2B'],[1,'#4E2F14']],0,0,1,0)}</defs>${CS(u,48,83,16,3.2)}
  <g transform="rotate(42 50 50)">
  <path d="M45.5 6L50 1l4.5 5v46h-9z" fill="url(#${u}b)" ${ln(STEEL_O,1.8)}/><path d="M50 4v46" stroke="#AAB5C4" stroke-width="1.4"/>
  <path d="M33 51h34a3.5 3.5 0 010 7H33a3.5 3.5 0 010-7z" fill="url(#${u}g)" ${ln(GOLD_O,1.6)}/>
  <rect x="46" y="58" width="8" height="17" rx="2" fill="url(#${u}h)" ${ln('#3A220E',1.4)}/><path d="M46 62l8 3M46 67l8 3M46 72l8 2" stroke="#3A220E" stroke-width="1.2"/>
  <circle cx="50" cy="79" r="4.6" fill="url(#${u}g)" ${ln(GOLD_O,1.6)}/><circle cx="48.8" cy="77.8" r="1.4" fill="#fff"/></g>
  ${spark(30,28,4.4)}`,
 last_minute:u=>`<defs>${LG(u+'w',[[0,'#B07A45'],[1,'#6B4220']],0,0,0,1)}${LG(u+'gl',[[0,'#E6F7FF',.95],[1,'#A9DDF5',.85]],0,0,1,0)}${LG(u+'s',[[0,'#FFE680'],[1,'#F5A623']])}</defs>${CS(u,50,83,20,3.2)}
  <path d="M35 24h30c0 13-10 18-13 26 3 8 13 13 13 26H35c0-13 10-18 13-26-3-8-13-13-13-26z" fill="url(#${u}gl)" ${ln('#4C9BC4',1.6)}/>
  <path d="M40 31h20c-2 6-8 10-10 15-2-5-8-9-10-15z" fill="url(#${u}s)"/><path d="M37 76c0-8 7-13 13-18 6 5 13 10 13 18z" fill="url(#${u}s)"/>
  <path d="M50 46v12" stroke="#F5A623" stroke-width="1.8" stroke-dasharray="1.4 1.8"/>
  ${gloss('M38 27c1 7 4 11 8 15-5-3-8-8-8-15z',.75)}
  <rect x="28" y="16" width="44" height="8" rx="3.6" fill="url(#${u}w)" ${ln('#3E260F',1.6)}/><rect x="28" y="76" width="44" height="8" rx="3.6" fill="url(#${u}w)" ${ln('#3E260F',1.6)}/>`,
 run_it_back:u=>`<defs>${LG(u+'c',[[0,'#4A5470'],[1,'#20263A']],0,0,0,1)}${LG(u+'l',[[0,'#FFFFFF'],[1,'#E6EBF2']])}</defs>${CS(u,50,80,26,3.4)}
  <rect x="18" y="30" width="64" height="42" rx="7" fill="url(#${u}c)" ${ln('#0E111A',2)}/>
  <rect x="24" y="35" width="52" height="20" rx="4" fill="url(#${u}l)"/><rect x="24" y="35" width="52" height="6" rx="3" fill="#FF5A5F"/><rect x="24" y="38" width="52" height="3" fill="#FF5A5F"/>
  ${[37,63].map(x=>`<circle cx="${x}" cy="48" r="5.6" fill="#2B3244" stroke="#fff" stroke-width="1.6"/>${[0,1,2,3,4,5].map(i=>`<path d="M${x} 48L${(x+4.4*Math.cos(i*Math.PI/3)).toFixed(2)} ${(48+4.4*Math.sin(i*Math.PI/3)).toFixed(2)}" stroke="#8792A8" stroke-width="1"/>`).join('')}`).join('')}
  <rect x="43" y="45" width="14" height="6" rx="2" fill="#5A4636"/>
  <path d="M30 72l4-9h32l4 9z" fill="#353D52"/>${gloss('M20 34c0-2 2-3 4-3h40c-14 1-30 2-44 6z',.25)}
  <path d="M47 61l-6 4 6 4zM54 61l-6 4 6 4z" fill="#fff"/>`,
 perfect_week:u=>`<defs>${LG(u+'a',[[0,'#E0FBFF'],[1,'#7FE7FF']])}${LG(u+'b',[[0,'#5FD8FA'],[1,'#1FA5D6']])}${LG(u+'c',[[0,'#3FC8F2'],[1,'#137FB0']])}</defs>${CS(u,50,82,20,3.4)}
  <path d="M33 25h34l13 15-30 37-30-37z" fill="url(#${u}b)"/>
  <path d="M33 25l7 15h20l7-15z" fill="url(#${u}a)"/><path d="M20 40l13-15 7 15zM80 40L67 25l-7 15z" fill="#B5F3FF"/>
  <path d="M20 40h20l10 37z" fill="url(#${u}b)"/><path d="M40 40h20L50 77z" fill="url(#${u}a)" opacity=".9"/><path d="M60 40h20L50 77z" fill="url(#${u}c)"/>
  <path d="M33 25h34l13 15-30 37-30-37z" fill="none" ${ln('#0E6E99',2)}/><path d="M20 40h60M40 40l-7-15M60 40l7-15M40 40l10 37 10-37" fill="none" stroke="#0E6E99" stroke-width="1.2" stroke-linejoin="round" opacity=".7"/>
  ${gloss('M36 28l5 10h8z',.8)}${spark(76,20,5.4)}`,
 double_up:u=>{const die=(x,y,r,pips)=>`<g transform="rotate(${r} ${x} ${y})"><rect x="${x-14}" y="${y-14}" width="28" height="28" rx="7" fill="url(#${u}d)" ${ln('#7D8A9C',1.8)}/><rect x="${x-14}" y="${y+5}" width="28" height="9" rx="6" fill="#C8D0DB" opacity=".7"/>${pips.map(([a,b])=>`<circle cx="${x+a}" cy="${y+b}" r="3" fill="url(#${u}p)"/>`).join('')}<path d="M${x-10} ${y-11}h12" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></g>`;const six=[[-7,-7],[7,-7],[-7,0],[7,0],[-7,7],[7,7]];
  return `<defs>${LG(u+'d',[[0,'#FFFFFF'],[1,'#E3E8EF']])}${RG(u+'p',[[0,'#FF7BBA'],[1,'#C21E70']],.4,.35,.7)}</defs>${CS(u,50,78,26,3.4)}${die(35,54,-14,six)}${die(65,46,12,six)}`;},
 december_100:u=>`<defs>${LG(u+'b',[[0,'#FF8A8E'],[.55,'#FF4D55'],[1,'#B9232D']],0,0,.3,1)}${LG(u+'l',[[0,'#FFA3A6'],[1,'#FF5A5F']])}${LG(u+'g',GOLD,0,0,1,0)}</defs>${CS(u,50,82,24,3.4)}
  <rect x="25" y="42" width="50" height="35" rx="4" fill="url(#${u}b)" ${ln('#8E1E27',2)}/>
  <rect x="21" y="33" width="58" height="12" rx="3.4" fill="url(#${u}l)" ${ln('#8E1E27',2)}/>
  <rect x="44.5" y="33" width="11" height="44" fill="url(#${u}g)"/><path d="M44.5 33v44M55.5 33v44" stroke="${GOLD_O}" stroke-width="1.4"/>
  <path d="M50 33c-4-10-18-14-19-6s11 7 19 6z" fill="url(#${u}g)" ${ln(GOLD_O,1.6)}/><path d="M50 33c4-10 18-14 19-6s-11 7-19 6z" fill="url(#${u}g)" ${ln(GOLD_O,1.6)}/><circle cx="50" cy="33" r="3.4" fill="#F5A623" ${ln(GOLD_O,1.4)}/>
  ${gloss('M23 35h26c-10 1-18 3-26 7z',.5)}${gloss('M27 46h16c-6 2-11 6-16 12z',.3)}${spark(78,24,4.4)}`,
};

const FIT={no_breaks:[.86,0,-2],long_stride:[.84,0,-2],comeback:[.86,0,2],champion:[.86,0,2]};
for(const [k,[f,dx,dy]] of Object.entries(FIT)){const fn=ILL[k];ILL[k]=u=>`<g transform="translate(${50+dx} ${50+dy}) scale(${f}) translate(-50 -50)">${fn(u)}</g>`;}
