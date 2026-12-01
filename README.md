# STREET MACHINE

An 80s synthwave, 8-bit street racing game built in React. Buy beaters from the classifieds, bolt on rad parts and race for cash or pink slips at the Neon Diner. Your goal is to take the crown from the Midnight King.

Made for iPhone in portrait: tap controls, safe-area aware, and installable to the Home Screen.

## Features
- 16 cars from the late 70s and 80s, including an Aussie Ford Falcon XE ESP 5.8, a stainless gull-wing **DeLorean DMC-12**, a Trans Am, an IROC-Z, a Mustang 5.0, a GNX, a 930 Turbo, a Testarossa and a Countach
- Procedural pixel-art sprites: side views in the menus and rear views on the strip
- Pseudo-3D drag strip with a neon sunset, a wireframe grid, palms, a Christmas tree start and a rear-view mirror
- Real drivetrain sim: power curves, gearing, traction and wheelspin, shift points, rev limiter, turbo lag and nitrous
- A Web Audio synth for engines, tyre screech, N₂O hiss, turbo whistle and an original synthwave soundtrack
- An economy with classifieds, 7 part categories, a paint shop, repairs, car wear, cops and pink-slip racing
- Auto-saves to localStorage

## Controls
| Touch | Keyboard | Action |
|---|---|---|
| GAS (hold) | ↑ / Space | Rev on the line, accelerate |
| SHIFT | → / S (drag), S / Shift (road) | Upshift (when the SHIFT light flashes) |
| N₂O | N | Fire nitrous |

**Road races:** GAS (with BRAKE under it) sits on the left like the drag race, ◀ ▶ steering is in the middle, and UP/DOWN shift and N₂O are on the right. Lifting off gives gentle engine braking; the BRAKE pedal stops you hard. Keyboard: ← → or A/D steer, ↓ or B brake, S/Shift up, X/Z down. Downshifting is up to you (it refuses if the lower gear would over-rev), unless Auto gearbox is on. A win pays double, but hitting the barrier at speed wrecks the car and loses the bet.

You can turn on an auto gearbox in Settings.

**The ladder:** 21 rivals across six tiers. Beat six different regulars, including at least one tier-5 gatekeeper (Johnny Blade, Dash Delgado or Lola Starburst), and the Midnight King shows up. Dethrone him and four Legends start turning up at the diner: The Stainless Phantom, Robbo in his 1971 Falcon XY GTHO Phase III, Mach Maria, and Zero Kelvin in a 1992 McLaren F1 (road races only). The GTHO and the F1 are never for sale: the only way to own one is to win it on pink slips.

**Odds on your own races:** cash races pay the odds, not even money. Each matchup is simulated from your car (and its wear) against the rival's. Beat a favourite and you win big, while sure things pay little. Road-race winnings are doubled.

**Side bets:** the diner's betting board lists up to three races between the regulars, usually including one high-stakes road race (bets from $250 up to $25,000) where either driver might crash. Back one driver, watch the race from the stands (or skip it), and a win pays your stake times the odds. The odds come from simulating each matchup many times, so the favourite usually wins, but not always.

**Wear and tear:** engines, tyres, gearboxes and upgraded parts wear out as you race. Hard launches, the rev limiter and road races wear them faster. Worn parts lose performance, and below 40% health they can fail mid-race: engines blow, tyres burst and gearboxes jam. Fix parts in the garage (they rebuild to 90%), or replace them once they're under 20%. Rivals live with wear too: their cars wear out racing you, racing each other and racing around town overnight. Sloppy drivers skip repairs, so a worn rival can blow up or crash mid-race, and anyone with a wrecked car sits out until it's fixed. The diner shows which rivals are running tired cars, and side-bet odds take it into account.

## Run locally
```bash
npm install
npm run dev      # opens on your LAN too, so you can test on your phone
```

## Deploy to GitHub Pages
1. Create a repo, for example `street-machine`, and push this folder to the `main` branch.
2. In the repo, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
3. Every push to `main` builds and deploys. The game goes live at `https://<user>.github.io/street-machine/`.

`vite.config.js` uses `base: './'`, so it works under any repo name.

`npm run build:single` outputs a single self-contained `dist-single/index.html` if you want to host it somewhere else.
