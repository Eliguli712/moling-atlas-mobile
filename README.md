# Moling Atlas v30 · r4

Atlas: https://eliguli712.github.io/moling-atlas-mobile/

The map opens on the globe. The globe flight rotates and zooms to Jiankang, and holding a map position zooms to that region. The ocean view uses a rectangular cylindrical equal-area map on the WGS84 authalic sphere, with central longitude 154° E and standard parallels at 30° N/S. Scale and shape still vary with latitude.

City route planning operates on modeled adjacent stations and explicitly connected walking links. The displayed length is a station-to-station geometric estimate and contains no timetable or operating assumptions. Administrative links open the existing dated regional data and distinguish modeled boundaries from confirmed locations. New Pearl River and Jiangsu evidence points appear in the water and ecology panel.

Build `python3 scripts/mirror_public.py` to verify the pinned v30-r3 base and apply the published source overlay. The output `site/moling-atlas.html` is downloadable and uses the public Atlas for its online assets. The existing v30 offline archive remains separately available.

The map, interactive topology and SVG/PDF exports share circular two-arrow interchange symbols and the same 671 transfer nodes. All 191 capital services, 2052 nodes and existing stop order are retained. River footprints are clipped outside lakes and sea in all 262 topology networks.

The inset folds and switches between Jiankang regional transport and metro/light-rail topology. Long press opens vector previews and downloads. Details opens the selected city's panel, with a grouped 262-city catalog and no required search.

Historical river and lake records, bridges, hydraulic facilities and ecology entries have source links and uncertainty notes. Ancient lake outlines and widths remain explicitly reconstructed or illustrative. Modern facilities are optional references, separate from the 497 CE scenario. Zhaozhou Bridge is a later Sui reference; Qingshui's ruined stone bridge is not assigned an invented location or passable route.

The restored nomadic diffusion model, administrative navigation, economic and city data remain unchanged. Complete downloadable HTML embeds data, the viewer, SVG and PDF. This repository publishes the SHA-256-pinned native Site distribution and verifies its dedicated raw HTML archive.

The r3 revision replaces capital-specific lake captions in other cities with local explanations and inline source cards. Metro service families and service segments are distinguished. City panels, the geographic viewport counter and SVG/PDF exports use shared station IDs and exclude same-family extensions from transfer counts; colocated distinct station records retain their identities. The capital has 625 metro-only transfer nodes and 671 across all modes; Pingcheng has 214 shared nodes and 48 transfers. Identity and counts are checked across all 262 cities. Water geometry, route coordinates, station order and economic data remain unchanged.
