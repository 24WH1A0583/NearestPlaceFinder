# Spatial Grid Search - Paper Exercise

## Input

Cell size: 5
Query point: (4,4)
k = 2

## Cell Assignment

| Driver | Coordinates | Cell |
|--------|-------------|------|
| W | (1,1) | (0,0) |
| X | (3,4) | (0,0) |
| Y | (7,2) | (1,0) |
| Z | (9,9) | (1,1) |
| Q | (12,1) | (2,0) |

Query cell: (0,0)

## Ring 0

Candidates: W, X

Squared distances:
- W: 18
- X: 1

Minimum possible distance to an unexplored cell: 1

The second-best candidate has a distance of sqrt(18).
Therefore, expansion is required.

## Ring 1

New candidates: Y, Z

Squared distances:
- Y: 13
- Z: 50

Best two candidates:
- X: 1
- Y: 13

Minimum possible distance to an unexplored cell: 6

Since sqrt(13) < 6, no unexplored cell can
contain a closer driver.

## Final Output

Nearest drivers: [X, Y]

## Conclusion

Stopping immediately after finding k candidates would
incorrectly return [X, W].

Using a geometric stopping condition guarantees
that the returned nearest neighbors are correct.