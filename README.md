# DispatchLens

A nearest-driver matching engine with a visual query X-ray.

## Problem

Given a set of driver locations in a two-dimensional coordinate space and a query
point, find the exact k nearest drivers without unnecessarily scanning every
location. DispatchLens will implement a sparse grid-based spatial index and
compare it with a linear-scan baseline using reproducible benchmarks.

The planned engine will use Euclidean distance, a bounded max-heap and a
geometric stopping rule. Simply finding k candidates is not enough: an
unexplored cell may contain a closer driver.

## Repository layout

- `packages/core`: pure TypeScript search algorithms
- `apps/server`: Fastify REST and WebSocket API
- `apps/web`: React and Canvas visualization
- `bench`: reproducible experiments
- `docs`: exercises, correctness notes, benchmarks and system design

## Status

Step 0: repository foundation. Search algorithms, API, UI and benchmarks are
not implemented yet.

## Development

Requirements: Node.js 24 and npm.

```sh
npm ci
npm run check
```

Run the test runner independently with `npm test` or in watch mode with
`npm run test:watch`. Run `npm run format` to apply formatting.

## License

MIT.

## Git workflow

Create a branch per development step, use Conventional Commits, and open a pull
request into `main` describing what changed, why and how it was tested. Do not
merge until checks pass and the changes have been reviewed. Tag completed
milestones rather than unfinished steps.
