'use strict';
const paths={
  file:'M6 2h9l4 4v16H5V2h1m8 0v6h5',
  stack:'m2 7 10-5 10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5',
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  sliders:'M2 6h10m5 0h5M2 17h4m6 0h10M12 6a3 3 0 1 0 6 0 3 3 0 1 0-6 0M6 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  disk:'M2 14 6 4h12l4 10v6H2z M2 14h20m-5 3h2',
  gear:'M9 2h6l1 3 3 1 2 4-2 2 2 3-2 4-3 0-2 3h-4l-2-3H5l-2-4 2-3-2-2 2-4 3-1z M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  camera:'M3 6h4l2-3h6l2 3h4v14H3z M8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  check:'m4 12 5 5 11-11',
  star:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
  down:'M12 3v13m-5-5 5 5 5-5M3 16v5h18v-5',
  up:'M12 16V3m-5 5 5-5 5 5M3 16v5h18v-5',
  undo:'M3 10h12a6 6 0 0 1 0 12h-4M8 5l-5 5 5 5',
  redo:'M21 10H9a6 6 0 0 0 0 12h4m3-17 5 5-5 5',
  menu:'M3 5h18M3 12h18M3 19h18',compare:'M2 4h8v16H2z M14 4h8v16h-8z',
  help:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M9 9a3 3 0 1 1 4 3l-1 2m0 3v.1'
};
const icon=(name,fill=false)=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="${fill?'currentColor':'none'}"><path d="${paths[name]}"/></svg>`;
function scene(n){
  const svg=[
    `<circle cx="118" cy="66" r="54" fill="url(#glow1)" stroke="none"/>
    <path d="M0 85 62 47h52M157 84l48-12 65 19M256 87V60m-6 0 6 8"/><circle cx="256" cy="54" r="18" fill="#ffad3317"/>
    <path fill="#241f1e" d="M89 90V64l34-27 33 27v36M84 68l39-31 38 31"/>
    <path fill="#ffce77" d="M111 66h9v12h-9zm16 0h9v12h-9z"/>
    <path fill="url(#land1)" d="M-4 70Q17 54 75 77T146 93T191 95C225 110 244 74 306 94v56H-4z"/>`,
    `<circle cx="219" cy="56" r="50" stroke="none" fill="url(#glow2)"/><circle cx="219" cy="56" r="26" stroke="#ffcd63" fill="#ffb9420e"/>
    <path fill="url(#land2)" d="M-5 74 82 43 144 70 169 62 219 78 300 56v81H-5z"/>
    <path fill="#1e272f" d="M70 113 174 83 276 45 302 49v90H80"/>
    <path stroke="#98ad70" fill="#252d29" d="M-5 91Q47 79 121 96T210 100Q258 88 305 98v42H-5z"/>`,
    `<path fill="url(#land3)" d="M-8 97 80 63 135 36 149 41 191 8 226 38 241 28 305 59v80H-8z"/>
    <path fill="#202723" d="M33 91V72H22l8-13h-5l8-16 7 16h-4l7 13H33M62 92V66H45l11-16h-5l11-21 10 21h-6l12 16H62"/>
    <path fill="#232925" d="M122 99Q173 100 207 84T303 74v68H-5V91Q60 78 142 96T248 108"/>`,
    `<path fill="url(#land4)" d="M-4 75H30V44h26v19h31V28h34v52h13V62h22v21h14v26h111V54h30v87H-4z"/>
    <path stroke="#de9a80" stroke-width="4" stroke-dasharray="5 6" d="M99 42v19m11-19v19M69 74v18m10-18v18"/>
    <path fill="url(#glow4)" stroke="none" d="M225 29 150 113h117L240 29z"/>
    <path stroke="#e9aa72" d="M0 122Q72 121 162 103T310 90"/>
    <path d="M258 127V29q0-14-14-14h-12v6"/><path fill="#fcbc59" stroke="#fbbc58" d="M221 27q1-7 11-7t11 7z"/>`
  ][n-1];
  return `<svg class="art" aria-hidden="true" viewBox="0 0 300 120" preserveAspectRatio="none">
  <defs><linearGradient id="land${n}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".06"/><stop offset="1" stop-color="currentColor" stop-opacity=".18"/></linearGradient>
  <radialGradient id="glow${n}" cy="${n===4?0:'.5'}" r=".65"><stop stop-color="#ffb94c" stop-opacity="${n===4?'.44':'.12'}"/><stop offset="1" stop-color="#ffa843" stop-opacity="0"/></radialGradient></defs>${svg}</svg>`;
}
module.exports={scene,icon};
