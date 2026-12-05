import { cloneSubtree, makeNodeId } from "@/lib/studio/tree";
import type {
  BuilderComponentExposedProp,
  BuilderComponentRecord,
} from "@/lib/studio/theme-types";
import type { StudioNode } from "@/lib/studio/types";

/**
 * Automatically inspects a StudioNode subtree and extracts exposed editable properties
 * so admins can save any section or card cleanly as a reusable component with zero setup.
 */
export function extractExposedPropsFromNode(
  rootNode: StudioNode
): BuilderComponentExposedProp[] {
  const props: BuilderComponentExposedProp[] = [];
  let countIdx = 0;

  const walk = (node: StudioNode) => {
    const c = node.content || {};
    if (node.type === "heading") {
      countIdx += 1;
      if (c.eyebrow !== undefined) {
        props.push({
          id: makeNodeId("prop"),
          key: `eyebrow_${countIdx}`,
          label: `${node.name} Eyebrow`,
          nodeId: node.id,
          fieldPath: "content.eyebrow",
          defaultValue: String(c.eyebrow || ""),
          fieldType: "text",
        });
      }
      props.push({
        id: makeNodeId("prop"),
        key: `heading_${countIdx}`,
        label: `${node.name} Text`,
        nodeId: node.id,
        fieldPath: "content.text",
        defaultValue: String(c.text || ""),
        fieldType: "text",
      });
    } else if (node.type === "text") {
      countIdx += 1;
      props.push({
        id: makeNodeId("prop"),
        key: `text_${countIdx}`,
        label: `${node.name} Body`,
        nodeId: node.id,
        fieldPath: "content.text",
        defaultValue: String(c.text || ""),
        fieldType: "textarea",
      });
    } else if (node.type === "image") {
      countIdx += 1;
      props.push({
        id: makeNodeId("prop"),
        key: `image_url_${countIdx}`,
        label: `${node.name} Image URL`,
        nodeId: node.id,
        fieldPath: "content.url",
        defaultValue: String(c.url || ""),
        fieldType: "image",
      });
      props.push({
        id: makeNodeId("prop"),
        key: `image_alt_${countIdx}`,
        label: `${node.name} Alt Text`,
        nodeId: node.id,
        fieldPath: "content.alt",
        defaultValue: String(c.alt || ""),
        fieldType: "text",
      });
    } else if (node.type === "button") {
      countIdx += 1;
      props.push({
        id: makeNodeId("prop"),
        key: `btn_label_${countIdx}`,
        label: `${node.name} Label`,
        nodeId: node.id,
        fieldPath: "content.label",
        defaultValue: String(c.label || ""),
        fieldType: "text",
      });
      props.push({
        id: makeNodeId("prop"),
        key: `btn_href_${countIdx}`,
        label: `${node.name} Link URL`,
        nodeId: node.id,
        fieldPath: "content.href",
        defaultValue: String(c.href || ""),
        fieldType: "url",
      });
    } else if (node.type === "icon-box") {
      countIdx += 1;
      props.push({
        id: makeNodeId("prop"),
        key: `iconbox_title_${countIdx}`,
        label: `${node.name} Title`,
        nodeId: node.id,
        fieldPath: "content.title",
        defaultValue: String(c.title || ""),
        fieldType: "text",
      });
      props.push({
        id: makeNodeId("prop"),
        key: `iconbox_desc_${countIdx}`,
        label: `${node.name} Description`,
        nodeId: node.id,
        fieldPath: "content.description",
        defaultValue: String(c.description || ""),
        fieldType: "textarea",
      });
    }

    for (const child of node.children || []) {
      walk(child);
    }
  };

  walk(rootNode);
  return props;
}

function applyPropOverrideToSubtree(
  node: StudioNode,
  targetNodeId: string,
  fieldPath: BuilderComponentExposedProp["fieldPath"],
  value: string
): StudioNode {
  const applyOnContent = (content: Record<string, unknown>) => {
    const fieldName = fieldPath.replace("content.", "");
    return { ...content, [fieldName]: value };
  };

  if (node.id === targetNodeId) {
    return { ...node, content: applyOnContent(node.content || {}) };
  }
  if (!node.children?.length) return node;
  return {
    ...node,
    children: node.children.map((child) =>
      applyPropOverrideToSubtree(child, targetNodeId, fieldPath, value)
    ),
  };
}

/**
 * Instantiates a live rendered StudioNode tree for a `component-instance` node
 * by starting from the shared Master definition and overlaying variant + instance prop overrides.
 */
export function resolveComponentInstanceNode(
  instanceNode: StudioNode,
  componentDef: BuilderComponentRecord
): StudioNode {
  let resolved = cloneSubtree(componentDef.masterNode, false);

  // Merge instance-level outer styles if applied
  if (instanceNode.styles && Object.keys(instanceNode.styles).length > 0) {
    resolved.styles = { ...resolved.styles, ...instanceNode.styles };
  }

  // Apply chosen variant overrides from master component
  const variantId = String(instanceNode.content?.variantId || "");
  if (variantId && componentDef.variants?.length) {
    const variant = componentDef.variants.find((v) => v.id === variantId);
    if (variant) {
      resolved.styles = { ...resolved.styles, ...variant.rootStyleOverrides };
    }
  }

  // Apply exposed instance overrides without severing master structure/styling propagation
  const propValues = (instanceNode.content?.propValues || {}) as Record<
    string,
    string
  >;
  for (const prop of componentDef.exposedProps || []) {
    const val = propValues[prop.key];
    if (val !== undefined) {
      resolved = applyPropOverrideToSubtree(
        resolved,
        prop.nodeId,
        prop.fieldPath,
        val
      );
    }
  }

  return resolved;
}

/**
 * Converts a linked `component-instance` into an independent standalone editable subtree
 * with fresh unique IDs so edits no longer depend on the master.
 */
export function detachComponentInstance(
  instanceNode: StudioNode,
  componentDef: BuilderComponentRecord
): StudioNode {
  const resolved = resolveComponentInstanceNode(instanceNode, componentDef);
  const detached = cloneSubtree(resolved, true);
  detached.name = `${componentDef.name} (Detached)`;
  return detached;
}
