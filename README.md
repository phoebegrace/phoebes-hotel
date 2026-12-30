# Phoebe's Hotel

A concept hotel website. The tower stands beside calm water at dusk; point at a floor and it lights up, with its reflection, then fly in.

## How it is built

- `docs/` is the website (GitHub Pages can serve it). To run it locally: `python3 -m http.server -d docs`.
- The tower is path traced in Blender's Cycles from code in `render/`, once at dusk and once at night, in a wide and a tall version.
- `docs/scene.js` is a small WebGL2 renderer that brings the plates to life: depth parallax, rippling water that mirrors the hotel, slow clouds and stars, wind in the palms, rooms going on and off, thin mist and soft light. It also draws the close views and rooms, and the living pictures further down the page.
- `docs/app.js` holds the floor picker, the fly-ins, dusk and night, the blueprint and the tour. `docs/more.js` holds everything below. Motion uses GSAP and ScrollTrigger, kept in `docs/vendor/`.
- With reduced motion, or without WebGL2, the finished still pictures are shown and the floor picker still works. On a slow machine the live picture lowers its own resolution and detail, and at last stands still.
- Address flags for checking: `?t=12` stops the clock at 12 seconds, `?mood=night` starts at night, `?q=0`, `1` or `2` fixes the level of detail, `?flat` shows the still pictures.

## Making the pictures again

They need `pip install bpy`, Pillow, numpy, scipy and OpenEXR (and ffmpeg for the pool film). Large originals stay in `raw/`, `raw2/` and `raw3/`, which are not in the repository.

- `render/exterior_cine.py` and `render/plates_cine.py`: the tower plates. `render/arrive_cine.py`: the five close views.
- `render/pool_film.py`: the pool after dark. One path-traced picture, with the water, the fires and the palms moved in code into a ten second loop.
- `render/patch_cine.py` sets a small re-rendered piece into a finished plate.
- `render/rooms_cine.py`, then `render/rooms_web.py`: the evening rooms, lit by their lamps.
- `render/web_cine.py raw3/web_src docs/img`: masks, depth, leaves, sky and ripples packed for the live picture.

## Credits

The sky, the scanned stone and the plants and rocks around the tower are CC0 from [Poly Haven](https://polyhaven.com): citrus_orchard_road_puresky, large_floor_tiles_02, large_grey_tiles, marble_01, pachira_aquatica_01, anthurium_botany_01, calathea_orbifolia_01, fern_02, shrub_04, jacaranda_tree, island_tree_02 and coast_rocks_05. The supplied pool clip in `media/` is no longer used on the page, because it showed a different building.

Room sizes, rates, hours and capacities are samples.

## Live preview

The site is served at https://phoebegrace.github.io/phoebes-hotel/

The version before this one is in the history, at commit 4b7d918.
