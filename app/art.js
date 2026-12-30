'use strict';
const card='M8.5 8H7l-4 4v9a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V9a1 1 0 0 0-1-1h-2.5M8 17v2m4-2v2m4-2v2';
const paths={
  sd:'M8 2h11v20H5V5z M9 6v4m3-4v4m3-4v4',
  readCard:card+' M13 13V1.5m-3.5 3.5 3.5-3.5 3.5 3.5',
  writeCard:card+' M13 1.5V13m-3.5-3.5 3.5 3.5 3.5-3.5',
  file:'M6 2h9l4 4v16H5V2h1m8 0v6h5',
  stack:'m2 7 10-5 10 5-10 5z M2 12l10 5 10-5M2 17l10 5 10-5',
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  sliders:'M2 6h10m5 0h5M2 17h4m6 0h10M12 6a3 3 0 1 0 6 0 3 3 0 1 0-6 0M6 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  disk:'M2 14 6 4h12l4 10v6H2z M2 14h20m-5 3h2',
  gear:'M9 2h6l1 3 3 1 2 4-2 2 2 3-2 4-3 0-2 3h-4l-2-3H5l-2-4 2-3-2-2 2-4 3-1z M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  camera:'M3 6h4l2-3h6l2 3h4v14H3z M8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  check:'m4 12 5 5 11-11',
  warning:'M12 3 2 21h20z M12 9v5m0 3v.1',
  star:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',
  down:'M12 3v13m-5-5 5 5 5-5M3 16v5h18v-5',
  up:'M12 16V3m-5 5 5-5 5 5M3 16v5h18v-5',
  undo:'M3 10h12a6 6 0 0 1 0 12h-4M8 5l-5 5 5 5',
  redo:'M21 10H9a6 6 0 0 0 0 12h4m3-17 5 5-5 5',
  menu:'M3 5h18M3 12h18M3 19h18',compare:'M2 4h8v16H2z M14 4h8v16h-8z',
  help:'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M9 9a3 3 0 1 1 4 3l-1 2m0 3v.1'
};
const icon=(name,fill=false)=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="${fill?'currentColor':'none'}"><path d="${paths[name]}"/></svg>`;
module.exports={icon};
