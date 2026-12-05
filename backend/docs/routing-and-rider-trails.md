# South Africa routing and rider trails

The API uses Valhalla for road routes and GPS trace matching when `ROUTING_PROVIDER=valhalla` and `VALHALLA_BASE_URL` point to a running Valhalla service. If Valhalla is unavailable, the API returns a clearly labelled straight-line estimate without road geometry.

## Build the Valhalla graph

The PBF is source data. Valhalla must preprocess it into routing tiles before the service can answer requests. The graph is generated locally and is intentionally ignored by Git.

From the repository root, with Docker installed:

```powershell
docker pull valhalla/docker
docker run --rm -v "${PWD}/assets/maps:/data" -w /data valhalla/docker valhalla_build_config > assets/maps/valhalla.json
docker run --rm -v "${PWD}/assets/maps:/data" -w /data valhalla/docker valhalla_build_tiles --conf /data/valhalla.json /data/south-africa.osm.pbf
```

The tile build can take a long time and needs substantial free disk space. It is not run as part of application setup. The generated graph under `assets/maps/` should remain local and out of source control.

## Run the routing service

```powershell
docker run --rm -v "${PWD}/assets/maps:/data" -p 8002:8002 valhalla/docker valhalla_service /data/valhalla.json
```

Set the Laravel environment:

```dotenv
ROUTING_PROVIDER=valhalla
VALHALLA_BASE_URL=http://127.0.0.1:8002
```

If Laravel runs in a separate Docker container, use the Valhalla service name on the shared network instead of `127.0.0.1`.

## Data and tracking behavior

- Route estimates use Valhalla road geometry, road distance, and its baseline travel-time estimate. They are not traffic-aware.
- Rider GPS points are attached to out-for-delivery orders and retained as a trail. The customer tracking map requests the road-matched trail when Valhalla is available; it falls back to the sampled GPS path otherwise.
- OSM extracts and generated tiles are excluded from source control. Maps must retain OpenStreetMap attribution.
