const v = n => `var(--${n})`
module.exports = {
  content: ['./index.html','./src/**/*.{ts,tsx}'],
  theme: { extend: {
    colors: Object.fromEntries(['bg','card','ink','muted','line','accent','peach','sage','side','sideink','onaccent','danger','dangerbg','warn','warnbg','ok','okbg'].map(n=>[n,v(n)])),
    fontFamily: { serif:['"Source Serif 4"','Georgia','serif'], sans:['Nunito','system-ui','sans-serif'], hand:['Caveat','cursive'], mono:['"JetBrains Mono"','ui-monospace','monospace'] },
  } },
}
