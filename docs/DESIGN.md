
# DispatchLens — System Design

## 1. Overview

DispatchLens is a nearest-driver matching engine that uses spatial
indexing to reduce unnecessary distance calculations during
nearest-neighbor searches.

The project also provides an interactive city visualization to
demonstrate how spatial search algorithms operate.

The system is inspired by the nearest-driver matching problem
encountered in ride-hailing platforms.

## 2. Functional Requirements

- Find the k nearest available drivers to a rider.
- Register and remove drivers.
- Update driver locations.
- Organize drivers using spatial indexes.
- Compare indexed search against brute-force search.
- Visualize spatial queries and search expansion.
- Support deterministic ordering when distances are equal.
- Prevent multiple riders from reserving the same driver.

## 3. Non-Functional Requirements

- Low query latency.
- Efficient handling of frequent location updates.
- Correct nearest-neighbor results.
- Horizontal scalability.
- High availability.
- Reproducible performance measurements.
- Maintainable and independently testable components.

## 4. Technology Stack

| Layer | Technology |
|---|---|
| Core engine | TypeScript |
| Runtime | Node.js |
| REST API | Fastify |
| Real-time communication | WebSocket |
| Frontend | React and Vite |
| Visualization | HTML Canvas |
| Testing | Vitest |
| CI | GitHub Actions |
| Version control | Git and GitHub |

## 5. High-Level Architecture

The following diagram represents the target application architecture.

```mermaid
flowchart TD
    A[Driver Application] --> B[Location Update API]
    C[Rider Application] --> D[Nearest Driver API]

    B --> E[Driver Location Service]
    E --> F[Spatial Index]

    D --> G[Dispatch Engine]
    G --> F
    G --> H[Candidate Drivers]

    H --> I[Reservation Service]
    I --> J[Dispatch Result]

    K[Canvas Visualization] --> D
    G --> L[Query Trace]
    L --> K

    B --> M[Metrics]
    D --> M
```

### Core Engine

The core engine manages spatial data structures and
nearest-neighbor queries independently of the API and frontend.

### API Layer

The API layer accepts requests, validates inputs and invokes
the appropriate engine operations.

### Visualization Layer

The visualization layer displays the simulated city, drivers,
spatial cells and query execution information.

### Reservation Service

The proposed reservation service prevents concurrent requests
from assigning the same driver to multiple riders.

## 6. Capacity Estimation

The following numbers are hypothetical production planning
assumptions, not measured benchmark results.

Assume:

- 10 supported cities.
- 10,000 active drivers per city.
- 100,000 active drivers in total.
- Each driver sends a location update every 5 seconds.
- 1,000 ride requests per second across all cities.
- Each location-update payload contains approximately 100 bytes.

### Location Update Rate

100,000 / 5 = 20,000 updates per second.

### Incoming Location Data

20,000 x 100 bytes = 2 MB per second.

This corresponds to approximately 172.8 GB per day if every
payload is retained.

Actual network usage would be higher due to protocol overhead,
metadata and other application traffic.

The system does not need to retain every location update in
memory. The spatial index only needs the latest relevant
location of each active driver.

### Query Rate

The assumed system receives approximately 1,000
nearest-driver queries per second.

The objective of spatial indexing is to avoid comparing each
query against every active driver.

These estimates describe a hypothetical production workload.
Production capacity has not been load-tested by DispatchLens.

## 7. Driver Location Update Flow

```mermaid
sequenceDiagram
    participant Driver
    participant API
    participant Index as Spatial Index

    Driver->>API: Send driver ID and new coordinates
    API->>API: Validate input
    API->>Index: Update driver location
    Index->>Index: Determine old and new cells
    alt Driver remains in same cell
        Index->>Index: Update coordinates
    else Driver crosses cell boundary
        Index->>Index: Remove from old cell
        Index->>Index: Insert into new cell
    end
    Index-->>API: Update result
    API-->>Driver: Acknowledge update
```

For a grid cell size s, coordinates are mapped using:

    cellX = floor(x / s)
    cellY = floor(y / s)

A driver within the same cell only requires a coordinate
update. A driver crossing a boundary must be moved between
cell buckets.

Hash-map-based bucket operations have expected constant-time
complexity under ordinary hashing assumptions.

## 8. Nearest-Driver Query Flow

1. Receive rider coordinates and requested value of k.
2. Validate the query.
3. Determine the cell containing the rider.
4. Examine the query cell.
5. Expand into surrounding rings when necessary.
6. Maintain the best k candidates using a max-heap.
7. Apply the geometric stopping rule.
8. Return candidates ordered by distance and driver ID.

Finding k candidates is not sufficient to terminate a query.

An unvisited neighboring cell may contain a closer driver.

After completing ring r, the minimum possible distance to an
unvisited cell is bounded by:

    bound = r * s + min(
        qx - cx * s,
        (cx + 1) * s - qx,
        qy - cy * s,
        (cy + 1) * s - qy
    )

The search can terminate when:

- At least k candidates have been found and the kth candidate's
  distance is strictly less than the bound; or
- All occupied cells have been examined.

The implementation can compare squared distances to avoid
unnecessary square-root calculations.

Strict inequality preserves the ability to resolve equal-distance
candidates using deterministic driver-ID ordering.

## 9. Scaling Across Multiple Cities

A single global spatial index is unnecessary because most ride
requests only require drivers within a nearby geographic area.

A proposed production architecture partitions drivers by city
and geographic region.

```mermaid
flowchart TD
    A[Rider Request] --> B[Query Router]

    B --> C[Hyderabad Shard]
    B --> D[Bengaluru Shard]
    B --> E[Mumbai Shard]

    C --> F[Regional Spatial Index]
    D --> G[Regional Spatial Index]
    E --> H[Regional Spatial Index]

    F --> I[Result Aggregator]
    G --> I
    H --> I
```

Each shard maintains its own driver locations and spatial index.

Benefits include:

- Smaller indexes.
- Independent regional scaling.
- Reduced unnecessary cross-region communication.
- Distribution of location-update traffic.
- Isolation of some regional failures.

Highly populated cities can be subdivided into smaller
geographic regions.

## 10. Queries Crossing Shard Boundaries

A rider near a regional boundary may have a closer driver
located in a neighboring shard.

Restricting the search to the rider's own shard can therefore
produce an incorrect result.

A proposed solution is:

1. Query the rider's local shard.
2. Identify neighboring shards using geographic boundaries.
3. Calculate the minimum possible distance to each shard.
4. Query any shard that could contain a better candidate.
5. Combine the returned candidates.
6. Maintain the global best k using a max-heap.
7. Terminate only when no unsearched shard can improve the result.

A shard whose minimum possible distance equals the current
kth-best distance must also be considered for tie-breaking.

The same geometric pruning principle used by the grid index
can therefore be applied at the distributed-system level.

Driver migration between shards would require coordinated
ownership updates to avoid missing or duplicated drivers.

## 11. Geographic Distance Limitations

DispatchLens uses two-dimensional Cartesian coordinates and
Euclidean distance for its fictional city.

Real-world latitude and longitude cannot generally be treated
as Cartesian coordinates measured in meters.

A production implementation would require an appropriate
geographic projection or a geographic distance calculation
such as the haversine formula.

Straight-line distance also differs from road distance.

The geometrically closest driver may not be the fastest driver
to reach a rider because of traffic, road connectivity,
one-way streets and other restrictions.

Production dispatching could use spatial search to generate
candidates before ranking them using estimated travel time.

## 12. Implementation Status

| Component | Status |
|---|---|
| TypeScript monorepo | Established |
| Max-heap | Implementation submitted |
| Grid storage and driver movement | Implementation submitted |
| Brute-force nearest-neighbor search | Integration pending verification |
| Grid nearest-neighbor search | Integration pending verification |
| Benchmark dataset generator | Implementation submitted |
| Benchmark statistics | Implementation submitted |
| Canvas city simulator | Initial visualization demonstrated |
| Quadtree | Implementation submitted |
| Complete query replay | Pending integration verification |
| Production-scale regional sharding | Proposed |
| Distributed query aggregation | Proposed |
| Geographic routing and ETA ranking | Proposed |

The submitted components require final integration and
verification before being considered release-ready.

Measured performance results will be documented separately
after reproducible benchmarks have been executed.

## 13. Future Extensions

- Geographic projections.
- Road-network-based routing.
- Traffic-aware driver ranking.
- Distributed spatial indexes.
- Regional load balancing.
- Persistent driver-location storage.
- Fault-tolerant reservation management.
- Production workload testing.
