import { makeNodeId } from "@/lib/studio/tree";
import type { StudioNode, StudioStyleProps } from "@/lib/studio/types";

export interface FlexboxStylePreset {
  id: string;
  label: string;
  description: string;
  desktop: Partial<StudioStyleProps>;
  tablet?: Partial<StudioStyleProps>;
  mobile?: Partial<StudioStyleProps>;
}

export const FLEXBOX_STYLE_PRESETS: FlexboxStylePreset[] = [
  {
    id: "horizontal-start",
    label: "Horizontal Start",
    description: "Row, start-aligned, centered cross-axis",
    desktop: {
      display: "flex",
      flexDirection: "row",
      justifyContent: "flex-start",
      alignItems: "center",
      flexWrap: "wrap",
      gapCss: "16px",
    },
  },
  {
    id: "horizontal-center",
    label: "Horizontal Center",
    description: "Row centered on both axes",
    desktop: {
      display: "flex",
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      flexWrap: "wrap",
      gapCss: "16px",
    },
  },
  {
    id: "horizontal-between",
    label: "Horizontal Space Between",
    description: "Distribute first and last items to edges",
    desktop: {
      display: "flex",
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "nowrap",
      gapCss: "24px",
    },
  },
  {
    id: "horizontal-around",
    label: "Horizontal Space Around",
    description: "Equal outer half-spaces & full inner spaces",
    desktop: {
      display: "flex",
      flexDirection: "row",
      justifyContent: "space-around",
      alignItems: "center",
      flexWrap: "wrap",
      gapCss: "20px",
    },
  },
  {
    id: "horizontal-evenly",
    label: "Horizontal Space Evenly",
    description: "Identical gaps between all items & container edges",
    desktop: {
      display: "flex",
      flexDirection: "row",
      justifyContent: "space-evenly",
      alignItems: "center",
      flexWrap: "wrap",
      gapCss: "20px",
    },
  },
  {
    id: "vertical-start",
    label: "Vertical Start",
    description: "Column flowing top to bottom",
    desktop: {
      display: "flex",
      flexDirection: "column",
      justifyContent: "flex-start",
      alignItems: "stretch",
      flexWrap: "nowrap",
      gapCss: "16px",
    },
  },
  {
    id: "vertical-center",
    label: "Vertical Center",
    description: "Column centered horizontally & vertically",
    desktop: {
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      alignItems: "center",
      flexWrap: "nowrap",
      gapCss: "16px",
    },
  },
  {
    id: "vertical-end",
    label: "Vertical End",
    description: "Column anchored to the bottom",
    desktop: {
      display: "flex",
      flexDirection: "column",
      justifyContent: "flex-end",
      alignItems: "stretch",
      flexWrap: "nowrap",
      gapCss: "16px",
    },
  },
  {
    id: "vertical-stretch",
    label: "Vertical Stretch",
    description: "Column stretching all children full width",
    desktop: {
      display: "flex",
      flexDirection: "column",
      justifyContent: "flex-start",
      alignItems: "stretch",
      flexWrap: "nowrap",
      gapCss: "16px",
    },
  },
  {
    id: "reversed-horizontal",
    label: "Reversed Horizontal",
    description: "Row flowing right to left",
    desktop: {
      display: "flex",
      flexDirection: "row-reverse",
      justifyContent: "flex-start",
      alignItems: "center",
      flexWrap: "wrap",
      gapCss: "24px",
    },
  },
  {
    id: "reversed-vertical",
    label: "Reversed Vertical",
    description: "Column flowing bottom to top",
    desktop: {
      display: "flex",
      flexDirection: "column-reverse",
      justifyContent: "flex-start",
      alignItems: "stretch",
      flexWrap: "nowrap",
      gapCss: "16px",
    },
  },
  {
    id: "responsive-row-col",
    label: "Responsive Row → Col",
    description: "Desktop row (32px) → Tablet (20px) → Mobile stack (16px)",
    desktop: {
      display: "flex",
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "nowrap",
      gapCss: "32px",
    },
    tablet: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gapCss: "20px",
    },
    mobile: {
      flexDirection: "column",
      justifyContent: "center",
      alignItems: "stretch",
      gapCss: "16px",
    },
  },
];

export type StructuralFlexPresetId =
  | "two-column-flex"
  | "three-column-flex"
  | "card-row-flex"
  | "centered-hero-flex"
  | "split-hero-flex";

export const STRUCTURAL_FLEX_PRESETS: Array<{
  id: StructuralFlexPresetId;
  label: string;
  description: string;
}> = [
  {
    id: "two-column-flex",
    label: "2-Column Flex Row",
    description: "Editable side-by-side containers stacking on mobile",
  },
  {
    id: "three-column-flex",
    label: "3-Column Flex Row",
    description: "Three equal flex-grow columns with responsive wrap",
  },
  {
    id: "card-row-flex",
    label: "Equal-Height Card Row",
    description: "Wrapping Flexbox card gallery",
  },
  {
    id: "centered-hero-flex",
    label: "Centered Hero Flex",
    description: "Vertically & horizontally centered stack with inline CTA row",
  },
  {
    id: "split-hero-flex",
    label: "Split Hero (Nested Flex)",
    description: "Row parent -> left copy column + right visual column",
  },
];

/** Builds fully editable, non-locked nested Flexbox container structures cleanly. */
export function buildStructuralFlexPreset(
  preset: StructuralFlexPresetId
): StudioNode {
  if (preset === "two-column-flex") {
    return {
      id: makeNodeId("flx"),
      type: "container",
      name: "Two-Column Flex Container",
      content: {},
      styles: {
        display: "flex",
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "stretch",
        flexWrap: "nowrap",
        gapCss: "32px",
      },
      responsive: {
        tablet: { gapCss: "20px" },
        mobile: { flexDirection: "column", alignItems: "stretch", gapCss: "16px" },
      },
      children: [
        {
          id: makeNodeId("col"),
          type: "container",
          name: "Left Flex Column",
          content: {},
          styles: {
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "flex-start",
            gapCss: "14px",
            flexGrow: 1,
            flexBasis: "0%",
            paddingTop: 20,
            paddingRight: 20,
            paddingBottom: 20,
            paddingLeft: 20,
            backgroundMode: "solid",
            backgroundColor: "#F7F5EF",
            borderRadius: "16px",
          },
          responsive: { mobile: { flexBasis: "auto", width: "100%" } },
          children: [
            {
              id: makeNodeId("hdg"),
              type: "heading",
              name: "Column 1 Title",
              content: { tag: "h3", eyebrow: "PILLAR A", text: "Strategic Foundation" },
              styles: { fontFamily: "display", fontSize: "xl", fontWeight: "bold" },
              children: [],
            },
            {
              id: makeNodeId("txt"),
              type: "text",
              name: "Column 1 Copy",
              content: { text: "Customize alignment, direction, and grow/shrink freely." },
              styles: { fontSize: "sm" },
              children: [],
            },
          ],
        },
        {
          id: makeNodeId("col"),
          type: "container",
          name: "Right Flex Column",
          content: {},
          styles: {
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "flex-start",
            gapCss: "14px",
            flexGrow: 1,
            flexBasis: "0%",
            paddingTop: 20,
            paddingRight: 20,
            paddingBottom: 20,
            paddingLeft: 20,
            backgroundMode: "solid",
            backgroundColor: "#F7F5EF",
            borderRadius: "16px",
          },
          responsive: { mobile: { flexBasis: "auto", width: "100%" } },
          children: [
            {
              id: makeNodeId("hdg"),
              type: "heading",
              name: "Column 2 Title",
              content: { tag: "h3", eyebrow: "PILLAR B", text: "Scalable Architecture" },
              styles: { fontFamily: "display", fontSize: "xl", fontWeight: "bold" },
              children: [],
            },
            {
              id: makeNodeId("txt"),
              type: "text",
              name: "Column 2 Copy",
              content: { text: "Switch between Desktop Row and Mobile Column independently." },
              styles: { fontSize: "sm" },
              children: [],
            },
          ],
        },
      ],
    };
  }

  if (preset === "three-column-flex") {
    const mkCol = (idx: number, title: string): StudioNode => ({
      id: makeNodeId("col"),
      type: "container",
      name: `Flex Column ${idx}`,
      content: {},
      styles: {
        display: "flex",
        flexDirection: "column",
        justifyContent: "flex-start",
        alignItems: "flex-start",
        gapCss: "12px",
        flexGrow: 1,
        flexShrink: 1,
        flexBasis: "260px",
        paddingTop: 20,
        paddingRight: 20,
        paddingBottom: 20,
        paddingLeft: 20,
        backgroundMode: "solid",
        backgroundColor: "#FFFFFF",
        borderWidth: 1,
        borderStyle: "solid",
        borderColor: "rgba(37,37,37,0.14)",
        borderRadius: "20px",
      },
      children: [
        {
          id: makeNodeId("hdg"),
          type: "heading",
          name: `Heading ${idx}`,
          content: { tag: "h3", eyebrow: `0${idx}`, text: title },
          styles: { fontFamily: "display", fontSize: "lg", fontWeight: "bold" },
          children: [],
        },
        {
          id: makeNodeId("txt"),
          type: "text",
          name: `Description ${idx}`,
          content: { text: "Responsive flex basis wraps gracefully across viewports." },
          styles: { fontSize: "sm" },
          children: [],
        },
      ],
    });
    return {
      id: makeNodeId("flx"),
      type: "container",
      name: "Three-Column Flex Container",
      content: {},
      styles: {
        display: "flex",
        flexDirection: "row",
        justifyContent: "flex-start",
        alignItems: "stretch",
        flexWrap: "wrap",
        gapCss: "24px",
      },
      children: [
        mkCol(1, "Discovery & Funnel"),
        mkCol(2, "Conversion Architecture"),
        mkCol(3, "Lifecycle Retention"),
      ],
    };
  }

  if (preset === "card-row-flex") {
    const mkCard = (badge: string, title: string): StudioNode => ({
      id: makeNodeId("crd"),
      type: "card",
      name: title,
      content: { equalHeight: true },
      styles: {
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        alignItems: "flex-start",
        gapCss: "14px",
        flexGrow: 1,
        flexShrink: 1,
        flexBasis: "280px",
        paddingTop: 24,
        paddingRight: 24,
        paddingBottom: 24,
        paddingLeft: 24,
        backgroundMode: "solid",
        backgroundColor: "#FFFFFF",
        borderRadius: "20px",
        hoverEffect: "lift",
      },
      children: [
        {
          id: makeNodeId("hdg"),
          type: "heading",
          name: "Card Title",
          content: { tag: "h3", eyebrow: badge, text: title },
          styles: { fontFamily: "display", fontSize: "lg", fontWeight: "bold" },
          children: [],
        },
        {
          id: makeNodeId("txt"),
          type: "text",
          name: "Card Summary",
          content: { text: "Equal-height Flexbox cards align buttons cleanly along the bottom edge." },
          styles: { fontSize: "sm", flexGrow: 1 },
          children: [],
        },
        {
          id: makeNodeId("btn"),
          type: "button",
          name: "Card Action",
          content: { label: "Explore More", href: "/services", variant: "outline-dark" },
          styles: { alignSelf: "flex-start" },
          children: [],
        },
      ],
    });
    return {
      id: makeNodeId("flx"),
      type: "container",
      name: "Equal-Height Card Row",
      content: {},
      styles: {
        display: "flex",
        flexDirection: "row",
        justifyContent: "flex-start",
        alignItems: "stretch",
        flexWrap: "wrap",
        gapCss: "24px",
      },
      children: [
        mkCard("01", "Storefront Engineering"),
        mkCard("02", "Email Automation"),
        mkCard("03", "Paid Acquisition"),
      ],
    };
  }

  if (preset === "centered-hero-flex") {
    return {
      id: makeNodeId("flx"),
      type: "container",
      name: "Centered Hero Content",
      content: {},
      styles: {
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        gapCss: "20px",
        minHeight: "460px",
        maxWidth: "820px",
        paddingTop: 48,
        paddingRight: 24,
        paddingBottom: 48,
        paddingLeft: 24,
      },
      children: [
        {
          id: makeNodeId("hdg"),
          type: "heading",
          name: "Hero Title",
          content: { tag: "h1", eyebrow: "CONNECTED DIGITAL GROWTH", text: "We build systems that convert attention into revenue." },
          styles: { fontFamily: "display", fontSize: "4xl", fontWeight: "extrabold", textAlign: "center" },
          children: [],
        },
        {
          id: makeNodeId("txt"),
          type: "text",
          name: "Hero Copy",
          content: { text: "High-converting storefronts, lead pipelines, and lifecycle retention arranged with precision Flexbox control." },
          styles: { fontSize: "lg", textAlign: "center", maxWidth: "620px" },
          children: [],
        },
        {
          id: makeNodeId("row"),
          type: "container",
          name: "CTA Button Group",
          content: {},
          styles: {
            display: "flex",
            flexDirection: "row",
            justifyContent: "center",
            alignItems: "center",
            flexWrap: "wrap",
            gapCss: "12px",
          },
          children: [
            {
              id: makeNodeId("btn"),
              type: "button",
              name: "Primary CTA",
              content: { label: "Start a Project", href: "/start-a-project", variant: "lime" },
              styles: {},
              children: [],
            },
            {
              id: makeNodeId("btn"),
              type: "button",
              name: "Secondary CTA",
              content: { label: "View Our Work", href: "/work", variant: "outline-dark" },
              styles: {},
              children: [],
            },
          ],
        },
      ],
    };
  }

  // split-hero-flex
  return {
    id: makeNodeId("flx"),
    type: "container",
    name: "Split Hero (Row Parent)",
    content: {},
    styles: {
      display: "flex",
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      flexWrap: "nowrap",
      gapCss: "40px",
      minHeight: "440px",
    },
    responsive: {
      tablet: { gapCss: "24px" },
      mobile: { flexDirection: "column", alignItems: "stretch", gapCss: "24px" },
    },
    children: [
      {
        id: makeNodeId("col"),
        type: "container",
        name: "Left Copy Column",
        content: {},
        styles: {
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "flex-start",
          gapCss: "18px",
          flexGrow: 1,
          flexBasis: "0%",
        },
        responsive: { mobile: { flexBasis: "auto", width: "100%" } },
        children: [
          {
            id: makeNodeId("hdg"),
            type: "heading",
            name: "Split Hero Heading",
            content: { tag: "h1", eyebrow: "GROWTH SYSTEMS", text: "Digital execution that compounds." },
            styles: { fontFamily: "display", fontSize: "4xl", fontWeight: "extrabold", textAlign: "left" },
            children: [],
          },
          {
            id: makeNodeId("txt"),
            type: "text",
            name: "Split Hero Copy",
            content: { text: "Independent nested Flexbox columns let you rearrange, align, and reverse direction per viewport." },
            styles: { fontSize: "base", textAlign: "left" },
            children: [],
          },
          {
            id: makeNodeId("row"),
            type: "container",
            name: "Hero Buttons Row",
            content: {},
            styles: {
              display: "flex",
              flexDirection: "row",
              justifyContent: "flex-start",
              alignItems: "center",
              flexWrap: "wrap",
              gapCss: "12px",
            },
            children: [
              {
                id: makeNodeId("btn"),
                type: "button",
                name: "Primary CTA",
                content: { label: "Book Strategy Call", href: "/start-a-project", variant: "lime" },
                styles: {},
                children: [],
              },
              {
                id: makeNodeId("btn"),
                type: "button",
                name: "Explore Work",
                content: { label: "Our Work", href: "/work", variant: "outline-dark" },
                styles: {},
                children: [],
              },
            ],
          },
        ],
      },
      {
        id: makeNodeId("col"),
        type: "container",
        name: "Right Visual Column",
        content: {},
        styles: {
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "stretch",
          gapCss: "12px",
          flexGrow: 1,
          flexBasis: "0%",
        },
        responsive: { mobile: { flexBasis: "auto", width: "100%" } },
        children: [
          {
            id: makeNodeId("img"),
            type: "image",
            name: "Hero Visual",
            content: {
              url: "/images/work/velora-beauty.svg",
              alt: "Hero Showcase Visual",
              aspect: "16:9",
              objectFit: "cover",
            },
            styles: { borderRadius: "24px", overflow: "hidden" },
            children: [],
          },
        ],
      },
    ],
  };
}
