/* ---------- Your own clothes ----------
   Edit this file, save it, and reload the page. Your outfits show up in Outfits, free, marked "Your own".
   They go on over the base body. A bad entry is skipped, and the browser console says which one and why.

   colours: extra colors for the swatches and for your outfits.
     id    short name you use below. Letters, numbers, - and _ only. It cannot reuse a built-in id.
     name  what the game shows
     hex   the color, as '#rrggbb'

   outfits: whole looks. id, name, top and bottom are needed. Anything else you leave out gets a default.
     id         letters, numbers, - and _ only, different for each outfit
     name       what the game shows
     blurb      one line about it (optional)
     top        tee  band  stripe  turtle  shirt  track  hoodie  denim  cardigan  puffer  bib
     topLen     waist  hip  long
     sleeve     short  elbow  full
     bottom     track  wide  straight  cargo  jogger  dungarees  shorts  pleated  denimskirt  aline  slip
     bottomLen  full or cropped (trousers), midthigh or knee (shorts), aboveknee, knee, midi or maxi (skirts)
     legs       bare  tights  dots  socks  leggings
     shoes      trainers  hightops  platforms  boots  tallboots  loafers  sliders
     extra      none  scarf  beanie  bucket  bow  shades  tote  beltbag
     c1         color of the top
     c2         color of the bottom
     c3         color of the shoes and the extra
   Built-in colors: cream ink plum lilac teal green mint denim sky mustard rust red pink brown
   Some pieces do not go together (a puffer always has full sleeves, for one). The game swaps in the nearest that fits.

   Mind the commas: one after every line inside { } and after every } in a list. */
var MY_CLOTHES = {
  colours: [
    {id: 'peach', name: 'Peach', hex: '#ffb088'},
    {id: 'forest', name: 'Forest', hex: '#24584a'},
  ],
  outfits: [
    {
      id: 'late-shift', name: 'Late shift', blurb: 'Big hoodie, cargos, beanie. For the 2 a.m. slot.',
      top: 'hoodie', topLen: 'hip', sleeve: 'full',
      bottom: 'cargo', bottomLen: 'full',
      shoes: 'hightops', extra: 'beanie',
      c1: 'forest', c2: 'ink', c3: 'peach',
    },
    {
      id: 'sunday-crates', name: 'Sunday crates', blurb: 'Dressed for digging through records.',
      top: 'stripe', topLen: 'waist', sleeve: 'elbow',
      bottom: 'pleated', bottomLen: 'midi', legs: 'tights',
      shoes: 'loafers', extra: 'tote',
      c1: 'peach', c2: 'forest', c3: 'brown',
    },
  ],
};
