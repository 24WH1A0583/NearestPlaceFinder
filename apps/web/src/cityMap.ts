export interface Point {
  x: number;
  y: number;
}

export const MAP_SIZE = 1000;
export const CELL_SIZE = 100;

export interface Camera {
  center: Point;
  zoom: number;
}

export function projection(width: number, height: number, camera: Camera) {
  const scale = (Math.min(width, height) / MAP_SIZE) * camera.zoom;

  return {
    scale,
    x: width / 2 - camera.center.x * scale,
    y: height / 2 - camera.center.y * scale,
  };
}

export function screenToWorld(
  point: Point,
  width: number,
  height: number,
  camera: Camera,
): Point {
  const p = projection(width, height, camera);

  return {
    x: (point.x - p.x) / p.scale,
    y: (point.y - p.y) / p.scale,
  };
}

const drivers: Point[] = Array.from({ length: 260 }, (_, i) => {
  const lane = ((i % 9) + 1) * 100;
  const along = 25 + ((i * 137.51) % 950);
  const offset = (i % 7) - 3;

  return i % 2 === 0
    ? { x: lane + offset, y: along }
    : { x: along, y: lane + offset };
});

export const DRIVER_COUNT = drivers.length;

export function drawCity(
  ctx: CanvasRenderingContext2D,
  showGrid: boolean,
  query: Point | null,
) {
  ctx.fillStyle = "#14212b";
  ctx.fillRect(0, 0, MAP_SIZE, MAP_SIZE);

  // Buildings and blocks
  for (let x = 0; x < 1000; x += 100) {
    for (let y = 0; y < 1000; y += 100) {
      ctx.fillStyle = "#1c303b";
      ctx.fillRect(x + 12, y + 12, 76, 76);

      for (let j = 0; j < 3; j++) {
        ctx.fillStyle = j === 1 ? "#263c47" : "#203640";

        ctx.fillRect(x + 19 + j * 22, y + 20, 15, 25 + ((x + y + j * 11) % 23));

        ctx.fillRect(x + 19 + j * 22, y + 59, 15, 19);
      }
    }
  }

  // Main streets
  ctx.strokeStyle = "#344653";
  ctx.lineWidth = 13;
  ctx.beginPath();

  for (let n = 100; n < 1000; n += 100) {
    ctx.moveTo(n, 0);
    ctx.lineTo(n, 1000);

    ctx.moveTo(0, n);
    ctx.lineTo(1000, n);
  }

  ctx.stroke();

  // City landmarks
  ctx.fillStyle = "#203e39";
  ctx.fillRect(212, 212, 176, 176);

  ctx.fillStyle = "#28434c";
  ctx.fillRect(612, 112, 176, 176);

  ctx.fillStyle = "#36515e";
  ctx.beginPath();
  ctx.ellipse(700, 200, 68, 42, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#aebfc4";
  ctx.font = "600 13px system-ui";
  ctx.textAlign = "center";

  ctx.fillText("NORTH PARK", 300, 300);
  ctx.fillText("CITY ARENA", 700, 200);
  ctx.fillText("CENTRAL", 500, 485);
  ctx.fillText("MARKET DISTRICT", 250, 785);

  // Spatial grid
  if (showGrid) {
    ctx.strokeStyle = "#8da8b55e";
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 7]);
    ctx.beginPath();

    for (let n = 0; n <= 1000; n += CELL_SIZE) {
      ctx.moveTo(n, 0);
      ctx.lineTo(n, 1000);

      ctx.moveTo(0, n);
      ctx.lineTo(1000, n);
    }

    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Available drivers
  ctx.fillStyle = "#b4c9d1";

  for (const driver of drivers) {
    ctx.beginPath();
    ctx.arc(driver.x, driver.y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Selected query
  if (query) {
    if (showGrid) {
      const cellX = Math.floor(query.x / CELL_SIZE) * CELL_SIZE;

      const cellY = Math.floor(query.y / CELL_SIZE) * CELL_SIZE;

      ctx.fillStyle = "#eeb85726";
      ctx.fillRect(cellX, cellY, CELL_SIZE, CELL_SIZE);

      ctx.strokeStyle = "#eeb857";
      ctx.lineWidth = 2;
      ctx.strokeRect(cellX, cellY, CELL_SIZE, CELL_SIZE);
    }

    ctx.strokeStyle = "#f4c46e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(query.x, query.y, 13, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#f4c46e";
    ctx.beginPath();
    ctx.arc(query.x, query.y, 6, 0, Math.PI * 2);
    ctx.fill();
  }
}
