# Phoebe's Hotel

A concept hotel website. Point at a floor of the tower and it lights up, then fly in through the glass.
The tower, rooms, plan and fly-in clips are rendered from code in `render/` (Blender's Cycles engine, driven by Python).
The pool view is a supplied clip, kept in `media/`.

- `docs/` is the website (GitHub Pages serves it). To run it locally: `python3 -m http.server -d docs`.
- `render/queue.sh` renders the rooms into `raw/`. `render/exterior.py raw2 hero+clips` renders the tower and fly-ins, and `render/plan.py` the cutaway plan. They need `pip install bpy`.
- `python3 render/assets.py docs raw raw2` turns the renders into the site's pictures, clips and data.

- Motion below the tower uses GSAP and ScrollTrigger, kept in `docs/vendor/` so the page loads no script from another site. Without them, or with reduced motion, everything is simply shown.

Room sizes, rates, hours and capacities are samples.

## Live preview

Once GitHub Pages is turned on for this repository (Settings, Pages, deploy from the `main` branch and the `/docs` folder), the site is served at https://phoebegrace.github.io/phoebes-hotel/
