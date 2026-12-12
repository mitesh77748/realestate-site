import {
  computeWalls,
  isOutdoor,
  planBounds,
  roomLevel,
  solidPieces,
  WALL_THICKNESS,
} from "@/lib/plan-geometry";
import type { FloorPlan, Room } from "@/lib/types";

const fill = (r: Room) => {
  if (r.type === "pool") return "#cfe8f3";
  if (isOutdoor(r)) return "#e8eee2";
  if (["bathroom", "powder", "laundry", "kitchen"].includes(r.type))
    return "#eef2f4";
  return "#f7f3ec";
};

/** 2D floor plan drawn from the same data as the 3D tour. */
export function FloorPlanDrawing({ plan }: { plan: FloorPlan }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {plan.levels.map((name, level) => {
        const rooms = plan.rooms.filter((r) => roomLevel(r) === level);
        const b = planBounds(plan, level);
        const runs = computeWalls(plan, level);
        const pad = 1.2;
        const vb = `${b.minX - pad} ${b.minZ - pad} ${b.w + pad * 2} ${b.d + pad * 2 + 1}`;
        const totalArea = rooms
          .filter((r) => !isOutdoor(r))
          .reduce((s, r) => s + r.w * r.d, 0);
        return (
          <figure key={name} className="card p-4">
            <figcaption className="mb-2 flex items-baseline justify-between px-1">
              <span className="font-semibold">{name}</span>
              <span className="text-xs text-muted">
                ≈ {Math.round(totalArea * 10.764).toLocaleString("en-IN")} sq ft
                indoor
              </span>
            </figcaption>
            <svg
              viewBox={vb}
              className="h-auto w-full"
              role="img"
              aria-label={`Floor plan: ${name}`}
            >
              {rooms.map((r) => (
                <rect
                  key={r.id}
                  x={r.x}
                  y={r.z}
                  width={r.w}
                  height={r.d}
                  fill={fill(r)}
                  stroke={isOutdoor(r) ? "#9fb08f" : "none"}
                  strokeWidth={0.05}
                  strokeDasharray={isOutdoor(r) ? "0.25 0.2" : undefined}
                />
              ))}
              {runs.map((run, i) => (
                <g key={i}>
                  {solidPieces(run).map(([a, c], j) =>
                    run.orient === "h" ? (
                      <line
                        key={j}
                        x1={a}
                        y1={run.coord}
                        x2={c}
                        y2={run.coord}
                        stroke="#0f1b2d"
                        strokeWidth={WALL_THICKNESS * 1.3}
                        strokeLinecap="square"
                      />
                    ) : (
                      <line
                        key={j}
                        x1={run.coord}
                        y1={a}
                        x2={run.coord}
                        y2={c}
                        stroke="#0f1b2d"
                        strokeWidth={WALL_THICKNESS * 1.3}
                        strokeLinecap="square"
                      />
                    ),
                  )}
                  {run.openings.map((o, j) => {
                    const a = o.center - o.width / 2;
                    const c = o.center + o.width / 2;
                    const color =
                      o.kind === "window"
                        ? "#7fb6d3"
                        : o.kind === "entrance"
                          ? "#b8925a"
                          : "#d8cfbf";
                    const w = o.kind === "window" ? 0.12 : 0.06;
                    return run.orient === "h" ? (
                      <line
                        key={`o${j}`}
                        x1={a}
                        y1={run.coord}
                        x2={c}
                        y2={run.coord}
                        stroke={color}
                        strokeWidth={w}
                      />
                    ) : (
                      <line
                        key={`o${j}`}
                        x1={run.coord}
                        y1={a}
                        x2={run.coord}
                        y2={c}
                        stroke={color}
                        strokeWidth={w}
                      />
                    );
                  })}
                </g>
              ))}
              {rooms.map((r) => {
                const small = Math.min(r.w, r.d) < 3;
                return (
                  <g
                    key={`t${r.id}`}
                    textAnchor="middle"
                    fontFamily="var(--font-sans)"
                  >
                    <text
                      x={r.x + r.w / 2}
                      y={r.z + r.d / 2 - (small ? 0.05 : 0.1)}
                      fontSize={small ? 0.32 : 0.42}
                      fontWeight={600}
                      fill="#0f1b2d"
                    >
                      {r.name}
                    </text>
                    <text
                      x={r.x + r.w / 2}
                      y={r.z + r.d / 2 + (small ? 0.35 : 0.5)}
                      fontSize={small ? 0.26 : 0.32}
                      fill="#667085"
                    >
                      {r.w} × {r.d} m
                    </text>
                  </g>
                );
              })}
              {/* 5 m scale bar */}
              <g transform={`translate(${b.minX} ${b.maxZ + pad - 0.1})`}>
                <line
                  x1={0}
                  y1={0.3}
                  x2={5}
                  y2={0.3}
                  stroke="#0f1b2d"
                  strokeWidth={0.06}
                />
                <line
                  x1={0}
                  y1={0.15}
                  x2={0}
                  y2={0.45}
                  stroke="#0f1b2d"
                  strokeWidth={0.06}
                />
                <line
                  x1={5}
                  y1={0.15}
                  x2={5}
                  y2={0.45}
                  stroke="#0f1b2d"
                  strokeWidth={0.06}
                />
                <text x={5.3} y={0.42} fontSize={0.32} fill="#667085">
                  5 m
                </text>
              </g>
            </svg>
          </figure>
        );
      })}
    </div>
  );
}
