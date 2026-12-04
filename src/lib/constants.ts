export const BRAND = {
  name: "Nexora",
  tagline: "Digital Growth & Creative Agency",
  defaultEmail: "stackcodesign@gmail.com",
  colors: {
    aubergine: "#24132F",
    lime: "#D5F36A",
    ivory: "#F7F5EF",
    charcoal: "#252525",
    coral: "#E7A17B",
    white: "#FFFFFF",
  },
} as const;

export const SERVICE_DEPARTMENTS = {
  ECOMMERCE_WEB: {
    key: "ECOMMERCE_WEB",
    number: "01",
    name: "E-commerce & Web Development",
    shortName: "Web & E-commerce",
    purpose: "Build and improve digital storefronts and business websites.",
    businessValue: [
      "Professional digital presence",
      "Improved customer experience",
      "Better product presentation",
      "Stronger conversion opportunities",
      "Scalable digital infrastructure",
    ],
  },
  EMAIL_AUTOMATION: {
    key: "EMAIL_AUTOMATION",
    number: "02",
    name: "Email Marketing & Automation",
    shortName: "Email & Retention",
    purpose:
      "Help businesses communicate with customers, improve retention and generate more value from existing audiences.",
    businessValue: [
      "Better customer communication",
      "Improved customer retention",
      "Recovery of abandoned shopping opportunities",
      "Repeat purchase opportunities",
      "More effective lifecycle marketing",
    ],
  },
  DIGITAL_MARKETING: {
    key: "DIGITAL_MARKETING",
    number: "03",
    name: "Digital Marketing & Advertising",
    shortName: "Paid & Social",
    purpose: "Help businesses attract relevant audiences and generate demand.",
    businessValue: [
      "Increased visibility",
      "Audience acquisition",
      "Lead generation",
      "Traffic acquisition",
      "Better campaign performance",
    ],
  },
  SEO_GROWTH: {
    key: "SEO_GROWTH",
    number: "04",
    name: "SEO & Growth Optimisation",
    shortName: "SEO & CRO",
    purpose:
      "Improve discoverability, website performance and conversion opportunities.",
    businessValue: [
      "Better organic visibility",
      "Improved website experience",
      "Stronger search relevance",
      "Better conversion opportunities",
      "Sustainable traffic acquisition",
    ],
  },
} as const;

export type ServiceDepartmentKey = keyof typeof SERVICE_DEPARTMENTS;

export const PROJECT_CLASSIFICATIONS = {
  CLIENT: {
    label: "Client Project",
    description: "Verified client engagement",
  },
  INTERNAL: {
    label: "Internal Agency Project",
    description: "Internal Nexora build or system",
  },
  CONCEPT: {
    label: "Concept Project",
    description: "Agency concept showcase — not a commissioned client build",
  },
} as const;

export const ENQUIRY_STATUSES = [
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "PROPOSAL_SENT",
  "WON",
  "LOST",
  "ARCHIVED",
] as const;

export const ENQUIRY_STATUS_LABELS: Record<string, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  QUALIFIED: "Qualified",
  PROPOSAL_SENT: "Proposal Sent",
  WON: "Won",
  LOST: "Lost",
  ARCHIVED: "Archived",
};
