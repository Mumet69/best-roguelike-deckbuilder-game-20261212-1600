// map.js — the descent: a branching chart of rooms down the flooded tower.
// Columns run left (the surface) to right (the Ninth Bell). Every node
// links forward to one or two nodes in the next column, so each run is a
// route-planning choice between fights, rest, shops and danger.

export const NODE_TYPES = {
  battle: { label: "Battle", icon: "⚔", blurb: "The drowned choir waits." },
  elite: { label: "Elite", icon: "♛", blurb: "A champion of the deep. Drops a relic." },
  event: { label: "Mystery", icon: "?", blurb: "Something glitters under the water." },
  rest: { label: "Rest", icon: "🔥", blurb: "A dry ledge. Heal, or tune a card." },
  shop: { label: "Shop", icon: "◉", blurb: "The ferryman sells salvage for gold." },
  treasure: { label: "Treasure", icon: "◆", blurb: "A drowned strongbox." },
  boss: { label: "The Ninth Bell", icon: "🔔", blurb: "Ring it, or join the choir." },
};

export const MAP_COLUMNS = 9;

function nodeTypeForColumn(rng, column, totalColumns) {
  if (column === 0) return "battle";
  if (column === totalColumns - 2) return "rest";
  if (column === 4) return rng.weighted([["treasure", 3], ["event", 2], ["shop", 2]]);
  return rng.weighted([
    ["battle", 46], ["event", 16], ["elite", 12],
    ["rest", 10], ["shop", 9], ["treasure", 7],
  ]);
}

export function generateDescentMap(rng) {
  const columns = [];
  let nextId = 1;
  for (let col = 0; col < MAP_COLUMNS; col++) {
    const isBossColumn = col === MAP_COLUMNS - 1;
    const rows = isBossColumn ? 1 : col === 0 ? 3 : rng.int(2, 4);
    const columnNodes = [];
    for (let row = 0; row < rows; row++) {
      columnNodes.push({
        id: nextId++,
        col,
        row,
        rowsInColumn: rows,
        type: isBossColumn ? "boss" : nodeTypeForColumn(rng, col, MAP_COLUMNS),
        links: [],
        visited: false,
      });
    }
    columns.push(columnNodes);
  }
  // Link each node forward; then repair so every next-column node is
  // reachable from at least one node behind it.
  for (let col = 0; col < MAP_COLUMNS - 1; col++) {
    const here = columns[col];
    const next = columns[col + 1];
    for (const node of here) {
      const centre = next.length === 1 ? 0 : Math.round((node.row / Math.max(1, here.length - 1)) * (next.length - 1));
      const targets = new Set([centre]);
      if (next.length > 1 && rng.chance(0.65)) {
        targets.add(Math.max(0, Math.min(next.length - 1, centre + rng.pick([-1, 1]))));
      }
      node.links = [...targets].sort((a, b) => a - b).map((r) => next[r].id);
    }
    for (const target of next) {
      const linked = here.some((n) => n.links.includes(target.id));
      if (!linked) {
        const donor = here[rng.int(0, here.length - 1)];
        donor.links.push(target.id);
        donor.links.sort((a, b) => a - b);
      }
    }
  }
  return { columns, totalColumns: MAP_COLUMNS };
}

export function findMapNode(map, id) {
  for (const column of map.columns) {
    for (const node of column) if (node.id === id) return node;
  }
  return null;
}

export function availableNodeIds(map, currentNodeId) {
  if (currentNodeId == null) return map.columns[0].map((n) => n.id);
  const current = findMapNode(map, currentNodeId);
  return current ? current.links.slice() : [];
}

// Pixel position of a node inside the map panel (panel is 1120x470).
export function mapNodePosition(node) {
  const x = 70 + node.col * 122;
  const spread = node.rowsInColumn === 1 ? 0 : 330;
  const y = node.rowsInColumn === 1
    ? 235
    : 70 + (node.row / (node.rowsInColumn - 1)) * spread;
  return { x, y };
}
