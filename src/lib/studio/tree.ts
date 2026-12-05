import type { StudioNode, StudioNodeType, StudioStyleProps } from "@/lib/studio/types";

const CONTAINER_TYPES = new Set<StudioNodeType>([
  "section",
  "container",
  "grid",
  "column",
  "card",
]);

/** Generates a collision-safe node identifier. */
export function makeNodeId(prefix = "nd"): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

/** Returns true when the given node type accepts nested children. */
export function isContainerNodeType(type: StudioNodeType): boolean {
  return CONTAINER_TYPES.has(type);
}

/** Deep-clones a node sub-tree while regenerating unique IDs if requested. */
export function cloneSubtree(node: StudioNode, regenerateIds = true): StudioNode {
  const cloned: StudioNode = JSON.parse(JSON.stringify(node)) as StudioNode;
  if (!regenerateIds) return cloned;

  const reassign = (item: StudioNode): StudioNode => ({
    ...item,
    id: makeNodeId(item.type.slice(0, 3)),
    children: (item.children || []).map(reassign),
  });
  return reassign(cloned);
}

/** Deep-clones an entire root node list cleanly. */
export function cloneNodes(nodes: StudioNode[]): StudioNode[] {
  return JSON.parse(JSON.stringify(nodes)) as StudioNode[];
}

/** Finds a node anywhere in the tree by ID. */
export function findNodeById(nodes: StudioNode[], id: string): StudioNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    if (node.children?.length) {
      const hit = findNodeById(node.children, id);
      if (hit) return hit;
    }
  }
  return null;
}

/** Returns the ordered ancestry path from top-level section down to target node. */
export function findNodePath(nodes: StudioNode[], targetId: string): StudioNode[] {
  for (const node of nodes) {
    if (node.id === targetId) return [node];
    if (node.children?.length) {
      const childPath = findNodePath(node.children, targetId);
      if (childPath.length > 0) return [node, ...childPath];
    }
  }
  return [];
}

/** Finds the parent node of a given node ID, or null when at document root. */
export function findParentNode(
  nodes: StudioNode[],
  childId: string
): StudioNode | null {
  for (const node of nodes) {
    if (node.children?.some((c) => c.id === childId)) return node;
    if (node.children?.length) {
      const nested = findParentNode(node.children, childId);
      if (nested) return nested;
    }
  }
  return null;
}

/** Checks whether `candidateDescendantId` lives inside `ancestorId`'s subtree. */
export function isDescendant(
  nodes: StudioNode[],
  ancestorId: string,
  candidateDescendantId: string
): boolean {
  const ancestor = findNodeById(nodes, ancestorId);
  if (!ancestor) return false;
  return Boolean(findNodeById(ancestor.children || [], candidateDescendantId));
}

/** Immutably updates a node matching `id`. */
export function updateNode(
  nodes: StudioNode[],
  id: string,
  updater: (node: StudioNode) => StudioNode
): StudioNode[] {
  let changed = false;
  const next = nodes.map((node) => {
    if (node.id === id) {
      changed = true;
      return updater(node);
    }
    if (node.children?.length) {
      const nextChildren = updateNode(node.children, id, updater);
      if (nextChildren !== node.children) {
        changed = true;
        return { ...node, children: nextChildren };
      }
    }
    return node;
  });
  return changed ? next : nodes;
}

/** Immutably inserts `newNode` inside `targetParentId` (or root if null) at `index`. */
export function insertNode(
  nodes: StudioNode[],
  targetParentId: string | null,
  index: number | null,
  newNode: StudioNode
): StudioNode[] {
  if (!targetParentId) {
    const arr = [...nodes];
    const insertAt =
      index === null ? arr.length : Math.max(0, Math.min(index, arr.length));
    arr.splice(insertAt, 0, newNode);
    return arr;
  }

  return nodes.map((node) => {
    if (node.id === targetParentId) {
      const arr = [...(node.children || [])];
      const insertAt =
        index === null ? arr.length : Math.max(0, Math.min(index, arr.length));
      arr.splice(insertAt, 0, newNode);
      return { ...node, children: arr };
    }
    if (node.children?.length) {
      return {
        ...node,
        children: insertNode(node.children, targetParentId, index, newNode),
      };
    }
    return node;
  });
}

/** Removes a node by ID and returns both the updated tree and removed subtree. */
export function detachNode(
  nodes: StudioNode[],
  targetId: string
): { next: StudioNode[]; removed: StudioNode | null } {
  let removed: StudioNode | null = null;

  const filterTree = (list: StudioNode[]): StudioNode[] => {
    const out: StudioNode[] = [];
    for (const node of list) {
      if (node.id === targetId) {
        removed = node;
        continue;
      }
      if (node.children?.length) {
        const nextChildren = filterTree(node.children);
        if (nextChildren !== node.children) {
          out.push({ ...node, children: nextChildren });
          continue;
        }
      }
      out.push(node);
    }
    return out;
  };

  return { next: filterTree(nodes), removed };
}

/** Duplicates a node immediately after itself with fresh IDs on all descendants. */
export function duplicateNode(nodes: StudioNode[], targetId: string): StudioNode[] {
  const duplicateInList = (list: StudioNode[]): { arr: StudioNode[]; done: boolean } => {
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === targetId) {
        const copy = cloneSubtree(list[i], true);
        copy.name = `${copy.name} Copy`;
        const arr = [...list];
        arr.splice(i + 1, 0, copy);
        return { arr, done: true };
      }
      if (list[i].children?.length) {
        const childRes = duplicateInList(list[i].children);
        if (childRes.done) {
          const arr = [...list];
          arr[i] = { ...list[i], children: childRes.arr };
          return { arr, done: true };
        }
      }
    }
    return { arr: list, done: false };
  };

  return duplicateInList(nodes).arr;
}

/** Moves an existing node cleanly to a new parent and position, guarding against cycles. */
export function moveNode(
  nodes: StudioNode[],
  sourceId: string,
  targetParentId: string | null,
  targetIndex: number | null
): StudioNode[] {
  if (sourceId === targetParentId) return nodes;
  if (targetParentId && isDescendant(nodes, sourceId, targetParentId)) {
    return nodes;
  }

  const parentBefore = findParentNode(nodes, sourceId);
  const siblingListBefore = parentBefore ? parentBefore.children : nodes;
  const oldIndex = siblingListBefore.findIndex((n) => n.id === sourceId);

  const { next, removed } = detachNode(nodes, sourceId);
  if (!removed) return nodes;

  let adjustedIndex = targetIndex;
  if (
    adjustedIndex !== null &&
    (parentBefore?.id ?? null) === targetParentId &&
    oldIndex !== -1 &&
    oldIndex < adjustedIndex
  ) {
    adjustedIndex = Math.max(0, adjustedIndex - 1);
  }

  return insertNode(next, targetParentId, adjustedIndex, removed);
}

/** Moves a node one step up or down within its immediate parent sibling list. */
export function stepMoveNode(
  nodes: StudioNode[],
  nodeId: string,
  direction: "up" | "down"
): StudioNode[] {
  const stepInList = (list: StudioNode[]): { arr: StudioNode[]; moved: boolean } => {
    const idx = list.findIndex((item) => item.id === nodeId);
    if (idx !== -1) {
      const targetIdx = direction === "up" ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= list.length) {
        return { arr: list, moved: true };
      }
      const arr = [...list];
      const [item] = arr.splice(idx, 1);
      arr.splice(targetIdx, 0, item);
      return { arr, moved: true };
    }
    for (let i = 0; i < list.length; i++) {
      if (list[i].children?.length) {
        const res = stepInList(list[i].children);
        if (res.moved) {
          const arr = [...list];
          arr[i] = { ...list[i], children: res.arr };
          return { arr, moved: true };
        }
      }
    }
    return { arr: list, moved: false };
  };

  return stepInList(nodes).arr;
}

/** Produces a clean copied style snapshot for Copy Styles / Paste Styles actions. */
export function pickStyleSnapshot(node: StudioNode): {
  styles: StudioStyleProps;
  responsive?: StudioNode["responsive"];
} {
  return JSON.parse(
    JSON.stringify({
      styles: node.styles || {},
      responsive: node.responsive,
    })
  );
}
