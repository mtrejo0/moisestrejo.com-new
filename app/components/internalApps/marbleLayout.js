export const UNITS = {
  mm: 0.1,
  cm: 1,
  m: 100,
  in: 2.54,
  ft: 30.48,
};

export const UNIT_LABELS = {
  mm: "mm",
  cm: "cm",
  m: "m",
  in: "in",
  ft: "ft",
};

export const TILE_PRESETS = [
  { id: "60x60", label: "60 × 60 cm", width: 60, height: 60, unit: "cm" },
  { id: "60x120", label: "60 × 120 cm", width: 60, height: 120, unit: "cm" },
  { id: "120x120", label: "120 × 120 cm", width: 120, height: 120, unit: "cm" },
  { id: "30x60", label: "30 × 60 cm", width: 30, height: 60, unit: "cm" },
  { id: "1x1ft", label: "1 × 1 ft", width: 1, height: 1, unit: "ft" },
  { id: "12x24in", label: "12 × 24 in", width: 12, height: 24, unit: "in" },
  { id: "custom", label: "Custom", width: 60, height: 60, unit: "cm" },
];

export function toCm(value, unit) {
  const amount = Number(value);
  if (!Number.isFinite(amount) || !UNITS[unit]) return 0;
  return amount * UNITS[unit];
}

export function fromCm(cm, unit) {
  if (!UNITS[unit]) return 0;
  return cm / UNITS[unit];
}

export function roundForUnit(value, unit) {
  const digits = unit === "m" || unit === "ft" ? 3 : unit === "in" ? 2 : 1;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function formatLength(cm, unit) {
  if (!(cm > 0)) return `0 ${UNIT_LABELS[unit] || "cm"}`;
  const value = roundForUnit(fromCm(cm, unit), unit);
  return `${value} ${UNIT_LABELS[unit] || unit}`;
}

export function formatArea(cm2) {
  const m2 = cm2 / 10000;
  const ft2 = cm2 / (30.48 * 30.48);
  return {
    m2: Math.round(m2 * 100) / 100,
    ft2: Math.round(ft2 * 100) / 100,
  };
}

export function surfaceSizeCm(surface) {
  return {
    width: toCm(surface.width, surface.unit),
    height: toCm(surface.height, surface.unit),
  };
}

export function tileSizeCm(tile) {
  const width = toCm(tile.width, tile.unit);
  const height = toCm(tile.height, tile.unit);
  if (tile.rotated) return { width: height, height: width };
  return { width, height };
}

export function tileLayout(surface, tile) {
  const size = surfaceSizeCm(surface);
  const piece = tileSizeCm(tile);
  if (!(size.width > 0 && size.height > 0 && piece.width > 0 && piece.height > 0)) {
    return {
      width: size.width,
      height: size.height,
      tileWidth: piece.width,
      tileHeight: piece.height,
      cols: 0,
      rows: 0,
      count: 0,
      full: 0,
      cut: 0,
      areaCm2: 0,
    };
  }

  const cols = Math.ceil(size.width / piece.width - 1e-9);
  const rows = Math.ceil(size.height / piece.height - 1e-9);
  const fullCols = Math.floor(size.width / piece.width + 1e-9);
  const fullRows = Math.floor(size.height / piece.height + 1e-9);
  const count = cols * rows;
  const full = fullCols * fullRows;

  return {
    width: size.width,
    height: size.height,
    tileWidth: piece.width,
    tileHeight: piece.height,
    cols,
    rows,
    count,
    full,
    cut: count - full,
    areaCm2: size.width * size.height,
  };
}

function roundCm(value) {
  return Math.round(value * 10) / 10;
}

export function formatCutLength(cm, tileUnit) {
  const cmText = `${roundCm(cm)} cm`;
  if (!tileUnit || tileUnit === "cm") return cmText;
  return `${cmText} (${formatLength(cm, tileUnit)})`;
}

export function layoutOverhang(layout) {
  if (!layout.cols || !layout.rows) return { x: 0, y: 0 };
  return {
    x: Math.max(0, layout.cols * layout.tileWidth - layout.width),
    y: Math.max(0, layout.rows * layout.tileHeight - layout.height),
  };
}

export function marblePieces(layout) {
  const pieces = [];
  if (!layout.cols || !layout.rows) return pieces;

  for (let row = 0; row < layout.rows; row += 1) {
    for (let col = 0; col < layout.cols; col += 1) {
      const x = col * layout.tileWidth;
      const y = row * layout.tileHeight;
      const keepW = Math.min(layout.tileWidth, layout.width - x);
      const keepH = Math.min(layout.tileHeight, layout.height - y);
      if (keepW <= 0.05 || keepH <= 0.05) continue;
      const cutW = keepW < layout.tileWidth - 0.05;
      const cutH = keepH < layout.tileHeight - 0.05;
      pieces.push({
        col,
        row,
        x,
        y,
        fullW: layout.tileWidth,
        fullH: layout.tileHeight,
        keepW,
        keepH,
        offcutW: cutW ? layout.tileWidth - keepW : 0,
        offcutH: cutH ? layout.tileHeight - keepH : 0,
        cut: cutW || cutH,
        cutW,
        cutH,
      });
    }
  }
  return pieces;
}

export function tilesOnSurface(layout) {
  return marblePieces(layout).map((piece) => ({
    x: piece.x,
    y: piece.y,
    w: piece.keepW,
    h: piece.keepH,
    cut: piece.cut,
    col: piece.col,
    row: piece.row,
  }));
}

function axisName(surface, axis) {
  if (surface.kind === "floor") return axis === "width" ? "length" : "width";
  return axis === "width" ? "width" : "height";
}

export function cutInstruction(piece, surface, tileUnit) {
  const widthAxis = axisName(surface, "width");
  const heightAxis = axisName(surface, "height");
  const full = `${formatCutLength(piece.fullW, tileUnit)} × ${formatCutLength(piece.fullH, tileUnit)}`;
  const keep = `${formatCutLength(piece.keepW, tileUnit)} × ${formatCutLength(piece.keepH, tileUnit)}`;

  if (!piece.cut) {
    return {
      full,
      keep,
      how: `No cut. Place the full ${full} marble.`,
    };
  }

  const steps = [];
  if (piece.cutW) {
    steps.push(
      `On this marble, measure ${formatCutLength(piece.keepW, tileUnit)} along the ${widthAxis} from the edge that continues the row, then cut straight and parallel to the ${heightAxis}.`,
    );
  }
  if (piece.cutH) {
    steps.push(
      `On this marble, measure ${formatCutLength(piece.keepH, tileUnit)} along the ${heightAxis} from the edge that continues the column, then cut straight and parallel to the ${widthAxis}.`,
    );
  }
  steps.push(`Keep the ${keep} piece.`);
  if (piece.cutW) {
    steps.push(
      `The ${widthAxis} offcut is ${formatCutLength(piece.offcutW, tileUnit)} × ${formatCutLength(piece.fullH, tileUnit)}.`,
    );
  }
  if (piece.cutH) {
    steps.push(
      `The ${heightAxis} offcut is ${formatCutLength(piece.keepW, tileUnit)} × ${formatCutLength(piece.offcutH, tileUnit)}.`,
    );
  }

  return { full, keep, how: steps.join(" ") };
}

export function cutPlan(groups, tile) {
  const tileUnit = tile.unit;
  return groups.map((group) => ({
    id: group.id,
    name: group.name,
    surfaces: group.surfaces.map((surface) => {
      const layout = tileLayout(surface, tile);
      const pieces = marblePieces(layout);
      let cutNumber = 0;
      const cuts = [];
      let fullCount = 0;
      for (const piece of pieces) {
        if (!piece.cut) {
          fullCount += 1;
          continue;
        }
        cutNumber += 1;
        const detail = cutInstruction(piece, surface, tileUnit);
        cuts.push({
          id: `${surface.id}-${piece.col}-${piece.row}`,
          mark: `C${cutNumber}`,
          col: piece.col + 1,
          row: piece.row + 1,
          ...detail,
          piece,
        });
      }
      return {
        id: surface.id,
        name: surface.name,
        kind: surface.kind,
        layout,
        fullCount,
        cuts,
      };
    }),
  }));
}

export function summarizeProject(groups, tile, wastePercent) {
  const waste = Math.max(0, Number(wastePercent) || 0);
  const surfaces = [];
  let floorArea = 0;
  let wallArea = 0;
  let tileCount = 0;
  let fullTiles = 0;
  let cutTiles = 0;

  for (const group of groups) {
    for (const surface of group.surfaces) {
      const layout = tileLayout(surface, tile);
      const area = formatArea(layout.areaCm2);
      if (surface.kind === "floor") floorArea += layout.areaCm2;
      else wallArea += layout.areaCm2;
      tileCount += layout.count;
      fullTiles += layout.full;
      cutTiles += layout.cut;
      surfaces.push({
        groupId: group.id,
        groupName: group.name,
        surface,
        layout,
        area,
      });
    }
  }

  const orderCount = Math.ceil(tileCount * (1 + waste / 100) - 1e-9);
  return {
    surfaces,
    floorArea: formatArea(floorArea),
    wallArea: formatArea(wallArea),
    totalArea: formatArea(floorArea + wallArea),
    tileCount,
    fullTiles,
    cutTiles,
    wastePercent: waste,
    orderCount,
  };
}

function facePoint(face, u, v) {
  const width = face.width || 1;
  const height = face.height || 1;
  return {
    x: face.origin.x + face.uAxis.x * (u / width) + face.vAxis.x * (v / height),
    y: face.origin.y + face.uAxis.y * (u / width) + face.vAxis.y * (v / height),
    z: face.origin.z + face.uAxis.z * (u / width) + face.vAxis.z * (v / height),
  };
}

export function pointOnFace(face, u, v) {
  return facePoint(face, u, v);
}

function makeFace({ id, name, kind, groupName, origin, uAxis, vAxis, width, height, surface, layout }) {
  return {
    id,
    name,
    kind,
    groupName,
    origin,
    uAxis,
    vAxis,
    width,
    height,
    surface,
    layout,
  };
}

export function buildScene(groups, tile) {
  const faces = [];
  const labels = [];
  let cursorX = 0;
  const gap = 90;

  groups.forEach((group, groupIndex) => {
    const floors = group.surfaces.filter((surface) => surface.kind === "floor");
    const walls = group.surfaces.filter((surface) => surface.kind === "wall");
    const primary = floors[0];
    const primarySize = primary ? surfaceSizeCm(primary) : null;
    const wallWidths = walls.map((wall) => surfaceSizeCm(wall).width).filter((width) => width > 0);
    const roomWidth = primarySize?.width > 0 ? primarySize.width : Math.max(180, ...wallWidths, 0);
    const roomDepth = primarySize?.height > 0 ? primarySize.height : 180;
    const originX = cursorX;

    floors.forEach((floor, floorIndex) => {
      const size = surfaceSizeCm(floor);
      if (!(size.width > 0 && size.height > 0)) return;
      const x = floorIndex === 0 ? originX : originX + roomWidth + 36 + (floorIndex - 1) * (size.width + 36);
      const layout = tileLayout(floor, tile);
      faces.push(
        makeFace({
          id: floor.id,
          name: floor.name || "Floor",
          kind: "floor",
          groupName: group.name,
          origin: { x, y: 0, z: 0 },
          uAxis: { x: size.width, y: 0, z: 0 },
          vAxis: { x: 0, y: 0, z: size.height },
          width: size.width,
          height: size.height,
          surface: floor,
          layout,
        }),
      );
    });

    walls.forEach((wall, wallIndex) => {
      const size = surfaceSizeCm(wall);
      if (!(size.width > 0 && size.height > 0)) return;
      const layout = tileLayout(wall, tile);
      const side = wallIndex % 4;
      const extra = wallIndex >= 4;
      let origin;
      let uAxis;
      const vAxis = { x: 0, y: size.height, z: 0 };

      if (extra) {
        const extraIndex = wallIndex - 4;
        origin = {
          x: originX + extraIndex * (size.width + 24),
          y: 0,
          z: roomDepth + 50,
        };
        uAxis = { x: size.width, y: 0, z: 0 };
      } else if (side === 0) {
        origin = { x: originX, y: 0, z: 0 };
        uAxis = { x: size.width, y: 0, z: 0 };
      } else if (side === 1) {
        origin = { x: originX + roomWidth, y: 0, z: 0 };
        uAxis = { x: 0, y: 0, z: size.width };
      } else if (side === 2) {
        origin = { x: originX + size.width, y: 0, z: roomDepth };
        uAxis = { x: -size.width, y: 0, z: 0 };
      } else {
        origin = { x: originX, y: 0, z: size.width };
        uAxis = { x: 0, y: 0, z: -size.width };
      }

      faces.push(
        makeFace({
          id: wall.id,
          name: wall.name || `Wall ${wallIndex + 1}`,
          kind: "wall",
          groupName: group.name,
          origin,
          uAxis,
          vAxis,
          width: size.width,
          height: size.height,
          surface: wall,
          layout,
        }),
      );
    });

    const extraFloorSpan = floors.slice(1).reduce((sum, floor) => {
      const size = surfaceSizeCm(floor);
      return sum + Math.max(size.width, 0) + 36;
    }, 0);
    const groupWidth = Math.max(roomWidth, 120) + extraFloorSpan;
    labels.push({
      text: group.name || `Group ${groupIndex + 1}`,
      x: originX + roomWidth / 2,
      y: Math.max(40, ...walls.map((wall) => surfaceSizeCm(wall).height), 0) + 28,
      z: roomDepth / 2,
    });
    cursorX += groupWidth + gap;
  });

  return { faces, labels, width: Math.max(cursorX - gap, 120) };
}

export function buildFlatLayout(groups, tile) {
  const drawings = [];
  let cursorY = 0;

  groups.forEach((group, groupIndex) => {
    const floors = group.surfaces.filter((surface) => surface.kind === "floor");
    const walls = group.surfaces.filter((surface) => surface.kind === "wall");
    const primary = floors[0];
    const primaryLayout = primary ? tileLayout(primary, tile) : null;
    const roomWidth = primaryLayout?.width > 0 ? primaryLayout.width : 180;
    const roomDepth = primaryLayout?.height > 0 ? primaryLayout.height : 160;
    const wallLayouts = walls.map((wall) => ({ wall, layout: tileLayout(wall, tile) }));
    const back = wallLayouts[0];
    const right = wallLayouts[1];
    const front = wallLayouts[2];
    const left = wallLayouts[3];
    const extras = wallLayouts.slice(4);

    const visual = (layout, sideways) => {
      const overhang = layoutOverhang(layout);
      const surfaceW = sideways ? layout.height : layout.width;
      const surfaceH = sideways ? layout.width : layout.height;
      const overRight = sideways ? overhang.y : overhang.x;
      const overBottom = sideways ? overhang.x : overhang.y;
      return {
        surfaceW,
        surfaceH,
        overRight,
        overBottom,
        visualW: surfaceW + overRight,
        visualH: surfaceH + overBottom,
      };
    };

    const pad = 28;
    const gap = 52;
    const leftBox = left?.layout.width > 0 ? visual(left.layout, true) : null;
    const rightBox = right?.layout.width > 0 ? visual(right.layout, true) : null;
    const backBox = back?.layout.height > 0 ? visual(back.layout, false) : null;
    const frontBox = front?.layout.height > 0 ? visual(front.layout, false) : null;
    const floorBox = primaryLayout?.width > 0 ? visual(primaryLayout, false) : null;
    const leftW = leftBox?.visualW || 0;
    const rightW = rightBox?.visualW || 0;
    const backH = backBox?.visualH || 0;
    const frontH = frontBox?.visualH || 0;
    const floorW = floorBox?.surfaceW || roomWidth;
    const floorH = floorBox?.surfaceH || roomDepth;
    const floorVisualW = floorBox?.visualW || floorW;
    const floorVisualH = floorBox?.visualH || floorH;

    const originX = pad + leftW + gap;
    const originY = cursorY + 52 + (backH > 0 ? backH + gap : 18);
    const blockWidth = originX + floorVisualW + gap + rightW + pad;
    const items = [];

    const pushSurface = (surface, layout, x, y, sideways, label) => {
      const box = visual(layout, sideways);
      if (!(box.surfaceW > 0 && box.surfaceH > 0 && layout.count > 0)) return box;
      items.push({
        id: surface.id,
        kind: surface.kind,
        name: label || surface.name,
        x,
        y,
        w: box.surfaceW,
        h: box.surfaceH,
        visualW: box.visualW,
        visualH: box.visualH,
        sideways,
        layout,
        unit: surface.unit,
      });
      return box;
    };

    if (primary && primaryLayout) {
      pushSurface(primary, primaryLayout, originX, originY, false, primary.name || "Floor");
    }

    if (back && backBox) {
      pushSurface(
        back.wall,
        back.layout,
        originX,
        originY - gap - backBox.visualH,
        false,
        back.wall.name || "Back wall",
      );
    }
    if (front && frontBox) {
      pushSurface(
        front.wall,
        front.layout,
        originX,
        originY + floorVisualH + gap,
        false,
        front.wall.name || "Front wall",
      );
    }
    if (left && leftBox) {
      pushSurface(
        left.wall,
        left.layout,
        originX - gap - leftBox.visualW,
        originY,
        true,
        left.wall.name || "Left wall",
      );
    }
    if (right && rightBox) {
      pushSurface(
        right.wall,
        right.layout,
        originX + floorVisualW + gap,
        originY,
        true,
        right.wall.name || "Right wall",
      );
    }

    let extraX = pad;
    let extraY = originY + floorVisualH + gap + frontH + 28;
    let extraRowH = 0;
    const placeExtra = (surface, layout, label) => {
      if (!(layout.width > 0 && layout.height > 0)) return;
      const box = visual(layout, false);
      if (extraX > pad && extraX + box.visualW > Math.max(blockWidth - pad, 320)) {
        extraX = pad;
        extraY += extraRowH + 28;
        extraRowH = 0;
      }
      pushSurface(surface, layout, extraX, extraY, false, label);
      extraX += box.visualW + 36;
      extraRowH = Math.max(extraRowH, box.visualH);
    };

    floors.slice(1).forEach((floor, index) => {
      placeExtra(floor, tileLayout(floor, tile), floor.name || `Floor ${index + 2}`);
    });
    extras.forEach((entry, index) => {
      placeExtra(entry.wall, entry.layout, entry.wall.name || `Wall ${index + 5}`);
    });

    const contentBottom = items.reduce((max, item) => Math.max(max, item.y + item.visualH), originY);
    const height = contentBottom + 28;
    drawings.push({
      id: group.id,
      name: group.name || `Group ${groupIndex + 1}`,
      y: cursorY,
      width: Math.max(blockWidth, extraX + pad, 280),
      height: height - cursorY,
      items,
    });
    cursorY = height + 28;
  });

  const width = drawings.reduce((max, drawing) => Math.max(max, drawing.width), 320);
  return { drawings, width, height: Math.max(cursorY, 180) };
}

export function defaultProject() {
  return {
    groups: [
      {
        id: "room-1",
        name: "Room 1",
        surfaces: [
          { id: "floor-1", kind: "floor", name: "Floor", width: 4, height: 3, unit: "m" },
          { id: "wall-1", kind: "wall", name: "Back wall", width: 4, height: 2.4, unit: "m" },
          { id: "wall-2", kind: "wall", name: "Right wall", width: 3, height: 2.4, unit: "m" },
          { id: "wall-3", kind: "wall", name: "Front wall", width: 4, height: 2.4, unit: "m" },
          { id: "wall-4", kind: "wall", name: "Left wall", width: 3, height: 2.4, unit: "m" },
        ],
      },
    ],
    tilePreset: "60x60",
    tileWidth: 60,
    tileHeight: 60,
    tileUnit: "cm",
    rotated: false,
    wastePercent: 10,
  };
}
