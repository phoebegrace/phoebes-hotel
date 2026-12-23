# Phoebe's Hotel

A concept hotel website. Choose a floor of the tower, watch its windows light up, then step inside.
Every picture is rendered from code in `render/` (Blender's Cycles engine, driven by Python). There are no photographs or downloaded 3D models.

- `site/` is the website. Open `site/index.html` through a local web server.
- `render/queue.sh` renders every picture into `raw/`. It needs `pip install bpy`.
- `python3 render/assets.py raw site/img` turns the renders into the site's pictures.

Room sizes, rates, hours and capacities are samples.
