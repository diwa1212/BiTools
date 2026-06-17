/** Master data for the Bhilai-flavoured synthetic dataset. */

export const SEED = "ELITIA-BSP-2026";
export const START_DATE = "2024-04-01";
export const END_DATE = "2026-06-10"; // anchor: "yesterday" relative to demo week

export interface UnitDef {
  id: string;
  label: string;
  shop: string;
  planTpd: number; // planned tonnes/day at full rate
  kind: "bf" | "sms" | "mill" | "sinter" | "coke";
  cokeRate?: number; // kg/thm baseline (bf only)
}

export const SHOPS = [
  { id: "SH_COKE", label: "Coke & Sinter" },
  { id: "SH_IRON", label: "Iron — Blast Furnaces" },
  { id: "SH_STEEL", label: "Steel Melting" },
  { id: "SH_MILLS", label: "Rolling Mills" },
] as const;

export const UNITS: UnitDef[] = [
  { id: "COB", label: "Coke Ovens", shop: "SH_COKE", planTpd: 5600, kind: "coke" },
  { id: "SP3", label: "Sinter Plant 3", shop: "SH_COKE", planTpd: 9000, kind: "sinter" },
  { id: "BF1", label: "Blast Furnace 1", shop: "SH_IRON", planTpd: 1250, kind: "bf", cokeRate: 487 },
  { id: "BF4", label: "Blast Furnace 4", shop: "SH_IRON", planTpd: 1450, kind: "bf", cokeRate: 478 },
  { id: "BF5", label: "Blast Furnace 5", shop: "SH_IRON", planTpd: 1480, kind: "bf", cokeRate: 474 },
  { id: "BF6", label: "Blast Furnace 6", shop: "SH_IRON", planTpd: 1560, kind: "bf", cokeRate: 469 },
  { id: "BF7", label: "Blast Furnace 7", shop: "SH_IRON", planTpd: 2300, kind: "bf", cokeRate: 432 },
  { id: "BF8", label: "Blast Furnace 8 (Mahamaya)", shop: "SH_IRON", planTpd: 7900, kind: "bf", cokeRate: 406 },
  { id: "SMS2", label: "SMS-2", shop: "SH_STEEL", planTpd: 9800, kind: "sms" },
  { id: "SMS3", label: "SMS-3", shop: "SH_STEEL", planTpd: 8900, kind: "sms" },
  { id: "URM", label: "Universal Rail Mill", shop: "SH_MILLS", planTpd: 3300, kind: "mill" },
  { id: "RSM", label: "Rail & Structural Mill", shop: "SH_MILLS", planTpd: 1900, kind: "mill" },
  { id: "PLM", label: "Plate Mill", shop: "SH_MILLS", planTpd: 2950, kind: "mill" },
  { id: "WRM", label: "Wire Rod Mill", shop: "SH_MILLS", planTpd: 1350, kind: "mill" },
  { id: "MM", label: "Merchant Mill", shop: "SH_MILLS", planTpd: 1100, kind: "mill" },
];

export const DELAY_CAUSES = [
  "Maintenance",
  "Equipment breakdown",
  "Power supply",
  "Material shortage",
  "Operational",
  "Awaiting crane",
] as const;

/** Mill → product groups + grades */
export const MILL_PRODUCTS: Record<string, { productGroup: string; grades: { id: string; label: string }[] }[]> = {
  URM: [{ productGroup: "Rails", grades: [{ id: "GR-R260", label: "R260 (UIC 60E1)" }, { id: "GR-R350HT", label: "R350HT" }] }],
  RSM: [
    { productGroup: "Rails", grades: [{ id: "GR-IRS52", label: "IRS-52 kg" }] },
    { productGroup: "Structurals", grades: [{ id: "GR-E250", label: "E250 (Beams/Channels)" }, { id: "GR-E350", label: "E350" }] },
  ],
  PLM: [{ productGroup: "Plates", grades: [{ id: "GR-SAILMA350", label: "SAILMA 350" }, { id: "GR-IS2062", label: "IS 2062 E250" }] }],
  WRM: [{ productGroup: "Wire rods", grades: [{ id: "GR-WR8", label: "Wire rod 8mm" }, { id: "GR-TMT", label: "TMT (SeQR)" }] }],
  MM: [{ productGroup: "Merchant", grades: [{ id: "GR-ANGLES", label: "Angles & Channels" }, { id: "GR-ROUNDS", label: "Rounds" }] }],
};

export const DEFECTS: Record<string, string[]> = {
  Rails: ["Internal UT defect", "Surface crack", "Dimensional deviation", "End straightness"],
  Structurals: ["Dimensional deviation", "Surface defect", "Camber"],
  Plates: ["Lamination", "Surface defect", "Thickness deviation"],
  "Wire rods": ["Surface defect", "Diameter deviation", "Scale"],
  Merchant: ["Dimensional deviation", "Surface defect"],
};

export const CHEM_ELEMENTS = [
  { el: "C", min: 0.6, max: 0.82, badHigh: false },
  { el: "Mn", min: 0.7, max: 1.25, badHigh: false },
  { el: "S", min: 0.008, max: 0.025, badHigh: true },
  { el: "P", min: 0.008, max: 0.025, badHigh: true },
  { el: "Si", min: 0.13, max: 0.6, badHigh: false },
] as const;

export const CUSTOMERS = ["Indian Railways", "RITES", "IRCON", "L&T Construction", "NTPC", "Tata Projects", "NBCC"] as const;

export const DEPTS_FIN = [
  { id: "D_IRON", label: "Iron Making" },
  { id: "D_STEEL", label: "Steel Melting" },
  { id: "D_MILLS", label: "Rolling Mills" },
  { id: "D_UTIL", label: "Utilities & Power" },
  { id: "D_MAINT", label: "Maintenance" },
  { id: "D_ADMIN", label: "Admin & Marketing" },
] as const;

export const COST_CENTERS: { id: string; label: string; dept: string }[] = [
  { id: "CC-3101", label: "Blast Furnace Operations", dept: "D_IRON" },
  { id: "CC-3102", label: "Coke Ovens & Sinter", dept: "D_IRON" },
  { id: "CC-3201", label: "SMS-2 Operations", dept: "D_STEEL" },
  { id: "CC-3202", label: "SMS-3 Operations", dept: "D_STEEL" },
  { id: "CC-3301", label: "Universal Rail Mill", dept: "D_MILLS" },
  { id: "CC-3302", label: "Rail & Structural Mill", dept: "D_MILLS" },
  { id: "CC-3303", label: "Plate Mill", dept: "D_MILLS" },
  { id: "CC-3304", label: "Wire Rod & Merchant Mills", dept: "D_MILLS" },
  { id: "CC-3401", label: "Power & Utilities", dept: "D_UTIL" },
  { id: "CC-3501", label: "Central Maintenance", dept: "D_MAINT" },
  { id: "CC-3601", label: "Admin & Township", dept: "D_ADMIN" },
  { id: "CC-3602", label: "Marketing & Despatch", dept: "D_ADMIN" },
];

/** category → { dailyCr: ₹ Cr/day budget, weights per cost center id } */
export const FIN_CATEGORIES: {
  category: string;
  dailyCr: number;
  glAccount: string;
  weights: Record<string, number>;
}[] = [
  {
    category: "Revenue",
    dailyCr: 58,
    glAccount: "300100",
    weights: { "CC-3602": 1 },
  },
  {
    category: "Raw material",
    dailyCr: 24.5,
    glAccount: "400110",
    weights: { "CC-3101": 0.52, "CC-3102": 0.3, "CC-3201": 0.09, "CC-3202": 0.09 },
  },
  {
    category: "Employee",
    dailyCr: 8.2,
    glAccount: "410200",
    weights: { "CC-3101": 0.13, "CC-3102": 0.08, "CC-3201": 0.11, "CC-3202": 0.1, "CC-3301": 0.09, "CC-3302": 0.08, "CC-3303": 0.08, "CC-3304": 0.07, "CC-3401": 0.06, "CC-3501": 0.1, "CC-3601": 0.1 },
  },
  {
    category: "Energy",
    dailyCr: 6.8,
    glAccount: "420300",
    weights: { "CC-3101": 0.18, "CC-3201": 0.2, "CC-3202": 0.18, "CC-3301": 0.09, "CC-3303": 0.08, "CC-3401": 0.27 },
  },
  {
    category: "Stores & spares",
    dailyCr: 4.3,
    glAccount: "430400",
    weights: { "CC-3101": 0.16, "CC-3102": 0.1, "CC-3201": 0.13, "CC-3202": 0.12, "CC-3301": 0.1, "CC-3302": 0.08, "CC-3303": 0.09, "CC-3501": 0.22 },
  },
  {
    category: "Services",
    dailyCr: 3.6,
    glAccount: "440500",
    weights: { "CC-3501": 0.3, "CC-3601": 0.25, "CC-3401": 0.15, "CC-3101": 0.15, "CC-3201": 0.15 },
  },
  {
    category: "Depreciation",
    dailyCr: 3.4,
    glAccount: "450600",
    weights: { "CC-3101": 0.22, "CC-3201": 0.16, "CC-3202": 0.14, "CC-3301": 0.18, "CC-3303": 0.12, "CC-3401": 0.18 },
  },
  {
    category: "Other",
    dailyCr: 2.6,
    glAccount: "460700",
    weights: { "CC-3601": 0.55, "CC-3602": 0.45 },
  },
];

export const POSTED_BY = ["S. Verma", "R. Sahu", "A. Khan", "P. Mishra", "N. Reddy", "K. Sinha"] as const;

export const MATERIALS = [
  { id: "RM-COKCOAL", label: "Imported coking coal", group: "Raw materials", normDays: 12, ratePerT: 19500, consTpd: 8200 },
  { id: "RM-IRONORE", label: "Iron ore fines (Dalli-Rajhara)", group: "Raw materials", normDays: 20, ratePerT: 5200, consTpd: 14500 },
  { id: "RM-LIMESTONE", label: "BF-grade limestone (Nandini)", group: "Fluxes", normDays: 14, ratePerT: 1850, consTpd: 2600 },
  { id: "RM-DOLOMITE", label: "Dolomite (Hirri)", group: "Fluxes", normDays: 12, ratePerT: 1650, consTpd: 1900 },
  { id: "RM-FERROMN", label: "Ferro manganese", group: "Ferro alloys", normDays: 25, ratePerT: 88000, consTpd: 95 },
  { id: "RM-FERROSI", label: "Ferro silicon", group: "Ferro alloys", normDays: 25, ratePerT: 102000, consTpd: 60 },
  { id: "SP-ROLLS", label: "Mill rolls & bearings", group: "Spares", normDays: 45, ratePerT: 240000, consTpd: 8 },
  { id: "SP-REFRAC", label: "Refractories", group: "Spares", normDays: 30, ratePerT: 65000, consTpd: 110 },
] as const;

export const VENDORS: { id: string; label: string; city: string; otif: number }[] = [
  { id: "V-10012", label: "Jharia Coal Traders", city: "Dhanbad", otif: 0.88 },
  { id: "V-10023", label: "BHP Coal International", city: "Kolkata", otif: 0.95 },
  { id: "V-10031", label: "NMDC Limited", city: "Raipur", otif: 0.93 },
  { id: "V-10044", label: "ACC Mineral Resources", city: "Bilaspur", otif: 0.9 },
  { id: "V-10058", label: "Sarda Energy & Minerals", city: "Raipur", otif: 0.87 },
  { id: "V-10067", label: "Maithan Alloys", city: "Asansol", otif: 0.91 },
  { id: "V-10072", label: "IFGL Refractories", city: "Rourkela", otif: 0.92 },
  { id: "V-10085", label: "SKF Bearings India", city: "Pune", otif: 0.94 },
  { id: "V-10093", label: "Vesuvius India", city: "Kolkata", otif: 0.9 },
  { id: "V-10101", label: "Tega Industries", city: "Kolkata", otif: 0.89 },
];

export const HR_DEPTS = [
  { id: "HD_IRON", label: "Iron Making", headcount: 3900 },
  { id: "HD_STEEL", label: "Steel Melting", headcount: 3400 },
  { id: "HD_MILLS", label: "Rolling Mills", headcount: 4300 },
  { id: "HD_COKE", label: "Coke Ovens", headcount: 1900 },
  { id: "HD_UTIL", label: "Utilities & Power", headcount: 2100 },
  { id: "HD_MAINT", label: "Maintenance", headcount: 3700 },
  { id: "HD_QA", label: "Quality & Laboratories", headcount: 950 },
  { id: "HD_SCM", label: "SCM & Stores", headcount: 1300 },
  { id: "HD_ADMIN", label: "Admin & Services", headcount: 2600 },
  { id: "HD_SAFETY", label: "Safety & Fire Services", headcount: 450 },
] as const;

export const SAFETY_DESCRIPTIONS: Record<string, string[]> = {
  "Near miss": [
    "Slag splash near ladle transfer — area barricaded",
    "Crane load swing close to walkway",
    "Hot scale fall near roller table",
    "Gas detector alarm near stove platform",
    "Slippery patch on mill floor reported",
  ],
  "First aid": [
    "Minor burn during sample collection",
    "Hand abrasion while changing guides",
    "Eye irritation — dust exposure",
    "Minor cut during maintenance job",
  ],
  LTI: [
    "Hot slab handling injury — lost workdays",
    "Fall from platform during repair — lost workdays",
    "Finger crush during roll change — lost workdays",
  ],
};

export const TICKET_CATEGORIES: { category: string; team: string; share: number }[] = [
  { category: "Network", team: "IT-Network", share: 0.16 },
  { category: "SAP / ERP", team: "SAP CoE", share: 0.27 },
  { category: "Hardware", team: "IT-EUC", share: 0.18 },
  { category: "Email & Collaboration", team: "IT-EUC", share: 0.12 },
  { category: "Shopfloor Automation", team: "Automation", share: 0.15 },
  { category: "Access & Accounts", team: "IT-Security", share: 0.12 },
];

export const TICKET_SUMMARIES: Record<string, string[]> = {
  Network: ["Link down at loading bay switch", "Wi-Fi dead zone in control room", "VPN drops for vendor portal", "Core switch port flapping"],
  "SAP / ERP": ["PO release strategy stuck", "GRN posting error M7-021", "Payroll variant not executing", "Backflush failing for order"],
  Hardware: ["Workstation not booting", "Printer offline in despatch", "Scanner gun battery issues", "Monitor flicker at weighbridge"],
  "Email & Collaboration": ["Mailbox full — archive request", "Distribution list update", "Meeting room device offline"],
  "Shopfloor Automation": ["Level-2 data not flowing to SAP", "PLC alarm flooding HMI", "Pyrometer reading frozen", "Weighbridge integration timeout"],
  "Access & Accounts": ["New joinee SAP id request", "Role conflict in authorization", "Password reset — locked account"],
};
