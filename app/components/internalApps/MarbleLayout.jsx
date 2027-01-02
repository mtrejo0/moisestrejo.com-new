"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  TILE_PRESETS,
  UNIT_LABELS,
  buildFlatLayout,
  buildScene,
  cutPlan,
  defaultProject,
  formatArea,
  formatLength,
  fromCm,
  marblePieces,
  pointOnFace,
  roundForUnit,
  summarizeProject,
  tileLayout,
  tilesOnSurface,
  toCm,
} from "./marbleLayout";

const STORAGE_KEY = "marble-layout-v1";
const UNIT_OPTIONS = ["mm", "cm", "m", "in", "ft"];

function newId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function tileShade(col, row, cut) {
  const n = Math.sin(col * 12.9898 + row * 78.233) * 43758.5453;
  const f = n - Math.floor(n);
  const base = cut ? 196 : 228;
  const v = base + Math.floor(f * 14);
  return `rgb(${v}, ${v - 6}, ${v - 14})`;
}

function readStoredProject() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.groups)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function mapPieceRect(item, x, y, w, h) {
  const scaleX = item.sideways ? item.w / item.layout.height : item.w / item.layout.width;
  const scaleY = item.sideways ? item.h / item.layout.width : item.h / item.layout.height;
  if (item.sideways) {
    return {
      x: item.x + y * scaleX,
      y: item.y + x * scaleY,
      w: h * scaleX,
      h: w * scaleY,
    };
  }
  return {
    x: item.x + x * scaleX,
    y: item.y + y * scaleY,
    w: w * scaleX,
    h: h * scaleY,
  };
}

function FlatView({ groups, tile }) {
  const flat = useMemo(() => buildFlatLayout(groups, tile), [groups, tile]);
  const plan = useMemo(() => cutPlan(groups, tile), [groups, tile]);
  const marks = useMemo(() => {
    const map = new Map();
    plan.forEach((group) => {
      group.surfaces.forEach((surface) => {
        surface.cuts.forEach((cut) => {
          map.set(`${surface.id}-${cut.piece.col}-${cut.piece.row}`, cut.mark);
        });
      });
    });
    return map;
  }, [plan]);

  return (
    <div className="overflow-x-auto rounded-xl border border-stone-200 bg-[#f7f4ee]">
      <svg
        viewBox={`0 0 ${flat.width} ${flat.height}`}
        className="h-auto w-full min-w-[320px]"
        role="img"
        aria-label="Flat marble layout"
      >
        {flat.drawings.map((drawing) => (
          <g key={drawing.id}>
            <text x="16" y={drawing.y + 24} fontSize="16" fontWeight="700" fill="#44403c">
              {drawing.name}
            </text>
            {drawing.items.map((item) => {
              const pieces = marblePieces(item.layout);
              return (
                <g key={item.id}>
                  <rect
                    x={item.x}
                    y={item.y}
                    width={item.w}
                    height={item.h}
                    fill="#efeae2"
                  />
                  {pieces.map((piece) => {
                    const full = mapPieceRect(item, piece.x, piece.y, piece.fullW, piece.fullH);
                    const kept = mapPieceRect(item, piece.x, piece.y, piece.keepW, piece.keepH);
                    const mark = marks.get(`${item.id}-${piece.col}-${piece.row}`);
                    return (
                      <g key={`${item.id}-${piece.col}-${piece.row}`}>
                        <rect
                          x={full.x}
                          y={full.y}
                          width={Math.max(full.w - 0.6, 0.4)}
                          height={Math.max(full.h - 0.6, 0.4)}
                          fill={tileShade(piece.col, piece.row, false)}
                          stroke="#c4beb4"
                          strokeWidth="0.6"
                        />
                        {piece.cutW ? (
                          <rect
                            x={item.sideways ? full.x : kept.x + kept.w}
                            y={item.sideways ? kept.y + kept.h : full.y}
                            width={item.sideways ? full.w : Math.max(full.x + full.w - (kept.x + kept.w), 0)}
                            height={item.sideways ? Math.max(full.y + full.h - (kept.y + kept.h), 0) : full.h}
                            fill="rgba(220, 38, 38, 0.18)"
                          />
                        ) : null}
                        {piece.cutH ? (
                          <rect
                            x={item.sideways ? kept.x + kept.w : full.x}
                            y={item.sideways ? full.y : kept.y + kept.h}
                            width={item.sideways ? Math.max(full.x + full.w - (kept.x + kept.w), 0) : full.w}
                            height={item.sideways ? full.h : Math.max(full.y + full.h - (kept.y + kept.h), 0)}
                            fill="rgba(220, 38, 38, 0.18)"
                          />
                        ) : null}
                        {piece.cutW ? (
                          <line
                            x1={item.sideways ? kept.x : item.x + item.w}
                            y1={item.sideways ? item.y + item.h : kept.y}
                            x2={item.sideways ? kept.x + kept.w : item.x + item.w}
                            y2={item.sideways ? item.y + item.h : kept.y + kept.h}
                            stroke="#dc2626"
                            strokeWidth="1.8"
                          />
                        ) : null}
                        {piece.cutH ? (
                          <line
                            x1={item.sideways ? item.x + item.w : kept.x}
                            y1={item.sideways ? kept.y : item.y + item.h}
                            x2={item.sideways ? item.x + item.w : kept.x + kept.w}
                            y2={item.sideways ? kept.y + kept.h : item.y + item.h}
                            stroke="#dc2626"
                            strokeWidth="1.8"
                          />
                        ) : null}
                        {mark && kept.w > 16 && kept.h > 12 ? (
                          <text
                            x={kept.x + kept.w / 2}
                            y={kept.y + kept.h / 2 + 3}
                            fontSize="9"
                            textAnchor="middle"
                            fill="#991b1b"
                          >
                            {mark}
                          </text>
                        ) : null}
                      </g>
                    );
                  })}
                  <rect
                    x={item.x}
                    y={item.y}
                    width={item.w}
                    height={item.h}
                    fill="none"
                    stroke="#78716c"
                    strokeWidth="1.2"
                  />
                  <text x={item.x} y={item.y - 8} fontSize="12" fill="#44403c">
                    {item.name}
                  </text>
                  <text x={item.x} y={item.y + item.visualH + 14} fontSize="11" fill="#57534e">
                    {formatLength(item.layout.width, item.unit)} × {formatLength(item.layout.height, item.unit)}
                    {" · "}
                    {item.layout.count} tiles
                  </text>
                </g>
              );
            })}
          </g>
        ))}
      </svg>
    </div>
  );
}

function View3D({ groups, tile }) {
  const canvasRef = useRef(null);
  const dragRef = useRef(null);
  const [yaw, setYaw] = useState(-0.72);
  const [pitch, setPitch] = useState(0.62);
  const [zoom, setZoom] = useState(1);
  const scene = useMemo(() => buildScene(groups, tile), [groups, tile]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const draw = () => {
      const parent = canvas.parentElement;
      const cssWidth = Math.max(parent?.clientWidth || 640, 320);
      const cssHeight = Math.round(Math.min(560, Math.max(360, cssWidth * 0.62)));
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(cssHeight * dpr);
      canvas.style.width = `${cssWidth}px`;
      canvas.style.height = `${cssHeight}px`;

      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssWidth, cssHeight);
      ctx.fillStyle = "#efeae2";
      ctx.fillRect(0, 0, cssWidth, cssHeight);

      if (!scene.faces.length) {
        ctx.fillStyle = "#57534e";
        ctx.font = "15px sans-serif";
        ctx.fillText("Add a floor or wall to see the 3D view.", 24, 40);
        return;
      }

      const points = [];
      scene.faces.forEach((face) => {
        points.push(pointOnFace(face, 0, 0));
        points.push(pointOnFace(face, face.width, 0));
        points.push(pointOnFace(face, face.width, face.height));
        points.push(pointOnFace(face, 0, face.height));
      });
      const bounds = points.reduce(
        (acc, point) => ({
          minX: Math.min(acc.minX, point.x),
          maxX: Math.max(acc.maxX, point.x),
          minY: Math.min(acc.minY, point.y),
          maxY: Math.max(acc.maxY, point.y),
          minZ: Math.min(acc.minZ, point.z),
          maxZ: Math.max(acc.maxZ, point.z),
        }),
        { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity, minZ: Infinity, maxZ: -Infinity },
      );
      const center = {
        x: (bounds.minX + bounds.maxX) / 2,
        y: (bounds.minY + bounds.maxY) / 2,
        z: (bounds.minZ + bounds.maxZ) / 2,
      };
      const radius = Math.max(
        80,
        Math.hypot(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY, bounds.maxZ - bounds.minZ) / 2,
      );
      const distance = radius * 3.2;
      const focal = Math.min(cssWidth, cssHeight);

      const toCamera = (point) => {
        const x = point.x - center.x;
        const y = point.y - center.y;
        const z = point.z - center.z;
        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);
        const x1 = x * cosY + z * sinY;
        const z1 = -x * sinY + z * cosY;
        const cosP = Math.cos(pitch);
        const sinP = Math.sin(pitch);
        const y2 = y * cosP - z1 * sinP;
        const z2 = y * sinP + z1 * cosP;
        return { x: x1, y: y2, z: z2 };
      };

      const rawProject = (point) => {
        const camera = toCamera(point);
        const depth = distance - camera.z;
        const scale = focal / Math.max(depth, 12);
        return {
          x: camera.x * scale,
          y: -camera.y * scale,
          depth,
        };
      };

      const sample = [];
      scene.faces.forEach((face) => {
        sample.push(rawProject(pointOnFace(face, 0, 0)));
        sample.push(rawProject(pointOnFace(face, face.width, 0)));
        sample.push(rawProject(pointOnFace(face, face.width, face.height)));
        sample.push(rawProject(pointOnFace(face, 0, face.height)));
      });
      scene.labels.forEach((label) => sample.push(rawProject(label)));
      const screen = sample.reduce(
        (acc, point) => ({
          minX: Math.min(acc.minX, point.x),
          maxX: Math.max(acc.maxX, point.x),
          minY: Math.min(acc.minY, point.y),
          maxY: Math.max(acc.maxY, point.y),
        }),
        { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity },
      );
      const spanX = Math.max(screen.maxX - screen.minX, 1);
      const spanY = Math.max(screen.maxY - screen.minY, 1);
      const fit = Math.min((cssWidth - 56) / spanX, (cssHeight - 56) / spanY) * zoom;
      const offsetX = cssWidth / 2 - ((screen.minX + screen.maxX) / 2) * fit;
      const offsetY = cssHeight / 2 - ((screen.minY + screen.maxY) / 2) * fit;

      const project = (point) => {
        const raw = rawProject(point);
        return {
          x: offsetX + raw.x * fit,
          y: offsetY + raw.y * fit,
          depth: raw.depth,
        };
      };

      const drawn = scene.faces
        .map((face) => {
          const corners = [
            pointOnFace(face, 0, 0),
            pointOnFace(face, face.width, 0),
            pointOnFace(face, face.width, face.height),
            pointOnFace(face, 0, face.height),
          ].map(project);
          const depth = corners.reduce((sum, corner) => sum + corner.depth, 0) / corners.length;
          return { face, corners, depth };
        })
        .sort((a, b) => b.depth - a.depth);

      drawn.forEach(({ face }) => {
        const tiles = tilesOnSurface(face.layout);
        tiles.forEach((piece) => {
          const quad = [
            pointOnFace(face, piece.x, piece.y),
            pointOnFace(face, piece.x + piece.w, piece.y),
            pointOnFace(face, piece.x + piece.w, piece.y + piece.h),
            pointOnFace(face, piece.x, piece.y + piece.h),
          ].map(project);
          ctx.beginPath();
          ctx.moveTo(quad[0].x, quad[0].y);
          quad.slice(1).forEach((corner) => ctx.lineTo(corner.x, corner.y));
          ctx.closePath();
          ctx.fillStyle = tileShade(piece.col, piece.row, piece.cut);
          ctx.fill();
          ctx.strokeStyle = "#8d877c";
          ctx.lineWidth = 1;
          ctx.stroke();
        });

        const outline = [
          pointOnFace(face, 0, 0),
          pointOnFace(face, face.width, 0),
          pointOnFace(face, face.width, face.height),
          pointOnFace(face, 0, face.height),
        ].map(project);
        ctx.beginPath();
        ctx.moveTo(outline[0].x, outline[0].y);
        outline.slice(1).forEach((corner) => ctx.lineTo(corner.x, corner.y));
        ctx.closePath();
        ctx.strokeStyle = "#57534e";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      });

      scene.labels.forEach((label) => {
        const point = project(label);
        ctx.fillStyle = "#44403c";
        ctx.font = "600 13px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(label.text, point.x, point.y);
        ctx.textAlign = "left";
      });
    };

    draw();
    const onResize = () => draw();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [scene, yaw, pitch, zoom]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const onWheel = (event) => {
      event.preventDefault();
      setZoom((current) => Math.min(2.8, Math.max(0.45, current * (event.deltaY > 0 ? 0.92 : 1.08))));
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, []);

  const onPointerDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { x: event.clientX, y: event.clientY, yaw, pitch };
  };

  const onPointerMove = (event) => {
    if (!dragRef.current) return;
    const dx = event.clientX - dragRef.current.x;
    const dy = event.clientY - dragRef.current.y;
    setYaw(dragRef.current.yaw + dx * 0.008);
    setPitch(Math.min(1.35, Math.max(0.12, dragRef.current.pitch + dy * 0.008)));
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  return (
    <div className="overflow-hidden rounded-xl border border-stone-200 bg-[#efeae2]">
      <canvas
        ref={canvasRef}
        className="block w-full touch-none cursor-grab active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        aria-label="3D marble layout"
      />
      <p className="border-t border-stone-200 px-3 py-2 text-sm text-stone-600">
        Drag to rotate. Scroll or pinch to zoom.
      </p>
    </div>
  );
}

export default function MarbleLayout() {
  const [project, setProject] = useState(defaultProject);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = readStoredProject();
    if (stored) setProject({ ...defaultProject(), ...stored });
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
  }, [project, ready]);

  const tile = useMemo(
    () => ({
      width: project.tileWidth,
      height: project.tileHeight,
      unit: project.tileUnit,
      rotated: project.rotated,
    }),
    [project.tileWidth, project.tileHeight, project.tileUnit, project.rotated],
  );

  const summary = useMemo(
    () => summarizeProject(project.groups, tile, project.wastePercent),
    [project.groups, tile, project.wastePercent],
  );
  const cuts = useMemo(() => cutPlan(project.groups, tile), [project.groups, tile]);

  const updateProject = (patch) => setProject((current) => ({ ...current, ...patch }));

  const updateGroup = (groupId, patch) => {
    setProject((current) => ({
      ...current,
      groups: current.groups.map((group) => (group.id === groupId ? { ...group, ...patch } : group)),
    }));
  };

  const updateSurface = (groupId, surfaceId, patch) => {
    setProject((current) => ({
      ...current,
      groups: current.groups.map((group) => {
        if (group.id !== groupId) return group;
        return {
          ...group,
          surfaces: group.surfaces.map((surface) =>
            surface.id === surfaceId ? { ...surface, ...patch } : surface,
          ),
        };
      }),
    }));
  };

  const addGroup = () => {
    setProject((current) => ({
      ...current,
      groups: [
        ...current.groups,
        {
          id: newId("room"),
          name: `Room ${current.groups.length + 1}`,
          surfaces: [],
        },
      ],
    }));
  };

  const addSurface = (groupId, kind) => {
    setProject((current) => ({
      ...current,
      groups: current.groups.map((group) => {
        if (group.id !== groupId) return group;
        const count = group.surfaces.filter((surface) => surface.kind === kind).length + 1;
        const unit = group.surfaces[0]?.unit || "m";
        return {
          ...group,
          surfaces: [
            ...group.surfaces,
            {
              id: newId(kind),
              kind,
              name: kind === "floor" ? `Floor ${count}` : `Wall ${count}`,
              width: kind === "floor" ? 4 : 3,
              height: kind === "floor" ? 3 : 2.4,
              unit,
            },
          ],
        };
      }),
    }));
  };

  const removeGroup = (groupId) => {
    setProject((current) => ({
      ...current,
      groups: current.groups.filter((group) => group.id !== groupId),
    }));
  };

  const removeSurface = (groupId, surfaceId) => {
    setProject((current) => ({
      ...current,
      groups: current.groups.map((group) =>
        group.id === groupId
          ? { ...group, surfaces: group.surfaces.filter((surface) => surface.id !== surfaceId) }
          : group,
      ),
    }));
  };

  const changeSurfaceUnit = (groupId, surface, unit) => {
    updateSurface(groupId, surface.id, {
      unit,
      width: roundForUnit(fromCm(toCm(surface.width, surface.unit), unit), unit),
      height: roundForUnit(fromCm(toCm(surface.height, surface.unit), unit), unit),
    });
  };

  const applyPreset = (presetId) => {
    const preset = TILE_PRESETS.find((item) => item.id === presetId) || TILE_PRESETS[0];
    if (preset.id === "custom") {
      updateProject({ tilePreset: "custom" });
      return;
    }
    updateProject({
      tilePreset: preset.id,
      tileWidth: preset.width,
      tileHeight: preset.height,
      tileUnit: preset.unit,
    });
  };

  const tileArea = formatArea(toCm(tile.width, tile.unit) * toCm(tile.height, tile.unit));

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 text-stone-800">
      <section className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold">Marble size</h2>
        <p className="mt-1 text-sm text-stone-600">
          Pick a common slab or enter a custom width and height. Each surface is covered from one corner, and edge pieces count as cut tiles.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {TILE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className={`rounded-full border px-3 py-1.5 text-sm ${
                project.tilePreset === preset.id
                  ? "border-stone-800 bg-stone-800 text-white"
                  : "border-stone-300 bg-white text-stone-700 hover:border-stone-500"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm">
            Width
            <input
              type="number"
              min="0"
              step="any"
              value={project.tileWidth}
              onChange={(event) =>
                updateProject({ tilePreset: "custom", tileWidth: event.target.value })
              }
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
            />
          </label>
          <label className="text-sm">
            Height
            <input
              type="number"
              min="0"
              step="any"
              value={project.tileHeight}
              onChange={(event) =>
                updateProject({ tilePreset: "custom", tileHeight: event.target.value })
              }
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
            />
          </label>
          <label className="text-sm">
            Unit
            <select
              value={project.tileUnit}
              onChange={(event) => updateProject({ tilePreset: "custom", tileUnit: event.target.value })}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
            >
              {UNIT_OPTIONS.map((unit) => (
                <option key={unit} value={unit}>
                  {UNIT_LABELS[unit]}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Waste %
            <input
              type="number"
              min="0"
              step="1"
              value={project.wastePercent}
              onChange={(event) => updateProject({ wastePercent: event.target.value })}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
            />
          </label>
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={project.rotated}
            onChange={(event) => updateProject({ rotated: event.target.checked })}
          />
          Rotate tiles 90°
        </label>
        <p className="mt-2 text-sm text-stone-600">
          One tile covers {tileArea.m2} m² ({tileArea.ft2} ft²).
        </p>
      </section>

      <section className="mt-5 rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Rooms, floors, and walls</h2>
            <p className="mt-1 text-sm text-stone-600">
              Group surfaces into a room, then enter each floor length and width or each wall width and height.
            </p>
          </div>
          <button
            type="button"
            onClick={addGroup}
            className="rounded-lg bg-stone-800 px-3 py-2 text-sm font-medium text-white hover:bg-stone-700"
          >
            Add room
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {project.groups.map((group) => (
            <div key={group.id} className="rounded-lg border border-stone-200 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={group.name}
                  onChange={(event) => updateGroup(group.id, { name: event.target.value })}
                  className="min-w-[10rem] flex-1 rounded-lg border border-stone-300 px-3 py-2 font-medium"
                  aria-label="Room name"
                />
                <button
                  type="button"
                  onClick={() => addSurface(group.id, "floor")}
                  className="rounded-lg border border-stone-300 px-3 py-2 text-sm hover:bg-stone-50"
                >
                  Add floor
                </button>
                <button
                  type="button"
                  onClick={() => addSurface(group.id, "wall")}
                  className="rounded-lg border border-stone-300 px-3 py-2 text-sm hover:bg-stone-50"
                >
                  Add wall
                </button>
                <button
                  type="button"
                  onClick={() => removeGroup(group.id)}
                  className="rounded-lg px-3 py-2 text-sm text-red-700 hover:bg-red-50"
                >
                  Remove room
                </button>
              </div>

              <div className="mt-3 space-y-2">
                {group.surfaces.length === 0 ? (
                  <p className="text-sm text-stone-500">Add a floor or a wall to this room.</p>
                ) : null}
                {group.surfaces.map((surface) => {
                  const layout = tileLayout(surface, tile);
                  return (
                    <div
                      key={surface.id}
                      className="grid gap-2 rounded-lg bg-stone-50 p-2 md:grid-cols-[7rem_1fr_5.5rem_5.5rem_4.5rem_auto]"
                    >
                      <select
                        value={surface.kind}
                        onChange={(event) => updateSurface(group.id, surface.id, { kind: event.target.value })}
                        className="rounded-lg border border-stone-300 px-2 py-2 text-sm"
                        aria-label="Surface type"
                      >
                        <option value="floor">Floor</option>
                        <option value="wall">Wall</option>
                      </select>
                      <input
                        value={surface.name}
                        onChange={(event) => updateSurface(group.id, surface.id, { name: event.target.value })}
                        className="rounded-lg border border-stone-300 px-2 py-2 text-sm"
                        aria-label="Surface name"
                      />
                      <label className="text-xs text-stone-500">
                        {surface.kind === "floor" ? "Length" : "Width"}
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={surface.width}
                          onChange={(event) =>
                            updateSurface(group.id, surface.id, { width: event.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-stone-300 px-2 py-2 text-sm text-stone-800"
                        />
                      </label>
                      <label className="text-xs text-stone-500">
                        {surface.kind === "floor" ? "Width" : "Height"}
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={surface.height}
                          onChange={(event) =>
                            updateSurface(group.id, surface.id, { height: event.target.value })
                          }
                          className="mt-1 w-full rounded-lg border border-stone-300 px-2 py-2 text-sm text-stone-800"
                        />
                      </label>
                      <label className="text-xs text-stone-500">
                        Unit
                        <select
                          value={surface.unit}
                          onChange={(event) => changeSurfaceUnit(group.id, surface, event.target.value)}
                          className="mt-1 w-full rounded-lg border border-stone-300 px-2 py-2 text-sm text-stone-800"
                        >
                          {UNIT_OPTIONS.map((unit) => (
                            <option key={unit} value={unit}>
                              {UNIT_LABELS[unit]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="flex items-end justify-between gap-2 md:flex-col md:items-end">
                        <p className="text-xs text-stone-600">{layout.count} tiles</p>
                        <button
                          type="button"
                          onClick={() => removeSurface(group.id, surface.id)}
                          className="text-sm text-red-700 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-stone-500">Total area</p>
          <p className="mt-1 text-2xl font-semibold">{summary.totalArea.m2} m²</p>
          <p className="text-sm text-stone-600">{summary.totalArea.ft2} ft²</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-stone-500">Floor / wall area</p>
          <p className="mt-1 text-lg font-semibold">{summary.floorArea.m2} m² floor</p>
          <p className="text-sm text-stone-600">{summary.wallArea.m2} m² wall</p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-stone-500">Tiles to cover</p>
          <p className="mt-1 text-2xl font-semibold">{summary.tileCount}</p>
          <p className="text-sm text-stone-600">
            {summary.fullTiles} full, {summary.cutTiles} cut
          </p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
          <p className="text-sm text-stone-500">Order with {summary.wastePercent}% waste</p>
          <p className="mt-1 text-2xl font-semibold">{summary.orderCount}</p>
          <p className="text-sm text-stone-600">tiles</p>
        </div>
      </section>

      <section className="mt-5">
        <h2 className="mb-2 text-lg font-semibold">Flat view</h2>
        <p className="mb-3 text-sm text-stone-600">
          Each room opens flat. Edge marbles hang past the surface, the pale red area is the offcut, and the red line is where to cut.
        </p>
        <FlatView groups={project.groups} tile={tile} />
      </section>

      <section className="mt-5">
        <h2 className="mb-2 text-lg font-semibold">3D view</h2>
        <p className="mb-3 text-sm text-stone-600">
          The finished room, with each cut marble trimmed to the piece that stays. Extra rooms sit side by side.
        </p>
        <View3D groups={project.groups} tile={tile} />
      </section>

      <section className="mt-5 rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
        <h2 className="text-lg font-semibold">Cut list</h2>
        <p className="mt-1 text-sm text-stone-600">
          Each cut marble is marked C1, C2, and so on in the flat view. Measure on that marble from the edge that meets the previous piece, then keep the smaller part.
        </p>
        <div className="mt-4 space-y-4">
          {cuts.map((group) => (
            <div key={group.id}>
              <h3 className="font-semibold text-stone-800">{group.name}</h3>
              <div className="mt-2 space-y-3">
                {group.surfaces.map((surface) => (
                  <div key={surface.id} className="rounded-lg bg-stone-50 p-3">
                    <p className="font-medium">
                      {surface.name} · {surface.fullCount} full
                      {surface.cuts.length ? ` · ${surface.cuts.length} to cut` : " · no cuts"}
                    </p>
                    {surface.cuts.length === 0 ? (
                      <p className="mt-1 text-sm text-stone-600">Every marble on this surface stays full size.</p>
                    ) : (
                      <ul className="mt-2 space-y-2">
                        {surface.cuts.map((cut) => (
                          <li key={cut.id} className="text-sm text-stone-700">
                            <span className="font-semibold text-red-700">{cut.mark}</span>
                            {" · "}
                            column {cut.col}, row {cut.row}
                            {" · "}
                            full {cut.full}, keep {cut.keep}
                            <span className="mt-0.5 block text-stone-600">{cut.how}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-5 overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-stone-50 text-stone-600">
            <tr>
              <th className="px-3 py-2 font-medium">Room</th>
              <th className="px-3 py-2 font-medium">Surface</th>
              <th className="px-3 py-2 font-medium">Size</th>
              <th className="px-3 py-2 font-medium">Area</th>
              <th className="px-3 py-2 font-medium">Tiles</th>
            </tr>
          </thead>
          <tbody>
            {summary.surfaces.map((row) => (
              <tr key={row.surface.id} className="border-t border-stone-100">
                <td className="px-3 py-2">{row.groupName}</td>
                <td className="px-3 py-2">
                  {row.surface.name} ({row.surface.kind})
                </td>
                <td className="px-3 py-2">
                  {formatLength(row.layout.width, row.surface.unit)} × {formatLength(row.layout.height, row.surface.unit)}
                </td>
                <td className="px-3 py-2">{row.area.m2} m²</td>
                <td className="px-3 py-2">{row.layout.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
