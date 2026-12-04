# Starfall Salvage

![bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)
![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/tpmtling/best-space-exploration-game-20261204-1200-v2/rank.svg)
![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/tpmtling/best-space-exploration-game-20261204-1200-v2/reward.svg)

Pilot the salvage tug **Kestrel** through the wreck-field of the shattered
**Halcyon Ring**. Scan unknown wrecks to learn what they hide — a salvage
cache, a fuel tank, a live mine, or a derelict drone — scoop loose pods
into your hold, and dock at **Waystation Nine** to bank credits. Bank
**1,500 credits before the solar storm arrives** (4 minutes) or the run is
lost. Fuel, hull and hold space are all finite, so every route is a
decision: push further out for richer wrecks, or turn back and bank what
you have.

## How to play

- **WASD / Arrow keys** — thrust (the tug flies on momentum; drift is real)
- **Space** — brake
- **E** — hold to scan a nearby unknown wreck
- **F** — dock at the station or a fuel depot
- **P** — pause, **R** — fly again after a run ends

Fuel depots refuel you; the station also repairs hull and banks your cargo.
Asteroids and live mines damage the hull. Run out of fuel adrift, or lose
your hull, and the run ends.

## Run it

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome — no build step, no network requests, all files local.

## Hand in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.
