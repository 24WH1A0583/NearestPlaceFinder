import { useEffect, useRef, useState } from "react";

import {
  CELL_SIZE,
  DRIVER_COUNT,
  MAP_SIZE,
  drawCity,
  projection,
  screenToWorld,
} from "./cityMap";

import type { Camera, Point } from "./cityMap";

const initialCamera: Camera = {
  center: { x: 500, y: 500 },
  zoom: 1,
};

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

export function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [camera, setCamera] = useState<Camera>(initialCamera);

  const [showGrid, setShowGrid] = useState(true);
  const [query, setQuery] = useState<Point | null>(null);

  const [x, setX] = useState("500");
  const [y, setY] = useState("500");

  function selectPoint(point: Point) {
    if (
      !Number.isFinite(point.x) ||
      !Number.isFinite(point.y) ||
      point.x < 0 ||
      point.y < 0 ||
      point.x >= MAP_SIZE ||
      point.y >= MAP_SIZE
    ) {
      return;
    }

    const selected = {
      x: Math.floor(point.x),
      y: Math.floor(point.y),
    };

    setQuery(selected);
    setX(String(selected.x));
    setY(String(selected.y));
  }

  function pan(dx: number, dy: number) {
    setCamera((current) => ({
      ...current,
      center: {
        x: clamp(current.center.x + dx / current.zoom, 0, MAP_SIZE - 1),
        y: clamp(current.center.y + dy / current.zoom, 0, MAP_SIZE - 1),
      },
    }));
  }

  function zoom(delta: number) {
    setCamera((current) => ({
      ...current,
      zoom: clamp(current.zoom + delta, 1, 4),
    }));
  }

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    function render() {
      if (!canvas || !ctx) return;

      const { width, height } = canvas.getBoundingClientRect();

      if (!width || !height) return;

      const dpr = window.devicePixelRatio || 1;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.fillStyle = "#101a23";
      ctx.fillRect(0, 0, width, height);

      const p = projection(width, height, camera);

      ctx.save();

      ctx.translate(p.x, p.y);
      ctx.scale(p.scale, p.scale);

      ctx.beginPath();
      ctx.rect(0, 0, MAP_SIZE, MAP_SIZE);
      ctx.clip();

      drawCity(ctx, showGrid, query);

      ctx.restore();
    }

    const observer = new ResizeObserver(render);
    observer.observe(canvas);

    render();

    return () => observer.disconnect();
  }, [camera, showGrid, query]);

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">D</span>
          <span>DispatchLens</span>
        </div>

        <span className="status">
          <i /> Simulation · fictional city
        </span>
      </header>

      <div className="workspace">
        <section className="map-panel" aria-label="City map">
          <div className="map-title">
            <strong>Northline City</strong>
            <span>{DRIVER_COUNT} simulated drivers</span>
          </div>

          <canvas
            ref={canvasRef}
            tabIndex={0}
            aria-label="Interactive fictional city map. Click to select a query. Use arrow keys to pan and Enter to select the map center."
            onClick={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();

              selectPoint(
                screenToWorld(
                  {
                    x: event.clientX - rect.left,
                    y: event.clientY - rect.top,
                  },
                  rect.width,
                  rect.height,
                  camera,
                ),
              );
            }}
            onKeyDown={(event) => {
              const directions: Record<string, [number, number]> = {
                ArrowLeft: [-80, 0],
                ArrowRight: [80, 0],
                ArrowUp: [0, -80],
                ArrowDown: [0, 80],
              };

              const delta = directions[event.key];

              if (delta) {
                event.preventDefault();
                pan(...delta);
              } else if (event.key === "Enter") {
                event.preventDefault();
                selectPoint(camera.center);
              }
            }}
          />

          <div className="map-controls" aria-label="Map controls">
            <button onClick={() => zoom(0.25)} aria-label="Zoom in">
              +
            </button>

            <button onClick={() => zoom(-0.25)} aria-label="Zoom out">
              −
            </button>

            <button onClick={() => setCamera(initialCamera)}>Reset view</button>
          </div>

          <div className="map-legend">
            <span>
              <i className="driver-dot" /> Driver
            </span>

            <span>
              <i className="query-dot" /> Query
            </span>

            <span>{Math.round(camera.zoom * 100)}%</span>
          </div>
        </section>

        <aside className="side-panel">
          <div className="section-heading">
            <h1>Dispatch query</h1>

            <p>Select a position on the map or enter coordinates.</p>
          </div>

          <div className="metrics">
            <div>
              <span>Drivers</span>
              <strong>{DRIVER_COUNT}</strong>
            </div>

            <div>
              <span>Cell size</span>
              <strong>{CELL_SIZE}</strong>
            </div>
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();

              selectPoint({
                x: Number(x),
                y: Number(y),
              });
            }}
          >
            <div className="coordinates">
              <label>
                X coordinate
                <input
                  type="number"
                  min="0"
                  max="999"
                  step="1"
                  required
                  value={x}
                  onChange={(event) => setX(event.target.value)}
                />
              </label>

              <label>
                Y coordinate
                <input
                  type="number"
                  min="0"
                  max="999"
                  step="1"
                  required
                  value={y}
                  onChange={(event) => setY(event.target.value)}
                />
              </label>
            </div>

            <button className="primary" type="submit">
              Set query location
            </button>
          </form>

          <div className="settings">
            <label className="toggle">
              <input
                type="checkbox"
                checked={showGrid}
                onChange={(event) => setShowGrid(event.target.checked)}
              />
              Show spatial grid
            </label>

            <div className="pan-controls" aria-label="Pan controls">
              <button aria-label="Pan left" onClick={() => pan(-80, 0)}>
                ←
              </button>

              <button aria-label="Pan up" onClick={() => pan(0, -80)}>
                ↑
              </button>

              <button aria-label="Pan down" onClick={() => pan(0, 80)}>
                ↓
              </button>

              <button aria-label="Pan right" onClick={() => pan(80, 0)}>
                →
              </button>
            </div>
          </div>

          <section className="trace" aria-live="polite">
            <h2>Query position</h2>

            {query ? (
              <>
                <strong className="query-value">
                  ({query.x}, {query.y})
                </strong>

                <p>
                  Cell ({Math.floor(query.x / CELL_SIZE)},{" "}
                  {Math.floor(query.y / CELL_SIZE)})
                </p>

                <button onClick={() => setQuery(null)}>Clear query</button>
              </>
            ) : (
              <p>No query selected.</p>
            )}

            <p className="pending">
              Nearest-driver search and query replay are not connected yet.
            </p>
          </section>
        </aside>
      </div>
    </main>
  );
}
