"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Monitor,
  Tablet,
  Smartphone,
  SlidersHorizontal,
  Undo2,
  Redo2,
  Layers,
  Settings,
  Plus,
  ExternalLink,
  Save,
  LayoutGrid,
  Search,
  CheckCircle2,
  AlertCircle,
  History,
  Eye,
  Send,
  Sparkles,
  AlertTriangle,
  Database,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/cn";
import {
  createStudioNode,
  STUDIO_WIDGET_REGISTRY,
} from "@/lib/studio/registry";
import {
  cloneNodes,
  cloneSubtree,
  detachNode,
  duplicateNode,
  findNodeById,
  findNodePath,
  findParentNode,
  insertNode,
  isContainerNodeType,
  moveNode,
  pickStyleSnapshot,
  stepMoveNode,
  updateNode,
} from "@/lib/studio/tree";
import {
  createStudioTemplateSection,
  resolveStudioDocument,
} from "@/lib/studio/convert";
import type {
  StudioBreakpoint,
  StudioDocument,
  StudioInspectorTab,
  StudioNode,
  StudioNodeType,
  StudioStyleProps,
} from "@/lib/studio/types";
import {
  buildStructuralFlexPreset,
  type StructuralFlexPresetId,
} from "@/lib/studio/layout-presets";
import {
  STUDIO_DND_MIME,
  StudioPageRenderer,
  type StudioDragPayload,
} from "@/components/pages/StudioPageRenderer";
import { StructureNavigator } from "@/components/admin/studio/StructureNavigator";
import { NodeInspector } from "@/components/admin/studio/NodeInspector";
import { ContextMenu } from "@/components/admin/studio/ContextMenu";
import { RevisionHistoryPanel } from "@/components/admin/studio/RevisionHistoryPanel";
import type { ElementorLiveContext } from "@/components/pages/ElementorPageRenderer";
import {
  detachComponentInstance,
  extractExposedPropsFromNode,
} from "@/lib/studio/components-runtime";
import type { BuilderComponentRecord } from "@/lib/studio/theme-types";
import { recordToFlatFields } from "@/lib/studio/data-binding";
import { MediaLibraryModal } from "@/components/admin/media/MediaLibraryPanel";
import { DEFAULT_SERVICES, DEFAULT_PROJECTS } from "@/lib/default-data";

export interface CmsPageRow {
  id: string;
  title: string;
  slug: string;
  routePath: string;
  pageType: string;
  renderMode: string;
  schemaVersion?: number;
  elementsJson: string;
  draftDocumentJson?: string;
  publishedDocumentJson?: string;
  pageCss?: string;
  headerTemplateId?: string;
  footerTemplateId?: string;
  pageRole?: string;
  showInNav: boolean;
  status: string;
  seoTitle: string;
  seoDescription: string;
  publishedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type StudioEditorTarget =
  | { kind: "page" }
  | {
      kind: "dynamic-template";
      templateId: string;
      templateType: string;
      templateName: string;
      isGlobal?: boolean;
    }
  | {
      kind: "record-layout";
      contentType: string;
      recordId: string;
      recordTitle: string;
      livePath: string;
      onOpenFormEditor?: () => void;
    }
  | {
      kind: "popup";
      popupId: string;
      popupName: string;
      popupSlug: string;
    };

type LeftPanelMode = "widgets" | "inspector" | "navigator" | "page" | "history";

export function StudioBuilder({
  page,
  allPages = [],
  allTemplates = [],
  dynamicTypes = [],
  liveContext,
  componentsList = [],
  editorTarget = { kind: "page" },
  onSelectPage,
  onEditMasterComponent,
  onSaved,
  onClose,
}: {
  page: CmsPageRow;
  allPages?: CmsPageRow[];
  allTemplates?: Array<{ id: string; name: string; type: string; status: string }>;
  dynamicTypes?: Array<{ key: string; pluralName: string }>;
  liveContext?: ElementorLiveContext;
  componentsList?: BuilderComponentRecord[];
  editorTarget?: StudioEditorTarget;
  onSelectPage?: (nextPage: CmsPageRow) => void;
  onEditMasterComponent?: (componentId: string) => void;
  onSaved: () => Promise<void>;
  onClose: () => void;
}) {
  const initialDoc = useMemo(() => {
    const resolved = resolveStudioDocument({
      draftDocumentJson: page.draftDocumentJson,
      publishedDocumentJson: page.publishedDocumentJson,
      elementsJson: page.elementsJson,
      preferPublished: false,
    });
    if (page.pageCss) {
      resolved.pageSettings = {
        ...(resolved.pageSettings || {}),
        pageCss: page.pageCss,
      };
    }
    return resolved;
  }, [page.draftDocumentJson, page.publishedDocumentJson, page.elementsJson, page.pageCss]);

  const [doc, setDoc] = useState<StudioDocument>(initialDoc);
  const [history, setHistory] = useState<StudioDocument[]>([initialDoc]);
  const [historyIdx, setHistoryIdx] = useState(0);

  const [title, setTitle] = useState(page.title);
  const [slug, setSlug] = useState(page.slug);
  const [renderMode, setRenderMode] = useState(page.renderMode || "BUILDER_FULL");
  const [status, setStatus] = useState(page.status || "DRAFT");
  const [showInNav, setShowInNav] = useState(Boolean(page.showInNav));
  const [seoTitle, setSeoTitle] = useState(page.seoTitle || "");
  const [seoDescription, setSeoDescription] = useState(page.seoDescription || "");
  const [pageCss, setPageCss] = useState(
    page.pageCss || initialDoc.pageSettings?.pageCss || ""
  );
  const [headerTemplateId, setHeaderTemplateId] = useState(
    page.headerTemplateId || ""
  );
  const [footerTemplateId, setFooterTemplateId] = useState(
    page.footerTemplateId || ""
  );
  const [pageRole, setPageRole] = useState(page.pageRole || "PAGE");
  const [expectedUpdatedAt, setExpectedUpdatedAt] = useState<string | undefined>(
    page.updatedAt
  );
  const [conflictState, setConflictState] = useState(false);
  const [previewRecordId, setPreviewRecordId] = useState<string>("");
  const [restoringDefaults, setRestoringDefaults] = useState(false);
  const [mediaPickerState, setMediaPickerState] = useState<{
    title?: string;
    allowedKinds?: Array<"IMAGE" | "VIDEO" | "ICON" | "MODEL_3D" | "DOCUMENT">;
    onSelect: (url: string) => void;
  } | null>(null);

  const [viewport, setViewport] = useState<StudioBreakpoint>("desktop");
  const [customWidthPx, setCustomWidthPx] = useState<number | null>(null);
  const [activeCustomMaxWidthPx, setActiveCustomMaxWidthPx] = useState<
    number | null
  >(null);
  const [zoomPct, setZoomPct] = useState<number>(100);

  const [leftTab, setLeftTab] = useState<LeftPanelMode>("widgets");
  const [inspectorSubTab, setInspectorSubTab] =
    useState<StudioInspectorTab>("content");
  const [widgetQuery, setWidgetQuery] = useState("");
  const [widgetCategory, setWidgetCategory] = useState<string>("All");

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    initialDoc.root[0]?.id || null
  );
  const [insertTargetParentId, setInsertTargetParentId] = useState<string | null>(
    initialDoc.root[0]?.id || null
  );

  const [copiedNode, setCopiedNode] = useState<StudioNode | null>(null);
  const [copiedStyle, setCopiedStyle] = useState<{
    styles: StudioStyleProps;
    responsive?: StudioNode["responsive"];
  } | null>(null);

  const [contextMenu, setContextMenu] = useState<{
    nodeId: string;
    x: number;
    y: number;
  } | null>(null);

  const [dirty, setDirty] = useState(false);
  const [savingMode, setSavingMode] = useState<"draft" | "publish" | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const prevPageIdRef = useRef<string>(page.id);
  const canvasScrollRef = useRef<HTMLElement | null>(null);

  // Reset local editor state only when switching to a different page
  useEffect(() => {
    if (prevPageIdRef.current === page.id) {
      return;
    }
    prevPageIdRef.current = page.id;
    setDoc(initialDoc);
    setHistory([initialDoc]);
    setHistoryIdx(0);
    setTitle(page.title);
    setSlug(page.slug);
    setRenderMode(page.renderMode || "BUILDER_FULL");
    setStatus(page.status || "DRAFT");
    setShowInNav(Boolean(page.showInNav));
    setSeoTitle(page.seoTitle || "");
    setSeoDescription(page.seoDescription || "");
    setPageCss(page.pageCss || initialDoc.pageSettings?.pageCss || "");
    setHeaderTemplateId(page.headerTemplateId || "");
    setFooterTemplateId(page.footerTemplateId || "");
    setPageRole(page.pageRole || "PAGE");
    setExpectedUpdatedAt(page.updatedAt);
    setConflictState(false);
    setSelectedNodeId(initialDoc.root[0]?.id || null);
    setInsertTargetParentId(initialDoc.root[0]?.id || null);
    setDirty(false);
    setNotice("");
    setError("");
  }, [page, initialDoc]);

  // Warn user before leaving browser tab with unsaved changes
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  const commitDoc = useCallback(
    (nextRoot: StudioNode[], nextSettings?: StudioDocument["pageSettings"]) => {
      const nextDoc: StudioDocument = {
        version: 2,
        root: cloneNodes(nextRoot),
        pageSettings: nextSettings ?? doc.pageSettings,
      };
      setDoc(nextDoc);
      setDirty(true);
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIdx + 1).slice(-35);
        return [...sliced, nextDoc];
      });
      setHistoryIdx((idx) => Math.min(idx + 1, 35));
    },
    [doc.pageSettings, historyIdx]
  );

  const handleUndo = useCallback(() => {
    if (historyIdx <= 0) return;
    const prevDoc = history[historyIdx - 1];
    setHistoryIdx(historyIdx - 1);
    setDoc(prevDoc);
    setDirty(true);
  }, [history, historyIdx]);

  const handleRedo = useCallback(() => {
    if (historyIdx >= history.length - 1) return;
    const nextDoc = history[historyIdx + 1];
    setHistoryIdx(historyIdx + 1);
    setDoc(nextDoc);
    setDirty(true);
  }, [history, historyIdx]);

  const selectedNode = useMemo(
    () => (selectedNodeId ? findNodeById(doc.root, selectedNodeId) : null),
    [doc.root, selectedNodeId]
  );

  const selectedBreadcrumb = useMemo(
    () => (selectedNodeId ? findNodePath(doc.root, selectedNodeId) : []),
    [doc.root, selectedNodeId]
  );

  const scrollNodeIntoCanvasView = useCallback((nodeId: string) => {
    const container = canvasScrollRef.current;
    if (!container) return;
    const escaped =
      typeof CSS !== "undefined" && typeof CSS.escape === "function"
        ? CSS.escape(nodeId)
        : nodeId.replace(/"/g, '\\"');
    const target = container.querySelector(
      `[data-studio-node="${escaped}"]`
    ) as HTMLElement | null;
    if (!target) return;

    const cRect = container.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    if (tRect.top < cRect.top + 16 || tRect.bottom > cRect.bottom - 16) {
      const nextTop = container.scrollTop + (tRect.top - cRect.top) - 24;
      container.scrollTo({
        top: Math.max(0, nextTop),
        behavior: "smooth",
      });
    }
  }, []);

  const handleSelectNode = useCallback(
    (nodeId: string, openInspector = true) => {
      setSelectedNodeId(nodeId);
      const found = findNodeById(doc.root, nodeId);
      if (found && isContainerNodeType(found.type)) {
        setInsertTargetParentId(found.id);
      } else {
        const parent = findParentNode(doc.root, nodeId);
        setInsertTargetParentId(parent?.id || doc.root[0]?.id || null);
      }
      if (openInspector) {
        setLeftTab("inspector");
      }
    },
    [doc.root]
  );

  const activePluginWidgets = useMemo(
    () => liveContext?.pluginRuntime?.registeredWidgets || [],
    [liveContext?.pluginRuntime?.registeredWidgets]
  );

  const allDocumentCssIds = useMemo(() => {
    const ids: string[] = [];
    const walk = (nodes: StudioNode[]) => {
      for (const n of nodes) {
        if (n.advanced?.cssId?.trim()) ids.push(n.advanced.cssId.trim());
        if (n.children?.length) walk(n.children);
      }
    };
    walk(doc.root);
    return ids;
  }, [doc.root]);

  const handleAddWidget = useCallback(
    (type: StudioNodeType, explicitParentId?: string | null) => {
      const pluginSpec = type.startsWith("plugin:")
        ? activePluginWidgets.find((w) => w.fullType === type)
        : undefined;
      const newNode: StudioNode = pluginSpec
        ? {
            id: `plg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
            type,
            name: pluginSpec.defaultName || pluginSpec.label,
            content: { ...(pluginSpec.defaultContent || {}) },
            styles: { ...(pluginSpec.defaultStyles as StudioStyleProps) },
            children: [],
          }
        : createStudioNode(type);
      if (type === "section") {
        const nextRoot = insertNode(doc.root, null, null, newNode);
        commitDoc(nextRoot);
        setSelectedNodeId(newNode.id);
        setInsertTargetParentId(newNode.id);
        setLeftTab("inspector");
        requestAnimationFrame(() => scrollNodeIntoCanvasView(newNode.id));
        return;
      }

      let targetId = explicitParentId ?? insertTargetParentId;
      let nextRoot = doc.root;
      if (!targetId || !findNodeById(nextRoot, targetId)) {
        const defaultSec = createStudioNode("section", "New Section");
        nextRoot = [...nextRoot, defaultSec];
        targetId = defaultSec.id;
      }

      const targetNode = findNodeById(nextRoot, targetId);
      const containerId =
        targetNode && isContainerNodeType(targetNode.type)
          ? targetNode.id
          : findParentNode(nextRoot, targetId)?.id || nextRoot[0]?.id || null;

      nextRoot = insertNode(nextRoot, containerId, null, newNode);
      commitDoc(nextRoot);
      setSelectedNodeId(newNode.id);
      setLeftTab("inspector");
    },
    [activePluginWidgets, commitDoc, doc.root, insertTargetParentId, scrollNodeIntoCanvasView]
  );

  const handleAddPresetSection = (
    preset: "hero" | "split-feature" | "three-cards" | "cta-band"
  ) => {
    const section = createStudioTemplateSection(preset);
    const nextRoot = [...doc.root, section];
    commitDoc(nextRoot);
    setSelectedNodeId(section.id);
    setInsertTargetParentId(section.id);
    setLeftTab("inspector");
    requestAnimationFrame(() => scrollNodeIntoCanvasView(section.id));
  };

  const handleConvertGridToCards = useCallback(
    (gridNode: StudioNode) => {
      const c = gridNode.content || {};
      const cols = Math.max(1, Math.min(4, Number(c.columns || 3)));
      const overrides = (c.itemOverrides && typeof c.itemOverrides === "object"
        ? c.itemOverrides
        : {}) as Record<string, Record<string, string | undefined>>;

      const gridContainer = createStudioNode("grid", `${gridNode.name} (Editable Cards)`);
      gridContainer.content = {
        columns: cols,
        preset: cols === 2 ? "2-col" : cols === 4 ? "4-col" : "3-col",
      };
      gridContainer.styles = {
        ...gridNode.styles,
        gap: 24,
      };
      if (gridNode.advanced) {
        gridContainer.advanced = { ...gridNode.advanced };
      }

      const makeCard = (item: {
        badge?: string;
        title: string;
        description: string;
        imageUrl?: string;
        buttonLabel?: string;
        buttonHref?: string;
      }) => {
        const cardNode = createStudioNode("card", item.title);
        cardNode.content = {
          equalHeight: true,
          cardVariant: String(c.cardVariant || "auto"),
          contentAlign: String(c.contentAlign || "left"),
          topImageUrl: item.imageUrl || "",
          badge: item.badge || "",
          iconCustomUrl: String(c.iconCustomUrl || ""),
        };
        cardNode.styles = {
          paddingTop: 24,
          paddingRight: 24,
          paddingBottom: 24,
          paddingLeft: 24,
          shapePreset: c.cardShape as StudioStyleProps["shapePreset"],
          backgroundColor: c.cardBgColor ? String(c.cardBgColor) : undefined,
          textColor: c.cardTextColor ? String(c.cardTextColor) : undefined,
          borderColor: c.cardBorderColor ? String(c.cardBorderColor) : undefined,
        };
        const hNode = createStudioNode("heading", item.title);
        hNode.content = { tag: "h4", text: item.title };
        hNode.styles = { fontSize: "lg", fontFamily: "display" };
        const pNode = createStudioNode("text", "Description");
        pNode.content = { text: item.description };
        pNode.styles = { fontSize: "sm" };
        const children = [hNode, pNode];
        if (item.buttonLabel) {
          const btnNode = createStudioNode("button", item.buttonLabel);
          btnNode.content = {
            label: item.buttonLabel,
            href: item.buttonHref || "#",
            variant: "lime",
          };
          btnNode.styles = {
            backgroundColor: c.buttonBgColor ? String(c.buttonBgColor) : undefined,
            textColor: c.buttonTextColor ? String(c.buttonTextColor) : undefined,
          };
          children.push(btnNode);
        }
        cardNode.children = children;
        return cardNode;
      };

      if (gridNode.type === "services-grid") {
        const limit = Math.max(1, Math.min(12, Number(c.limit || 6)));
        const list = (liveContext?.services || DEFAULT_SERVICES).slice(0, limit);
        gridContainer.children = list.map((svc) => {
          const ov =
            overrides[svc.slug] ||
            (svc.id ? overrides[svc.id] : undefined) ||
            {};
          return makeCard({
            badge: ov.badge || svc.category.replace(/_/g, " "),
            title: ov.title || svc.name,
            description: ov.description || svc.shortDescription,
            imageUrl: ov.imageUrl,
            buttonLabel: ov.ctaLabel || String(c.ctaLabel || "Explore Service"),
            buttonHref: ov.ctaHref || `/services/${svc.slug}`,
          });
        });
      } else if (gridNode.type === "projects-grid") {
        const limit = Math.max(1, Math.min(9, Number(c.limit || 3)));
        const list = (liveContext?.projects || DEFAULT_PROJECTS).slice(0, limit);
        gridContainer.children = list.map((proj) => {
          const ov =
            overrides[proj.slug] ||
            (proj.id ? overrides[proj.id] : undefined) ||
            {};
          return makeCard({
            badge: ov.badge || `${proj.industry} · ${proj.platform}`,
            title: ov.title || proj.name,
            description: ov.description || proj.shortDescription,
            imageUrl: ov.imageUrl || proj.coverImage,
            buttonLabel: ov.ctaLabel || String(c.ctaLabel || "View Case Study"),
            buttonHref: ov.ctaHref || `/work/${proj.slug}`,
          });
        });
      } else if (gridNode.type === "card-grid") {
        const list = Array.isArray(c.cards)
          ? (c.cards as Array<Record<string, string>>)
          : [];
        gridContainer.children = list.map((card) =>
          makeCard({
            badge: card.badge,
            title: card.title || "Card Title",
            description: card.description || "",
            imageUrl: card.imageUrl,
            buttonLabel: card.buttonLabel,
            buttonHref: card.buttonHref,
          })
        );
      }

      if (gridContainer.children.length === 0) return;
      commitDoc(updateNode(doc.root, gridNode.id, () => gridContainer));
      setSelectedNodeId(gridContainer.id);
      setNotice(`Converted "${gridNode.name}" into individual editable Studio cards.`);
    },
    [commitDoc, doc.root, liveContext?.projects, liveContext?.services]
  );

  const handleRestoreDefaultSystemContent = useCallback(async () => {
    if (page.pageType !== "SYSTEM" || restoringDefaults) return;
    if (
      !window.confirm(
        `Restore full default website sections for "${page.title}" into Studio Builder draft? You can still review before publishing.`
      )
    ) {
      return;
    }
    setRestoringDefaults(true);
    setError("");
    try {
      const res = await fetch("/api/admin/pages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: page.id,
          action: "restore-default",
          forceOverwrite: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not restore default website content.");
        return;
      }
      if (data.page?.draftDocumentJson) {
        const restored = resolveStudioDocument({
          draftDocumentJson: data.page.draftDocumentJson,
          elementsJson: data.page.elementsJson,
        });
        if (data.page.pageCss) {
          restored.pageSettings = {
            ...(restored.pageSettings || {}),
            pageCss: data.page.pageCss,
          };
        }
        setDoc(restored);
        setHistory([restored]);
        setHistoryIdx(0);
        setSelectedNodeId(restored.root[0]?.id || null);
        if (data.page.updatedAt) setExpectedUpdatedAt(data.page.updatedAt);
        setDirty(false);
        setNotice(`Restored all built-in website sections for "${page.title}".`);
      }
      await onSaved();
    } catch {
      setError("Network error while restoring default website sections.");
    } finally {
      setRestoringDefaults(false);
    }
  }, [onSaved, page.id, page.pageType, page.title, restoringDefaults]);

  const handleInsertStructuralFlexPreset = useCallback(
    (preset: StructuralFlexPresetId, parentIdOverride?: string | null) => {
      const container = buildStructuralFlexPreset(preset);
      const targetId = parentIdOverride ?? insertTargetParentId;
      let nextRoot = doc.root;
      if (!targetId || !findNodeById(nextRoot, targetId)) {
        const wrapperSec = createStudioNode("section", container.name);
        wrapperSec.children = [container];
        nextRoot = [...nextRoot, wrapperSec];
      } else {
        const targetNode = findNodeById(nextRoot, targetId);
        const containerId =
          targetNode && isContainerNodeType(targetNode.type)
            ? targetNode.id
            : findParentNode(nextRoot, targetId)?.id || null;
        nextRoot = insertNode(nextRoot, containerId, null, container);
      }
      commitDoc(nextRoot);
      setSelectedNodeId(container.id);
      setInsertTargetParentId(container.id);
      setLeftTab("inspector");
      setInspectorSubTab("layout");
      requestAnimationFrame(() => scrollNodeIntoCanvasView(container.id));
    },
    [commitDoc, doc.root, insertTargetParentId, scrollNodeIntoCanvasView]
  );

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      const target = findNodeById(doc.root, nodeId);
      if (!target || target.locked) return;
      const { next } = detachNode(doc.root, nodeId);
      commitDoc(next);
      if (selectedNodeId === nodeId) {
        setSelectedNodeId(next[0]?.id || null);
      }
    },
    [commitDoc, doc.root, selectedNodeId]
  );

  const handleDuplicateNode = useCallback(
    (nodeId: string) => {
      const target = findNodeById(doc.root, nodeId);
      if (!target || target.locked) return;
      commitDoc(duplicateNode(doc.root, nodeId));
    },
    [commitDoc, doc.root]
  );

  const handleSaveAsComponent = useCallback(
    async (node: StudioNode) => {
      const name = window.prompt(
        "Save as Reusable Master Component Name:",
        node.name || "Reusable Component"
      );
      if (!name?.trim()) return;
      setError("");
      setNotice("");
      try {
        const masterSnapshot = cloneSubtree(node, true);
        const exposedProps = extractExposedPropsFromNode(masterSnapshot);
        const res = await fetch("/api/admin/components", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: name.trim(),
            category: node.type === "section" ? "Sections" : "Cards",
            description: `Saved from "${page.title}" (${node.type})`,
            masterNode: masterSnapshot,
            exposedProps,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.component?.id) {
          setError(data?.error || "Could not save reusable component.");
          return;
        }
        await onSaved();
        // Convert placed element cleanly into a linked Component Instance pointing to the new Master
        const initialProps: Record<string, string> = {};
        for (const prop of exposedProps) {
          initialProps[prop.key] = prop.defaultValue;
        }
        commitDoc(
          updateNode(doc.root, node.id, () => ({
            id: node.id,
            type: "component-instance",
            name: name.trim(),
            content: {
              componentId: String(data.component.id),
              componentName: name.trim(),
              variantId: "",
              propValues: initialProps,
            },
            styles: {},
            children: [],
          }))
        );
        setNotice(
          `Saved "${name.trim()}" to Master Components and linked this element as an instance.`
        );
      } catch {
        setError("Network error while saving component.");
      }
    },
    [commitDoc, doc.root, onSaved, page.title]
  );

  const handleInsertComponentInstance = useCallback(
    (comp: BuilderComponentRecord) => {
      const initialProps: Record<string, string> = {};
      for (const prop of comp.exposedProps || []) {
        initialProps[prop.key] = prop.defaultValue;
      }
      const instanceNode = createStudioNode("component-instance", comp.name);
      instanceNode.content = {
        componentId: comp.id,
        componentName: comp.name,
        variantId: "",
        propValues: initialProps,
      };
      let nextRoot = doc.root;
      let targetId = insertTargetParentId;
      if (!targetId || !findNodeById(nextRoot, targetId)) {
        const sec = createStudioNode("section", "Components Section");
        nextRoot = [...nextRoot, sec];
        targetId = sec.id;
      }
      const foundTarget = findNodeById(nextRoot, targetId);
      const containerId =
        foundTarget && isContainerNodeType(foundTarget.type)
          ? foundTarget.id
          : findParentNode(nextRoot, targetId)?.id || nextRoot[0]?.id || null;
      nextRoot = insertNode(nextRoot, containerId, null, instanceNode);
      commitDoc(nextRoot);
      setSelectedNodeId(instanceNode.id);
      setLeftTab("inspector");
      requestAnimationFrame(() => scrollNodeIntoCanvasView(instanceNode.id));
    },
    [commitDoc, doc.root, insertTargetParentId, scrollNodeIntoCanvasView]
  );

  const availablePreviewRecords = useMemo(() => {
    if (editorTarget.kind === "dynamic-template") {
      if (editorTarget.templateType === "SINGLE_PROJECT") {
        return (liveContext?.projects || []).map((p) => ({
          id: p.id || p.slug,
          slug: p.slug,
          title: p.name,
          contentType: "projects",
          raw: p as unknown as Record<string, unknown>,
        }));
      }
      if (editorTarget.templateType === "SINGLE_SERVICE") {
        return (liveContext?.services || []).map((s) => ({
          id: s.id || s.slug,
          slug: s.slug,
          title: s.name,
          contentType: "services",
          raw: s as unknown as Record<string, unknown>,
        }));
      }
      if (editorTarget.templateType === "SINGLE_POST") {
        return (liveContext?.articles || []).map((a) => ({
          id: a.id || a.slug,
          slug: a.slug,
          title: a.title,
          contentType: "articles",
          raw: a as unknown as Record<string, unknown>,
        }));
      }
      if (editorTarget.templateType === "SINGLE_SOLUTION") {
        return (liveContext?.solutions || []).map((sol) => ({
          id: sol.id || sol.slug,
          slug: sol.slug,
          title: sol.name,
          contentType: "solutions",
          raw: sol as unknown as Record<string, unknown>,
        }));
      }
      const firstCustomKey = Object.keys(liveContext?.customEntriesByType || {})[0];
      if (firstCustomKey) {
        return (liveContext?.customEntriesByType?.[firstCustomKey] || []).map((e) => ({
          id: e.id,
          slug: e.slug,
          title: e.title,
          contentType: firstCustomKey,
          raw: { ...(e as unknown as Record<string, unknown>), ...(e.data || {}) },
        }));
      }
    }
    if (editorTarget.kind === "record-layout") {
      return [
        {
          id: editorTarget.recordId,
          slug: editorTarget.recordId,
          title: editorTarget.recordTitle,
          contentType: editorTarget.contentType,
          raw: {
            id: editorTarget.recordId,
            title: editorTarget.recordTitle,
            name: editorTarget.recordTitle,
          },
        },
      ];
    }
    return [];
  }, [editorTarget, liveContext]);

  const effectiveLiveContext = useMemo<ElementorLiveContext | undefined>(() => {
    if (!availablePreviewRecords.length) return liveContext;
    const chosen =
      availablePreviewRecords.find((r) => r.id === previewRecordId) ||
      availablePreviewRecords[0];
    return {
      ...(liveContext || {}),
      activeRecord: liveContext?.activeRecord || {
        contentType: chosen.contentType,
        id: chosen.id,
        slug: chosen.slug,
        title: chosen.title,
        fields: recordToFlatFields(chosen.contentType, chosen.raw),
      },
    };
  }, [availablePreviewRecords, liveContext, previewRecordId]);

  const handleSave = useCallback(
    async (
      action: "save-draft" | "publish",
      silent = false,
      forceOverwrite = false
    ) => {
      if (savingMode) return;
      setSavingMode(action === "publish" ? "publish" : "draft");
      if (!silent) setNotice("");
      setError("");
      setConflictState(false);

      const docWithCss: StudioDocument = {
        ...doc,
        pageSettings: {
          ...(doc.pageSettings || {}),
          pageCss,
        },
      };

      try {
        if (editorTarget.kind === "dynamic-template") {
          const res = await fetch("/api/admin/templates", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: editorTarget.templateId,
              action,
              name: title,
              draftConfig: docWithCss,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            setError(data.error || "Could not save Dynamic Template.");
            return false;
          }
          setDirty(false);
          if (action === "publish") {
            setStatus("PUBLISHED");
            setNotice(`Published shared ${editorTarget.templateType} template globally.`);
          } else if (!silent) {
            setNotice("Saved Dynamic Template draft.");
          }
          await onSaved();
          return true;
        }

        if (editorTarget.kind === "record-layout") {
          const res = await fetch("/api/admin/record-layout", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contentType: editorTarget.contentType,
              recordId: editorTarget.recordId,
              action,
              useCustomLayout: true,
              draftDocument: docWithCss,
              pageCss,
              expectedUpdatedAt,
              forceOverwrite,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.status === 409 && data.conflict) {
            setConflictState(true);
            setError(data.error);
            return false;
          }
          if (!res.ok) {
            setError(data.error || "Could not save custom record layout.");
            return false;
          }
          setDirty(false);
          if (data.layout?.updatedAt) {
            setExpectedUpdatedAt(data.layout.updatedAt);
          }
          if (action === "publish") {
            setStatus("PUBLISHED");
            setNotice(`Published custom Studio layout for "${editorTarget.recordTitle}".`);
          } else if (!silent) {
            setNotice(`Saved draft layout for "${editorTarget.recordTitle}".`);
          }
          await onSaved();
          return true;
        }

        if (editorTarget.kind === "popup") {
          const res = await fetch("/api/admin/popups", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: editorTarget.popupId,
              document: docWithCss,
              pageCss,
              status: action === "publish" ? "PUBLISHED" : undefined,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            setError(data.error || "Could not save Popup design.");
            return false;
          }
          setDirty(false);
          if (action === "publish") {
            setStatus("PUBLISHED");
            setNotice(`Published Popup "${editorTarget.popupName}" live.`);
          } else if (!silent) {
            setNotice(`Saved Popup "${editorTarget.popupName}".`);
          }
          await onSaved();
          return true;
        }

        const res = await fetch("/api/admin/pages", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: page.id,
            action,
            title,
            slug: page.pageType === "CUSTOM" ? slug : undefined,
            renderMode:
              page.pageType === "SYSTEM"
                ? action === "publish" && renderMode === "DEFAULT"
                  ? "BUILDER_FULL"
                  : renderMode
                : "BUILDER_FULL",
            showInNav: page.pageType === "CUSTOM" ? showInNav : undefined,
            seoTitle,
            seoDescription,
            headerTemplateId: headerTemplateId || "",
            footerTemplateId: footerTemplateId || "",
            pageRole,
            pageCss,
            draftDocument: docWithCss,
            expectedUpdatedAt,
            forceOverwrite,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.status === 409 && data.conflict) {
          setConflictState(true);
          setError(data.error);
          return false;
        }
        if (!res.ok) {
          setError(data.error || "Could not save Studio page.");
          return false;
        }
        setDirty(false);
        if (data.page?.updatedAt) {
          setExpectedUpdatedAt(data.page.updatedAt);
        }
        if (action === "publish") {
          setStatus("PUBLISHED");
          if (page.pageType === "SYSTEM" && renderMode === "DEFAULT") {
            setRenderMode("BUILDER_FULL");
          }
          setNotice("Published live to website and saved version snapshot.");
        } else if (!silent) {
          setNotice("Saved draft safely without altering live published page.");
        }
        await onSaved();
        return true;
      } catch {
        setError("Network error while saving in Studio Builder.");
        return false;
      } finally {
        setSavingMode(null);
      }
    },
    [
      doc,
      editorTarget,
      expectedUpdatedAt,
      footerTemplateId,
      headerTemplateId,
      onSaved,
      page.id,
      page.pageType,
      pageCss,
      pageRole,
      renderMode,
      savingMode,
      seoDescription,
      seoTitle,
      showInNav,
      slug,
      title,
    ]
  );

  const handlePreviewDraft = async () => {
    const ok = dirty ? await handleSave("save-draft", true) : true;
    if (ok) {
      if (editorTarget.kind === "record-layout" && editorTarget.livePath) {
        window.open(editorTarget.livePath, "_blank", "noopener,noreferrer");
      } else if (editorTarget.kind === "dynamic-template") {
        const sample =
          editorTarget.templateType === "SINGLE_PROJECT"
            ? `/work/${availablePreviewRecords[0]?.slug || "velora-beauty"}`
            : editorTarget.templateType === "SINGLE_SERVICE"
              ? `/services/${availablePreviewRecords[0]?.slug || "shopify-development"}`
              : editorTarget.templateType === "SINGLE_POST"
                ? "/insights"
                : editorTarget.templateType === "SINGLE_SOLUTION"
                  ? "/solutions/ecommerce-growth"
                  : editorTarget.templateType === "ERROR_404"
                    ? "/non-existent-preview-404"
                    : "/";
        window.open(sample, "_blank", "noopener,noreferrer");
      } else {
        window.open(`/preview/${page.slug}`, "_blank", "noopener,noreferrer");
      }
    }
  };

  // Keyboard shortcuts (Ctrl+S save draft, Ctrl+Z undo, Ctrl+Y redo, Delete selected)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void handleSave("save-draft");
        return;
      }
      if (!inInput && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (!inInput && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (!inInput && (e.key === "Delete" || e.key === "Backspace") && selectedNodeId) {
        e.preventDefault();
        handleDeleteNode(selectedNodeId);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleDeleteNode, handleRedo, handleSave, handleUndo, selectedNodeId]);

  const handleUploadFile = async (file: File): Promise<string | null> => {
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.url) {
        setError(data?.error || "Image upload failed.");
        return null;
      }
      return String(data.url);
    } catch {
      setError("Network error during upload.");
      return null;
    }
  };

  const handleDropPayload = (
    targetParentId: string | null,
    targetIndex: number | null,
    payload: StudioDragPayload
  ) => {
    if (payload.kind === "new-widget" && payload.widgetType) {
      handleAddWidget(payload.widgetType, targetParentId);
      return;
    }
    if (payload.kind === "existing-node" && payload.nodeId) {
      const next = moveNode(doc.root, payload.nodeId, targetParentId, targetIndex);
      if (next !== doc.root) {
        commitDoc(next);
        setSelectedNodeId(payload.nodeId);
      }
    }
  };

  const allLibraryWidgets = useMemo(() => {
    const core = STUDIO_WIDGET_REGISTRY.map((w) => ({
      type: w.type,
      label: w.label,
      category: w.category,
      description: w.description,
      isPlugin: false,
      pluginName: "",
    }));
    const ext = activePluginWidgets.map((w) => ({
      type: w.fullType as StudioNodeType,
      label: w.label,
      category: w.category || "Plugin Extensions",
      description: w.description,
      isPlugin: true,
      pluginName: w.pluginName,
    }));
    return [...core, ...ext];
  }, [activePluginWidgets]);

  const filteredWidgets = useMemo(() => {
    const q = widgetQuery.trim().toLowerCase();
    return allLibraryWidgets.filter((w) => {
      if (widgetCategory !== "All" && w.category !== widgetCategory) return false;
      if (
        q &&
        !w.label.toLowerCase().includes(q) &&
        !w.description.toLowerCase().includes(q) &&
        !w.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allLibraryWidgets, widgetQuery, widgetCategory]);

  const widgetCategories = useMemo(
    () => [
      "All",
      ...Array.from(new Set(allLibraryWidgets.map((w) => w.category))),
    ],
    [allLibraryWidgets]
  );

  const canvasWidthStyle = customWidthPx
    ? `${customWidthPx}px`
    : viewport === "mobile"
    ? "390px"
    : viewport === "tablet"
    ? "768px"
    : "100%";

  const confirmLeaveIfDirty = () => {
    if (!dirty) return true;
    return window.confirm(
      "You have unsaved Studio Builder changes. Leave without saving your draft?"
    );
  };

  const ctxNode = contextMenu ? findNodeById(doc.root, contextMenu.nodeId) : null;

  return (
    <div className="fixed inset-0 z-50 bg-[#141414] flex flex-col overflow-hidden">
      {/* Top Studio Toolbar */}
      <header className="h-14 shrink-0 bg-[#000000] text-white border-b border-white/15 px-3 sm:px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              if (confirmLeaveIfDirty()) onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/20 text-xs font-semibold hover:border-[#D5F36A] hover:text-[#D5F36A] cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Pages</span>
          </button>

          <span className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#D5F36A] text-[#000000] text-[10px] font-extrabold uppercase tracking-wider shrink-0">
            <Sparkles className="w-3 h-3" /> Studio Builder
          </span>

          {allPages.length > 0 && onSelectPage ? (
            <select
              value={page.id}
              onChange={(e) => {
                const next = allPages.find((p) => p.id === e.target.value);
                if (next && next.id !== page.id && confirmLeaveIfDirty()) {
                  onSelectPage(next);
                }
              }}
              className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/20 text-xs font-semibold text-white max-w-[190px] focus:outline-none focus:border-[#D5F36A]"
            >
              {allPages.map((p) => (
                <option key={p.id} value={p.id} className="text-black bg-white">
                  {p.title} ({p.routePath})
                </option>
              ))}
            </select>
          ) : (
            <span className="text-sm font-bold text-white truncate max-w-[160px]">
              {title}
            </span>
          )}

          {editorTarget.kind === "dynamic-template" && availablePreviewRecords.length > 0 ? (
            <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 border border-white/20">
              <Database className="w-3.5 h-3.5 text-[#D5F36A]" />
              <select
                value={previewRecordId || availablePreviewRecords[0]?.id || ""}
                onChange={(e) => setPreviewRecordId(e.target.value)}
                className="bg-transparent text-xs text-white font-semibold focus:outline-none max-w-[150px]"
                title="Switch live record preview for bound fields"
              >
                {availablePreviewRecords.map((rec) => (
                  <option key={rec.id} value={rec.id} className="text-black bg-white">
                    Preview: {rec.title}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <span
            className={cn(
              "text-[10px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0",
              dirty
                ? "bg-amber-400 text-[#000000]"
                : status === "PUBLISHED"
                ? "bg-[#D5F36A] text-[#000000]"
                : "bg-white/15 text-white/80"
            )}
          >
            {dirty ? "Unsaved Draft" : status === "PUBLISHED" ? "Published" : "Draft"}
          </span>
        </div>

        {/* Viewport & Zoom Center Controls */}
        <div className="hidden xl:flex items-center gap-2">
          <div className="flex items-center gap-0.5 bg-white/10 rounded-lg p-1">
            {(
              [
                { id: "desktop", Icon: Monitor, label: "Desktop" },
                { id: "tablet", Icon: Tablet, label: "Tablet 768px" },
                { id: "mobile", Icon: Smartphone, label: "Mobile 390px" },
              ] as const
            ).map(({ id, Icon, label }) => (
              <button
                key={id}
                type="button"
                title={label}
                onClick={() => {
                  setViewport(id);
                  setCustomWidthPx(null);
                  setActiveCustomMaxWidthPx(null);
                }}
                className={cn(
                  "p-1.5 rounded cursor-pointer",
                  viewport === id && customWidthPx === null
                    ? "bg-[#D5F36A] text-[#000000]"
                    : "text-white/75 hover:text-white"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
            <button
              type="button"
              title="Custom width preview"
              onClick={() => setCustomWidthPx(customWidthPx ? null : 1024)}
              className={cn(
                "px-2 py-1 rounded text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer",
                customWidthPx !== null
                  ? "bg-[#D5F36A] text-[#000000]"
                  : "text-white/75 hover:text-white"
              )}
            >
              <SlidersHorizontal className="w-3 h-3" />
              {customWidthPx ? `${customWidthPx}px` : "Custom"}
            </button>
          </div>

          {customWidthPx !== null ? (
            <input
              type="range"
              min={320}
              max={1440}
              value={customWidthPx}
              onChange={(e) => setCustomWidthPx(Number(e.target.value))}
              className="w-24 accent-[#D5F36A]"
            />
          ) : null}

          <select
            value={zoomPct}
            onChange={(e) => setZoomPct(Number(e.target.value))}
            title="Canvas zoom"
            className="px-2 py-1 rounded-lg bg-white/10 border border-white/15 text-[11px] font-semibold text-white"
          >
            <option value={75} className="text-black">75%</option>
            <option value={90} className="text-black">90%</option>
            <option value={100} className="text-black">100%</option>
          </select>
        </div>

        {/* Right Action Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            disabled={historyIdx <= 0}
            onClick={handleUndo}
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded-lg border border-white/15 text-white/80 hover:text-white disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={historyIdx >= history.length - 1}
            onClick={handleRedo}
            title="Redo (Ctrl+Y)"
            className="p-1.5 rounded-lg border border-white/15 text-white/80 hover:text-white disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => handleAddWidget("section")}
            className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-white/20 text-xs font-semibold hover:border-[#D5F36A] hover:text-[#D5F36A] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Section</span>
          </button>

          <button
            type="button"
            onClick={handlePreviewDraft}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-white/25 text-xs font-semibold hover:border-[#D5F36A] hover:text-[#D5F36A] cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Preview Draft</span>
          </button>

          <button
            type="button"
            disabled={Boolean(savingMode)}
            onClick={() => handleSave("save-draft")}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#D5F36A]/60 text-[#D5F36A] text-xs font-bold hover:bg-[#D5F36A] hover:text-[#000000] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{savingMode === "draft" ? "Saving..." : "Save Draft"}</span>
          </button>

          <button
            type="button"
            disabled={Boolean(savingMode)}
            onClick={() => handleSave("publish")}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#D5F36A] text-[#000000] text-xs font-bold hover:bg-white transition-colors cursor-pointer disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{savingMode === "publish" ? "Publishing..." : "Publish"}</span>
          </button>
        </div>
      </header>

      {/* Contextual Scope / Dual-Mode / Conflict Strip */}
      {editorTarget.kind === "dynamic-template" ? (
        <div className="px-4 py-2 bg-amber-400/15 border-b border-amber-400/30 text-amber-200 text-xs flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              <strong>Shared Global Dynamic Template ({editorTarget.templateType}):</strong> Publishing this template updates every matching website route unless overridden per record.
            </span>
          </div>
          {error ? <span className="text-red-300 font-bold">{error}</span> : null}
        </div>
      ) : null}

      {editorTarget.kind === "record-layout" ? (
        <div className="px-4 py-2 bg-[#D5F36A]/15 border-b border-[#D5F36A]/30 text-white text-xs flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[#D5F36A] shrink-0" />
            <span>
              <strong>Custom Visual Layout Override</strong> for <em>{editorTarget.recordTitle}</em> (bound fields stay synced with authoritative CMS record).
            </span>
          </div>
          <div className="flex items-center gap-2">
            {editorTarget.onOpenFormEditor ? (
              <button
                type="button"
                onClick={editorTarget.onOpenFormEditor}
                className="px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 text-[11px] font-bold cursor-pointer"
              >
                Edit Form Fields (Mode B)
              </button>
            ) : null}
            <button
              type="button"
              onClick={async () => {
                if (!confirm("Reset this record to inherit the shared Dynamic Template?")) return;
                await fetch("/api/admin/record-layout", {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    contentType: editorTarget.contentType,
                    recordId: editorTarget.recordId,
                    action: "reset-to-template",
                  }),
                });
                await onSaved();
                onClose();
              }}
              className="px-2.5 py-1 rounded bg-red-500/20 hover:bg-red-500/35 text-red-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset to Shared Template</span>
            </button>
          </div>
        </div>
      ) : null}

      {conflictState ? (
        <div className="px-4 py-2.5 bg-red-950 border-b border-red-400/50 text-red-100 text-xs flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>Concurrent Edit Warning:</strong> {error || "Modified in another session."}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleSave("publish", false, true)}
              className="px-3 py-1 rounded bg-red-500 text-white font-bold cursor-pointer"
            >
              Overwrite & Publish
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1 rounded bg-white/15 text-white font-semibold cursor-pointer"
            >
              Exit & Reload
            </button>
          </div>
        </div>
      ) : null}

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Sidebar */}
        <aside className="w-80 sm:w-[348px] shrink-0 bg-white border-r border-[#252525]/15 flex flex-col min-h-0 overflow-hidden">
          <div className="grid grid-cols-5 border-b border-[#252525]/15 bg-[#F7F5EF]">
            {(
              [
                { id: "widgets", label: "Add", Icon: LayoutGrid },
                { id: "inspector", label: "Edit", Icon: Settings },
                { id: "navigator", label: "Tree", Icon: Layers },
                { id: "page", label: "Page", Icon: ExternalLink },
                { id: "history", label: "History", Icon: History },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setLeftTab(id)}
                className={cn(
                  "py-2.5 flex flex-col items-center gap-1 text-[10px] font-bold uppercase tracking-wider cursor-pointer border-b-2 transition-colors",
                  leftTab === id
                    ? "bg-white text-[#000000] border-[#000000]"
                    : "text-[#252525]/65 border-transparent hover:text-[#000000]"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4">
            {notice ? (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{notice}</span>
              </div>
            ) : null}
            {error ? (
              <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            ) : null}

            {/* WIDGETS TAB */}
            {leftTab === "widgets" ? (
              <div className="space-y-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#252525]/50 absolute left-3 top-2.5" />
                  <input
                    type="search"
                    value={widgetQuery}
                    onChange={(e) => setWidgetQuery(e.target.value)}
                    placeholder="Search Studio widgets & cards..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#252525]/15 text-xs focus:outline-none focus:border-[#000000]"
                  />
                </div>

                <div className="flex flex-wrap gap-1">
                  {widgetCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setWidgetCategory(cat)}
                      className={cn(
                        "px-2 py-1 rounded-full text-[10px] font-bold cursor-pointer",
                        widgetCategory === cat
                          ? "bg-[#000000] text-[#D5F36A]"
                          : "bg-[#F7F5EF] text-[#252525]/75 hover:text-[#000000]"
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <p className="text-[11px] text-[#252525]/65">
                  Drag into any section/column/card or click to insert into{" "}
                  <strong className="text-[#000000]">
                    {findNodeById(doc.root, insertTargetParentId || "")?.name ||
                      "canvas"}
                  </strong>
                  .
                </p>

                <div className="grid grid-cols-2 gap-2">
                  {filteredWidgets.map((w) => (
                    <div
                      key={w.type}
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData(
                          STUDIO_DND_MIME,
                          JSON.stringify({
                            kind: "new-widget",
                            widgetType: w.type,
                          } satisfies StudioDragPayload)
                        );
                        e.dataTransfer.effectAllowed = "copy";
                      }}
                      onClick={() => handleAddWidget(w.type)}
                      className="p-3 rounded-xl border border-[#252525]/15 bg-[#F7F5EF] hover:border-[#000000] hover:bg-white cursor-grab active:cursor-grabbing transition-all space-y-1"
                    >
                      <span className="inline-block text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#000000] text-[#D5F36A]">
                        {w.category}
                      </span>
                      <p className="font-display text-xs font-bold text-[#000000]">
                        {w.label}
                      </p>
                      <p className="text-[10px] text-[#252525]/65 leading-snug">
                        {w.description}
                      </p>
                    </div>
                  ))}
                </div>

                {componentsList.length > 0 ? (
                  <div className="pt-3 border-t border-[#252525]/15 space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#000000]">
                      Saved Reusable Components ({componentsList.length})
                    </p>
                    <div className="space-y-1.5">
                      {componentsList.map((comp) => (
                        <button
                          key={comp.id}
                          type="button"
                          onClick={() => handleInsertComponentInstance(comp)}
                          className="w-full p-2.5 rounded-xl border border-[#252525]/15 bg-white hover:border-[#000000] text-left cursor-pointer flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-display text-xs font-bold text-[#000000] truncate">
                              {comp.name}
                            </p>
                            <p className="text-[10px] text-[#252525]/60 truncate">
                              Linked Master · {comp.exposedProps.length} props
                            </p>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-[#D5F36A] text-[#000000] text-[9px] font-extrabold shrink-0">
                            Insert
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* INSPECTOR TAB */}
            {leftTab === "inspector" ? (
              selectedNode ? (
                <NodeInspector
                  node={selectedNode}
                  parentNode={findParentNode(doc.root, selectedNode.id)}
                  breadcrumb={selectedBreadcrumb}
                  viewport={viewport}
                  activeCustomMaxWidthPx={activeCustomMaxWidthPx}
                  subTab={inspectorSubTab}
                  onChangeSubTab={setInspectorSubTab}
                  onSelectNode={(id) => handleSelectNode(id, true)}
                  dynamicTypes={dynamicTypes}
                  allDocumentIds={allDocumentCssIds}
                  registeredWidgets={activePluginWidgets}
                  onUpdateNode={(updater) =>
                    commitDoc(updateNode(doc.root, selectedNode.id, updater))
                  }
                  onInsertPresetContainer={(preset) =>
                    handleInsertStructuralFlexPreset(
                      preset,
                      isContainerNodeType(selectedNode.type)
                        ? selectedNode.id
                        : findParentNode(doc.root, selectedNode.id)?.id || null
                    )
                  }
                  onSelectCustomBreakpointWidth={(maxW) => {
                    setActiveCustomMaxWidthPx(maxW);
                    setCustomWidthPx(maxW);
                  }}
                  onCopyStyle={() => {
                    setCopiedStyle(pickStyleSnapshot(selectedNode));
                    setNotice(`Copied styles from "${selectedNode.name}".`);
                  }}
                  onPasteStyle={() => {
                    if (!copiedStyle || selectedNode.locked) return;
                    commitDoc(
                      updateNode(doc.root, selectedNode.id, (prev) => ({
                        ...prev,
                        styles: { ...prev.styles, ...copiedStyle.styles },
                        responsive: copiedStyle.responsive
                          ? JSON.parse(JSON.stringify(copiedStyle.responsive))
                          : prev.responsive,
                      }))
                    );
                  }}
                  hasCopiedStyle={Boolean(copiedStyle)}
                  onRequestAddChild={() => {
                    setInsertTargetParentId(selectedNode.id);
                    setLeftTab("widgets");
                  }}
                  onUploadFile={handleUploadFile}
                  onOpenMediaPicker={(opts) => setMediaPickerState(opts)}
                  onConvertGridToCards={handleConvertGridToCards}
                  componentsList={componentsList}
                  onSaveAsComponent={(n) => void handleSaveAsComponent(n)}
                  onEditMasterComponent={
                    onEditMasterComponent
                      ? (id) => {
                          if (confirmLeaveIfDirty()) onEditMasterComponent(id);
                        }
                      : undefined
                  }
                  onDetachComponent={(instNode, compDef) => {
                    const detached = detachComponentInstance(instNode, compDef);
                    commitDoc(
                      updateNode(doc.root, instNode.id, () => detached)
                    );
                    setSelectedNodeId(detached.id);
                    setNotice(`Detached "${compDef.name}" into standalone editable nodes.`);
                  }}
                />
              ) : (
                <div className="p-4 rounded-xl bg-[#F7F5EF] border border-[#252525]/15 text-xs text-[#252525]/70 space-y-2">
                  <p className="font-bold text-[#000000]">No element selected</p>
                  <p>
                    Click any section, card, container, heading, image, or button on the canvas (or open Tree) to inspect its Content, Style &amp; Advanced properties.
                  </p>
                </div>
              )
            ) : null}

            {/* STRUCTURE NAVIGATOR TAB */}
            {leftTab === "navigator" ? (
              <StructureNavigator
                root={doc.root}
                selectedNodeId={selectedNodeId}
                onSelectNode={(id) => {
                  handleSelectNode(id, false);
                  scrollNodeIntoCanvasView(id);
                }}
                onRenameNode={(id, nextName) =>
                  commitDoc(
                    updateNode(doc.root, id, (prev) => ({ ...prev, name: nextName }))
                  )
                }
                onToggleHidden={(id) =>
                  commitDoc(
                    updateNode(doc.root, id, (prev) => ({
                      ...prev,
                      hidden: !prev.hidden,
                    }))
                  )
                }
                onToggleLocked={(id) =>
                  commitDoc(
                    updateNode(doc.root, id, (prev) => ({
                      ...prev,
                      locked: !prev.locked,
                    }))
                  )
                }
                onDuplicateNode={handleDuplicateNode}
                onDeleteNode={handleDeleteNode}
                onMoveNode={(sourceId, targetParentId, targetIndex) => {
                  const next = moveNode(doc.root, sourceId, targetParentId, targetIndex);
                  if (next !== doc.root) commitDoc(next);
                }}
              />
            ) : null}

            {/* PAGE SETTINGS TAB */}
            {leftTab === "page" ? (
              <div className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#252525]/65 mb-1">
                    Page Title
                  </label>
                  <input
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      setDirty(true);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#252525]/20"
                  />
                </div>

                {page.pageType === "SYSTEM" ? (
                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[#252525]/65 mb-1">
                        Built-In Route Mode
                      </label>
                      <select
                        value={renderMode}
                        onChange={(e) => {
                          setRenderMode(e.target.value);
                          setDirty(true);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#252525]/20"
                      >
                        <option value="DEFAULT">Original Coded Layout</option>
                        <option value="BUILDER_APPEND">
                          Append Studio Sections Below Original
                        </option>
                        <option value="BUILDER_FULL">
                          Replace Live Page With Studio Canvas
                        </option>
                      </select>
                    </div>
                    <button
                      type="button"
                      disabled={restoringDefaults}
                      onClick={() => void handleRestoreDefaultSystemContent()}
                      className="w-full py-2 px-3 rounded-xl border border-[#252525]/25 bg-[#F7F5EF] hover:border-[#000000] hover:bg-[#D5F36A]/40 text-[#000000] text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>
                        {restoringDefaults
                          ? "Restoring Full Website Sections..."
                          : "Restore Full Built-In Page Sections"}
                      </span>
                    </button>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[#252525]/65 mb-1">
                        URL Slug
                      </label>
                      <input
                        value={slug}
                        onChange={(e) => {
                          setSlug(e.target.value);
                          setDirty(true);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#252525]/20 font-mono"
                      />
                    </div>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={showInNav}
                        onChange={(e) => {
                          setShowInNav(e.target.checked);
                          setDirty(true);
                        }}
                      />
                      <span>Include in Website Header Navigation</span>
                    </label>
                  </>
                )}

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#252525]/65 mb-1">
                    SEO Title
                  </label>
                  <input
                    value={seoTitle}
                    onChange={(e) => {
                      setSeoTitle(e.target.value);
                      setDirty(true);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#252525]/20"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#252525]/65 mb-1">
                    SEO Description
                  </label>
                  <textarea
                    rows={3}
                    value={seoDescription}
                    onChange={(e) => {
                      setSeoDescription(e.target.value);
                      setDirty(true);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#252525]/20"
                  />
                </div>

                {editorTarget.kind === "page" && allTemplates.length > 0 ? (
                  <div className="pt-2 border-t border-[#252525]/10 space-y-2.5">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[#252525]/65 mb-1">
                        Header Template Assignment
                      </label>
                      <select
                        value={headerTemplateId}
                        onChange={(e) => {
                          setHeaderTemplateId(e.target.value);
                          setDirty(true);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#252525]/20"
                      >
                        <option value="">Global Default / Rule Match</option>
                        {allTemplates
                          .filter((t) => t.type === "HEADER")
                          .map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name} ({t.status})
                            </option>
                          ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-[#252525]/65 mb-1">
                        Footer Template Assignment
                      </label>
                      <select
                        value={footerTemplateId}
                        onChange={(e) => {
                          setFooterTemplateId(e.target.value);
                          setDirty(true);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#252525]/20"
                      >
                        <option value="">Global Default / Rule Match</option>
                        {allTemplates
                          .filter((t) => t.type === "FOOTER")
                          .map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.name} ({t.status})
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>
                ) : null}

                <div className="pt-2 border-t border-[#252525]/10">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#252525]/65 mb-1">
                    Page-Level Custom CSS
                  </label>
                  <textarea
                    rows={5}
                    value={pageCss}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPageCss(val);
                      setDoc((prev) => ({
                        ...prev,
                        pageSettings: { ...(prev.pageSettings || {}), pageCss: val },
                      }));
                      setDirty(true);
                    }}
                    placeholder="/* Page-level rules */"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#252525]/20 font-mono"
                  />
                </div>

                <div className="pt-2 border-t border-[#252525]/10">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-[#252525]/65 mb-1">
                    Page-Level Custom JavaScript
                  </label>
                  <textarea
                    rows={4}
                    value={doc.pageSettings?.pageJs || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDoc((prev) => ({
                        ...prev,
                        pageSettings: { ...(prev.pageSettings || {}), pageJs: val },
                      }));
                      setDirty(true);
                    }}
                    placeholder="// Runs cleanly on live page mount inside try/catch"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#252525]/20 font-mono"
                  />
                </div>

                <a
                  href={page.routePath}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#000000] hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open Live Route ({page.routePath})</span>
                </a>
              </div>
            ) : null}

            {/* REVISIONS TAB */}
            {leftTab === "history" ? (
              <RevisionHistoryPanel
                pageId={page.id}
                onRestored={(restoredDoc, msg) => {
                  commitDoc(restoredDoc.root || [], restoredDoc.pageSettings);
                  setDirty(false);
                  setNotice(msg);
                }}
              />
            ) : null}
          </div>
        </aside>

        {/* Central Interactive Canvas */}
        <main
          ref={canvasScrollRef}
          tabIndex={0}
          aria-label="Page builder preview canvas"
          onClick={() => {
            setContextMenu(null);
            canvasScrollRef.current?.focus({ preventScroll: true });
          }}
          className="flex-1 min-h-0 overflow-y-auto overflow-x-auto overscroll-contain bg-[#232323] p-4 sm:p-8 focus:outline-none"
        >
          <div
            style={{
              width: canvasWidthStyle,
              maxWidth: customWidthPx ? undefined : "100%",
              zoom: zoomPct === 100 ? undefined : zoomPct / 100,
            }}
            className="mx-auto shrink-0 bg-white shadow-2xl rounded-2xl overflow-x-clip border border-white/15 transition-[width]"
          >
            <StudioPageRenderer
              document={doc}
              liveContext={effectiveLiveContext}
              interactive={{
                viewport,
                activeCustomMaxWidthPx,
                selectedNodeId,
                parentMap: new Map(),
                onSelectNode: (nodeId) => handleSelectNode(nodeId, true),
                onStepMoveNode: (nodeId, dir) =>
                  commitDoc(stepMoveNode(doc.root, nodeId, dir)),
                onDuplicateNode: handleDuplicateNode,
                onDeleteNode: handleDeleteNode,
                onDropPayload: handleDropPayload,
                onRequestAddInContainer: (parentId) => {
                  setInsertTargetParentId(parentId);
                  setLeftTab("widgets");
                },
                onInlineUpdateText: (nodeId, field, value) => {
                  commitDoc(
                    updateNode(doc.root, nodeId, (prev) => ({
                      ...prev,
                      content: { ...(prev.content || {}), [field]: value },
                    }))
                  );
                },
                onContextMenuNode: (nodeId, x, y) =>
                  setContextMenu({ nodeId, x, y }),
              }}
            />

            {/* Bottom Section & Layout Starter Bar */}
            <div className="p-8 bg-[#F7F5EF] border-t border-dashed border-[#252525]/25 text-center space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#252525]/70">
                + Add Section or Modular Template Block
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAddPresetSection("hero")}
                  className="px-3.5 py-2 rounded-full bg-[#000000] text-[#D5F36A] text-xs font-bold hover:bg-[#1A1A1A] cursor-pointer"
                >
                  + Hero Section
                </button>
                <button
                  type="button"
                  onClick={() => handleAddPresetSection("split-feature")}
                  className="px-3.5 py-2 rounded-full border border-[#252525]/20 bg-white text-xs font-bold hover:border-[#000000] cursor-pointer"
                >
                  + 2-Column Split
                </button>
                <button
                  type="button"
                  onClick={() => handleAddPresetSection("three-cards")}
                  className="px-3.5 py-2 rounded-full border border-[#252525]/20 bg-white text-xs font-bold hover:border-[#000000] cursor-pointer"
                >
                  + Nested Cards Grid
                </button>
                <button
                  type="button"
                  onClick={() => handleAddPresetSection("cta-band")}
                  className="px-3.5 py-2 rounded-full border border-[#252525]/20 bg-white text-xs font-bold hover:border-[#000000] cursor-pointer"
                >
                  + CTA Callout
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const sec = createStudioNode("section", "Flexbox Showcase Section");
                    const flexRow = buildStructuralFlexPreset("split-hero-flex");
                    sec.children = [flexRow];
                    commitDoc([...doc.root, sec]);
                    setSelectedNodeId(flexRow.id);
                    setInsertTargetParentId(flexRow.id);
                    setLeftTab("inspector");
                    setInspectorSubTab("layout");
                    requestAnimationFrame(() => scrollNodeIntoCanvasView(flexRow.id));
                  }}
                  className="px-3.5 py-2 rounded-full border border-[#252525]/20 bg-white text-xs font-bold hover:border-[#000000] cursor-pointer"
                >
                  + Split Flex Hero
                </button>
                <button
                  type="button"
                  onClick={() => handleAddWidget("section")}
                  className="px-3.5 py-2 rounded-full border border-[#252525]/20 bg-white text-xs font-semibold hover:border-[#000000] cursor-pointer"
                >
                  + Empty Section
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Right-Click Context Menu */}
      {contextMenu && ctxNode ? (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          node={ctxNode}
          hasCopiedNode={Boolean(copiedNode)}
          hasCopiedStyle={Boolean(copiedStyle)}
          hasParent={Boolean(findParentNode(doc.root, ctxNode.id))}
          onClose={() => setContextMenu(null)}
          onEdit={() => {
            setLeftTab("inspector");
            setContextMenu(null);
          }}
          onRename={() => {
            const nextName = window.prompt("Rename element:", ctxNode.name);
            if (nextName && nextName.trim()) {
              commitDoc(
                updateNode(doc.root, ctxNode.id, (prev) => ({
                  ...prev,
                  name: nextName.trim(),
                }))
              );
            }
            setContextMenu(null);
          }}
          onSelectParent={() => {
            const parent = findParentNode(doc.root, ctxNode.id);
            if (parent) handleSelectNode(parent.id, true);
            setContextMenu(null);
          }}
          onDuplicate={() => {
            handleDuplicateNode(ctxNode.id);
            setContextMenu(null);
          }}
          onCopyNode={() => {
            setCopiedNode(cloneSubtree(ctxNode, true));
            setNotice(`Copied "${ctxNode.name}" to Studio clipboard.`);
            setContextMenu(null);
          }}
          onPasteNode={() => {
            if (!copiedNode || ctxNode.locked) return;
            const pasteClone = cloneSubtree(copiedNode, true);
            const targetParent = isContainerNodeType(ctxNode.type)
              ? ctxNode.id
              : findParentNode(doc.root, ctxNode.id)?.id || null;
            commitDoc(insertNode(doc.root, targetParent, null, pasteClone));
            setSelectedNodeId(pasteClone.id);
            setContextMenu(null);
          }}
          onCopyStyle={() => {
            setCopiedStyle(pickStyleSnapshot(ctxNode));
            setNotice(`Copied styles from "${ctxNode.name}".`);
            setContextMenu(null);
          }}
          onPasteStyle={() => {
            if (!copiedStyle || ctxNode.locked) return;
            commitDoc(
              updateNode(doc.root, ctxNode.id, (prev) => ({
                ...prev,
                styles: { ...prev.styles, ...copiedStyle.styles },
                responsive: copiedStyle.responsive
                  ? JSON.parse(JSON.stringify(copiedStyle.responsive))
                  : prev.responsive,
              }))
            );
            setContextMenu(null);
          }}
          onResetStyle={() => {
            if (ctxNode.locked) return;
            commitDoc(
              updateNode(doc.root, ctxNode.id, (prev) => ({
                ...prev,
                styles: {},
                responsive: undefined,
              }))
            );
            setContextMenu(null);
          }}
          onSaveAsComponent={() => {
            void handleSaveAsComponent(ctxNode);
            setContextMenu(null);
          }}
          onEditMasterComponent={
            ctxNode.type === "component-instance" && onEditMasterComponent
              ? () => {
                  const compId = String(ctxNode.content?.componentId || "");
                  setContextMenu(null);
                  if (compId && confirmLeaveIfDirty()) {
                    onEditMasterComponent(compId);
                  }
                }
              : undefined
          }
          onToggleHide={() => {
            commitDoc(
              updateNode(doc.root, ctxNode.id, (prev) => ({
                ...prev,
                hidden: !prev.hidden,
              }))
            );
            setContextMenu(null);
          }}
          onToggleLock={() => {
            commitDoc(
              updateNode(doc.root, ctxNode.id, (prev) => ({
                ...prev,
                locked: !prev.locked,
              }))
            );
            setContextMenu(null);
          }}
          onDelete={() => {
            handleDeleteNode(ctxNode.id);
            setContextMenu(null);
          }}
        />
      ) : null}

      <MediaLibraryModal
        open={Boolean(mediaPickerState)}
        title={mediaPickerState?.title}
        allowedKinds={mediaPickerState?.allowedKinds}
        onSelect={(url) => {
          mediaPickerState?.onSelect(url);
          setMediaPickerState(null);
        }}
        onClose={() => setMediaPickerState(null)}
      />
    </div>
  );
}
