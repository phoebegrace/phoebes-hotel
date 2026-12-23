# Phoebe's Hotel

A concept hotel website. Point at a floor of the tower and it lights up, then fly in through the glass.
The tower, rooms, plan and fly-in clips are rendered from code in `render/` (Blender's Cycles engine, driven by Python).
The pool view is a supplied clip, kept in `media/`.

- `site/` is the website. Serve it with any local web server, for example `python3 -m http.server -d site`.
- `render/queue.sh` renders the rooms into `raw/`. `render/exterior.py raw2 hero+clips` renders the tower and fly-ins, and `render/plan.py` the cutaway plan. They need `pip install bpy`.
- `python3 render/assets.py site raw raw2` turns the renders into the site's pictures, clips and data.

Room sizes, rates, hours and capacities are samples.
