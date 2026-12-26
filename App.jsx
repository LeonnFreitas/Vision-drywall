import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  LayoutDashboard,
  KanbanSquare,
  Package,
  Map as MapIcon,
  CheckSquare,
  FileBarChart2,
  Users,
  ClipboardCheck,
  Plus,
  Search,
  X,
  Trash2,
  Edit3,
  CheckCircle2,
  Clock,
  PlayCircle,
  Printer,
  Download,
  MapPin,
  List,
  LayoutGrid,
  Minus,
  Check,
  Upload,
  ZoomIn,
  ZoomOut,
  WifiOff,
  Cloud,
  Building2,
  DollarSign,
  Briefcase,
  Phone,
  Calendar,
  Wrench,
  BatteryCharging,
  Receipt,
  AlertTriangle,
  Camera,
  FileText,
} from 'lucide-react';

// ============================================================================
// OFFICIAL BRAND LOGO COMPONENT (VISION DRYWALL)
// ============================================================================
const BRAND_BLUE = '#335DFF';

function VisionDrywallLogo({ size = 34 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Vision Drywall Logo"
      className="shrink-0"
    >
      <path d="M8 6H34V32H24V16H8V6Z" fill="#FFFFFF" />
      <rect x="8" y="20" width="12" height="12" fill={BRAND_BLUE} />
    </svg>
  );
}

// ============================================================================
// FIREBASE CLOUD CONFIG (Paste your free Firebase project keys here)
// Leave apiKey empty to keep running in localStorage fallback mode
// ============================================================================
const MANUAL_FIREBASE_CONFIG = {
apiKey: "AIzaSy...",
authDomain: "vision-drywall-81a86.firebaseapp.com",
projectId: "vision-drywall-81a86",
storageBucket: "vision-drywall-81a86.firebasestorage.app",
messagingSenderId: "871173867342",
appId: "1:871173867342:web:...",
};

const STORAGE_KEYS = {
  projects: 'vision_drywall_ipad_projects_v1',
  selectedProject: 'vision_drywall_ipad_selected_project_v1',
  tasks: 'vision_drywall_ipad_tasks_v2',
  todos: 'vision_drywall_ipad_todos_v2',
  pins: 'vision_drywall_ipad_pins_v2',
  blueprints: 'vision_drywall_ipad_blueprints_v2',
  categories: 'vision_drywall_ipad_categories_v2',
  employees: 'vision_drywall_ipad_employees_v2',
  inventory: 'vision_drywall_ipad_inventory_v2',
  materialLogs: 'vision_drywall_ipad_mat_logs_v2',
  tools: 'vision_drywall_ipad_tools_v1',
  timesheets: 'vision_drywall_ipad_timesheets_v1',
  damages: 'vision_drywall_ipad_damages_v1',
  jobProgressMap: 'vision_drywall_ipad_job_progress_map_v1',
  jobProgressLegacy: 'vision_drywall_ipad_job_progress_v2',
};

const DEFAULT_PROJECT_ID = 'proj-default';

const readLocal = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeLocal = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    console.warn('localStorage limit reached:', err);
  }
};

// ============================================================================
// INDEXEDDB HELPER FOR LARGE BLUEPRINTS (PDFs / Photos / CAD files)
// Stores hundreds of MB locally on iPad without hitting the 5MB localStorage cap
// ============================================================================
const IDB_NAME = 'vision_drywall_idb_v1';
const IDB_STORE = 'kv';

const openIdb = () =>
  new Promise((resolve, reject) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    } catch (err) {
      reject(err);
    }
  });

const idbGet = async (key) => {
  try {
    const db = await openIdb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('IndexedDB read error:', err);
    return null;
  }
};

const idbSet = async (key, val) => {
  try {
    const db = await openIdb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const req = tx.objectStore(IDB_STORE).put(val, key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('IndexedDB write error:', err);
    return false;
  }
};

const genId = (prefix = 'id') => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

// ============================================================================
// DOMAIN CONSTANTS
// ============================================================================
const DEFAULT_CATEGORIES = [
  'Layout',
  'Metal Frame',
  'Insulation',
  'Drywall',
  'Fire Tape',
  'Fire Caulking',
];

const CATEGORY_COLORS = [
  '#335DFF',
  '#0EA5E9',
  '#F59E0B',
  '#64748B',
  '#EA580C',
  '#EF4444',
  '#10B981',
  '#8B5CF6',
];

const STATUSES = ['Ready to Start', 'In Progress', 'Completed'];

const STATUS_META = {
  'Ready to Start': {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    dot: 'bg-amber-500',
    icon: PlayCircle,
    short: 'Ready',
  },
  'In Progress': {
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    dot: 'bg-blue-500',
    icon: Clock,
    short: 'In Prog',
  },
  Completed: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    dot: 'bg-emerald-500',
    icon: CheckCircle2,
    short: 'Done',
  },
};

const EMPLOYEE_ROLES = [
  'Foreman',
  'Layout',
  'Framer',
  'Insulator',
  'Boardman',
  'Taper',
  'Firestop',
  'Helper',
];

const PAY_SCHEDULES = [
  'Weekly (Friday)',
  'Bi-weekly (Friday)',
  'Semi-monthly (1st & 15th)',
  'Monthly',
  'Per Job / Piecework',
];

const JOB_PROGRESS_STAGES = [
  { key: 'studs', label: 'Steel Stud & Backing' },
  { key: 'mep', label: 'MEP / Firestop Sign-Off' },
  { key: 'insulation', label: 'Insulation' },
  { key: 'boarding', label: 'Boarding (Type)' },
  { key: 'taping', label: 'Taping & Mud (Level)' },
  { key: 'sanding', label: 'Sanding / Paint Ready' },
];

const JP_STATUS_ORDER = ['NS', 'IP', 'QC', 'C'];
const JP_STATUS_META = {
  NS: { label: 'Not Started', cls: 'bg-slate-100 text-slate-600 border-slate-300', weight: 0 },
  IP: { label: 'In Progress', cls: 'bg-blue-50 text-blue-700 border-blue-300', weight: 0.4 },
  QC: { label: 'Awaiting QC', cls: 'bg-amber-50 text-amber-700 border-amber-300', weight: 0.75 },
  C: { label: 'Complete', cls: 'bg-emerald-50 text-emerald-700 border-emerald-300', weight: 1 },
};

// ============================================================================
// MATERIAL HELPERS (SMART DEDUPLICATION & QUANTITY MATH)
// ============================================================================
const normalizeKey = (str) =>
  String(str || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

const parseQtyParts = (raw) => {
  const str = String(raw || '').trim();
  const match = str.match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/);
  if (!match) return { num: 1, unit: str };
  const num = parseFloat(match[1].replace(',', '.'));
  return { num: Number.isNaN(num) ? 1 : num, unit: match[2].trim() };
};

const formatQty = (num, unit) => {
  const rounded = Math.max(0, Math.round(num * 100) / 100);
  return unit ? `${rounded} ${unit}` : String(rounded);
};

const adjustQtyString = (raw, delta) => {
  const { num, unit } = parseQtyParts(raw);
  return formatQty(Math.max(0, num + delta), unit);
};

const exportCSV = (filename, headers, rows) => {
  const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const csv = '\uFEFF' + [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

const createSampleBlueprint = () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600" width="1000" height="600">
    <rect width="1000" height="600" fill="#0F172A"/>
    <rect x="40" y="40" width="920" height="520" fill="none" stroke="#CBD5E1" stroke-width="5"/>
    <rect x="40" y="40" width="300" height="220" fill="#1E293B" stroke="#94A3B8" stroke-width="3"/>
    <text x="190" y="155" fill="#F8FAFC" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle">ROOM 301</text>
    <rect x="340" y="40" width="320" height="220" fill="#1E293B" stroke="#94A3B8" stroke-width="3"/>
    <text x="500" y="155" fill="#F8FAFC" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle">ROOM 302</text>
    <rect x="660" y="40" width="300" height="220" fill="#1E293B" stroke="#94A3B8" stroke-width="3"/>
    <text x="810" y="155" fill="#F8FAFC" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle">ROOM 303</text>
    <rect x="40" y="260" width="920" height="100" fill="#0F172A" stroke="#94A3B8" stroke-width="2" stroke-dasharray="8,6"/>
    <text x="500" y="318" fill="#FBBF24" font-family="sans-serif" font-size="18" font-weight="bold" letter-spacing="4" text-anchor="middle">MAIN CORRIDOR</text>
    <rect x="40" y="360" width="460" height="200" fill="#1E293B" stroke="#94A3B8" stroke-width="3"/>
    <text x="270" y="465" fill="#F8FAFC" font-family="sans-serif" font-size="22" font-weight="bold" text-anchor="middle">OPEN OFFICE</text>
    <rect x="500" y="360" width="460" height="200" fill="#1E293B" stroke="#94A3B8" stroke-width="3"/>
    <text x="730" y="465" fill="#F8FAFC" font-family="sans-serif" font-size="22" font-weight="bold" text-anchor="middle">SHAFT &amp; STAIRWELL</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
};

const createEmptyJobProgress = (projectName = 'New Job Site', address = '') => ({
  meta: {
    reportTitle: 'Progress Report',
    reportSubtitle: 'Interior Partition, Boarding, Finishing & Inspection Tracker',
    drywallCompany: 'Vision Drywall',
    contractor: '',
    project: projectName,
    address,
    reportNo: 'Report #1',
    reportDate: new Date().toISOString().slice(0, 10),
    expectedDate: '',
    preparedBy: 'Site Superintendent',
    activeFloors: '',
    tempRh: '',
    subcontractor: 'Vision Drywall',
    hoist: '',
  },
  summary: { overall: '', milestone: '', risk: '' },
  production: {
    sheetsHung: '',
    finishingNotes: '',
    concealedCheck: 'Confirm room/wall photo naming and floor-plan pins before closing cavities.',
  },
  lookahead: { priority1: '', priority2: '', punchNotes: '' },
  signOff: {
    preparedBy: '',
    gcSuper: '',
    date: new Date().toISOString().slice(0, 10),
  },
  floors: [],
  blockers: [],
});

const DEFAULT_JOB_PROGRESS = {
  meta: {
    reportTitle: 'Progress Report',
    reportSubtitle: 'Interior Partition, Boarding, Finishing & Inspection Tracker',
    drywallCompany: 'Vision Drywall',
    contractor: '',
    project: 'Vision Drywall — Tower A',
    address: '',
    reportNo: 'Report #14 — Dec 17–23, 2026',
    reportDate: new Date().toISOString().slice(0, 10),
    expectedDate: '',
    preparedBy: 'Site Superintendent',
    activeFloors: 'Levels 14–18',
    tempRh: '19°C / 42% RH',
    subcontractor: 'Vision Drywall',
    hoist: '',
  },
  summary: { overall: '', milestone: '', risk: '' },
  production: {
    sheetsHung: '',
    finishingNotes: '',
    concealedCheck: 'Confirm room/wall photo naming and floor-plan pins before closing cavities.',
  },
  lookahead: { priority1: '', priority2: '', punchNotes: '' },
  signOff: {
    preparedBy: '',
    gcSuper: '',
    date: new Date().toISOString().slice(0, 10),
  },
  floors: [
    {
      id: 'fl-18',
      name: 'Level 18',
      photoRef: 'P-18a',
      cells: {
        studs: { status: 'IP', note: 'Framing' },
        mep: { status: 'NS', note: '' },
        insulation: { status: 'NS', note: '' },
        boarding: { status: 'NS', note: '' },
        taping: { status: 'NS', note: '' },
        sanding: { status: 'NS', note: '' },
      },
    },
    {
      id: 'fl-17',
      name: 'Level 17',
      photoRef: 'P-17a',
      cells: {
        studs: { status: 'C', note: '' },
        mep: { status: 'IP', note: 'Rough-in' },
        insulation: { status: 'NS', note: '' },
        boarding: { status: 'NS', note: '' },
        taping: { status: 'NS', note: '' },
        sanding: { status: 'NS', note: '' },
      },
    },
    {
      id: 'fl-16',
      name: 'Level 16',
      photoRef: 'P-16b',
      cells: {
        studs: { status: 'C', note: '' },
        mep: { status: 'QC', note: 'Firestop' },
        insulation: { status: 'IP', note: '' },
        boarding: { status: 'IP', note: 'Type X' },
        taping: { status: 'NS', note: '' },
        sanding: { status: 'NS', note: '' },
      },
    },
    {
      id: 'fl-15',
      name: 'Level 15',
      photoRef: 'P-15c',
      cells: {
        studs: { status: 'C', note: '' },
        mep: { status: 'C', note: '' },
        insulation: { status: 'C', note: '' },
        boarding: { status: 'C', note: 'Shaft/MR' },
        taping: { status: 'IP', note: 'Level 3' },
        sanding: { status: 'NS', note: '' },
      },
    },
    {
      id: 'fl-14',
      name: 'Level 14',
      photoRef: 'P-14a',
      cells: {
        studs: { status: 'C', note: '' },
        mep: { status: 'C', note: '' },
        insulation: { status: 'C', note: '' },
        boarding: { status: 'C', note: 'Std/Type X' },
        taping: { status: 'C', note: 'Level 4' },
        sanding: { status: 'IP', note: '' },
      },
    },
  ],
  blockers: [
    {
      id: 'BLK-01',
      floor: 'L16 Corridor',
      issue: 'Missing smoke damper & perimeter firestop sign-off',
      owner: 'Mechanical / GC',
      targetDate: '',
      status: 'Open',
    },
    {
      id: 'BLK-02',
      floor: 'L15 East',
      issue: 'Waiting on updated backing details at shaft wall',
      owner: 'GC / Architect',
      targetDate: '',
      status: 'Open',
    },
  ],
};

const BILLING_MODES = [
  { id: 'sqft', label: 'Sq Ft (s/f)', unit: 's/f', rateLabel: 'Rate per s/f ($)' },
  { id: 'lf', label: 'Lin Ft (l/f)', unit: 'l/f', rateLabel: 'Rate per l/f ($)' },
  { id: 'hourly', label: 'Hourly (hrs)', unit: 'hrs', rateLabel: 'Rate per hour ($)' },
];

const getBillingMeta = (mode) =>
  BILLING_MODES.find((m) => m.id === mode) || BILLING_MODES[0];

// ============================================================================
// MAIN APP COMPONENT
// ============================================================================
export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [toast, setToast] = useState(null);

  // Job Sites (Projects)
  const [projects, setProjects] = useState(() =>
    readLocal(STORAGE_KEYS.projects, [
      {
        id: DEFAULT_PROJECT_ID,
        name: 'Tower A — Main Job Site',
        address: '',
        createdAt: new Date().toISOString(),
      },
    ])
  );
  const [selectedProjectId, setSelectedProjectId] = useState(() => {
    const saved = readLocal(STORAGE_KEYS.selectedProject, DEFAULT_PROJECT_ID);
    return saved || DEFAULT_PROJECT_ID;
  });

  // Ensure selectedProjectId always points to an existing project
  useEffect(() => {
    if (projects.length > 0 && !projects.some((p) => p.id === selectedProjectId)) {
      setSelectedProjectId(projects[0].id);
    }
  }, [projects, selectedProjectId]);

  const currentProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) || projects[0] || null,
    [projects, selectedProjectId]
  );

  // Persisted Data (with automatic migration of legacy items to DEFAULT_PROJECT_ID)
  const [categories, setCategories] = useState(() => readLocal(STORAGE_KEYS.categories, DEFAULT_CATEGORIES));

  const [allTasks, setAllTasks] = useState(() => {
    const saved = readLocal(STORAGE_KEYS.tasks, [
      {
        id: 't-1',
        projectId: DEFAULT_PROJECT_ID,
        title: 'Hang 5/8" Type X drywall boards',
        stage: 'Drywall',
        area: '2nd Floor - Main Corridor',
        status: 'In Progress',
        priority: 'High',
        assignee: 'John Peter',
        dueDate: '',
        notes: 'Side A closed, starting side B after in-wall inspection.',
        materials: [{ id: 'm-1', type: 'Drywall - 5/8 type X', size: "10'", quantity: '10 sheets' }],
        leftoverMaterials: [],
        photos: [],
        createdAt: new Date().toISOString(),
      },
      {
        id: 't-2',
        projectId: DEFAULT_PROJECT_ID,
        title: 'Install tracks and studs 3 5/8"',
        stage: 'Metal Frame',
        area: '1st Floor - Wing A',
        status: 'Completed',
        priority: 'High',
        assignee: 'Marcos Silva',
        dueDate: '',
        notes: '16" O.C. spacing completed.',
        materials: [],
        leftoverMaterials: [{ id: 'lm-1', type: 'Metal Frame - Stud 3 5/8', size: "8'", quantity: '4 pcs' }],
        photos: [],
        createdAt: new Date().toISOString(),
      },
    ]);
    return saved.map((t) => (t.projectId ? t : { ...t, projectId: DEFAULT_PROJECT_ID }));
  });

  // Employees are SHARED across all job sites
  const [employees, setEmployees] = useState(() =>
    readLocal(STORAGE_KEYS.employees, [
      {
        id: 'emp-1',
        name: 'Carlos Mendes',
        role: 'Foreman',
        phone: '',
        company: 'Vision Drywall',
        address: '',
        payRate: '$45/hr',
        paySchedule: 'Bi-weekly (Friday)',
        experience: '10+ years commercial & high-rise',
      },
      {
        id: 'emp-2',
        name: 'Marcos Silva',
        role: 'Framer',
        phone: '',
        company: 'Vision Drywall',
        address: '',
        payRate: '$36/hr',
        paySchedule: 'Bi-weekly (Friday)',
        experience: '6 years metal framing',
      },
      {
        id: 'emp-3',
        name: 'John Peter',
        role: 'Boardman',
        phone: '',
        company: 'Vision Drywall',
        address: '',
        payRate: '$34/hr',
        paySchedule: 'Weekly (Friday)',
        experience: '5 years drywall boarding',
      },
    ])
  );

  const [allInventory, setAllInventory] = useState(() => {
    const saved = readLocal(STORAGE_KEYS.inventory, [
      {
        id: 'inv-1',
        projectId: DEFAULT_PROJECT_ID,
        type: 'Drywall - 5/8 type X',
        size: "10'",
        quantity: '10 sheets',
        location: '2nd Floor - Main Corridor',
        status: 'to_order',
        taskId: 't-1',
        taskTitle: 'Hang 5/8" Type X drywall boards',
        createdAt: new Date().toISOString(),
      },
    ]);
    return saved.map((m) => (m.projectId ? m : { ...m, projectId: DEFAULT_PROJECT_ID }));
  });

  const [allMaterialLogs, setAllMaterialLogs] = useState(() => {
    const saved = readLocal(STORAGE_KEYS.materialLogs, []);
    return saved.map((l) => (l.projectId ? l : { ...l, projectId: DEFAULT_PROJECT_ID }));
  });

  const [allTools, setAllTools] = useState(() => {
    const saved = readLocal(STORAGE_KEYS.tools, [
      {
        id: 'tool-1',
        projectId: DEFAULT_PROJECT_ID,
        name: 'Drywall Screwgun',
        brand: 'DeWalt',
        serial: 'DW-994821',
        hasBattery: true,
        batteryCount: 2,
        locationType: 'shack',
        assignee: '',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'tool-2',
        projectId: DEFAULT_PROJECT_ID,
        name: 'Laser Level',
        brand: 'Hilti',
        serial: 'HL-302918',
        hasBattery: true,
        batteryCount: 1,
        locationType: 'employee',
        assignee: 'Marcos Silva',
        createdAt: new Date().toISOString(),
      },
    ]);
    return saved.map((t) => (t.projectId ? t : { ...t, projectId: DEFAULT_PROJECT_ID }));
  });

  const [allTimesheets, setAllTimesheets] = useState(() => {
    const saved = readLocal(STORAGE_KEYS.timesheets, []);
    return saved.map((ts) => (ts.projectId ? ts : { ...ts, projectId: DEFAULT_PROJECT_ID }));
  });

  const [allDamages, setAllDamages] = useState(() => {
    const saved = readLocal(STORAGE_KEYS.damages, []);
    return saved.map((d) => (d.projectId ? d : { ...d, projectId: DEFAULT_PROJECT_ID }));
  });

  const [allTodos, setAllTodos] = useState(() => {
    const saved = readLocal(STORAGE_KEYS.todos, [
      {
        id: 'td-1',
        projectId: DEFAULT_PROJECT_ID,
        title: 'Release Checklist - 2nd Floor',
        stage: 'Drywall',
        items: [
          { id: 'ti-1', text: 'Check metal backing for TV mounts', done: true },
          { id: 'ti-2', text: 'In-wall photo inspection before closing wall', done: false },
        ],
      },
    ]);
    return saved.map((td) => (td.projectId ? td : { ...td, projectId: DEFAULT_PROJECT_ID }));
  });

  const [allBlueprints, setAllBlueprints] = useState(() => {
    const saved = readLocal(STORAGE_KEYS.blueprints, [
      { id: 'bp-sample', projectId: DEFAULT_PROJECT_ID, name: '3rd Floor Plan (Sample)', url: createSampleBlueprint() },
    ]);
    return saved.map((b) => (b.projectId ? b : { ...b, projectId: DEFAULT_PROJECT_ID }));
  });
  const [bpLoadedFromIdb, setBpLoadedFromIdb] = useState(false);

  const [allPins, setAllPins] = useState(() => {
    const saved = readLocal(STORAGE_KEYS.pins, [
      {
        id: 'pin-1',
        projectId: DEFAULT_PROJECT_ID,
        bpId: 'bp-sample',
        page: 1,
        x: 50,
        y: 52,
        color: '#FBBF24',
        label: 'Main Corridor',
        note: '',
        photos: [],
        files: [],
        linkedTaskIds: [],
        linkedMaterialIds: [],
        linkedToolIds: [],
      },
    ]);
    return saved.map((p) => (p.projectId ? p : { ...p, projectId: DEFAULT_PROJECT_ID }));
  });

  const [jobProgressMap, setJobProgressMap] = useState(() => {
    const savedMap = readLocal(STORAGE_KEYS.jobProgressMap, null);
    if (savedMap && typeof savedMap === 'object') return savedMap;
    const legacy = readLocal(STORAGE_KEYS.jobProgressLegacy, null);
    return { [DEFAULT_PROJECT_ID]: legacy || DEFAULT_JOB_PROGRESS };
  });

  // Load large Blueprints (PDFs / images / CAD) from IndexedDB on startup
  useEffect(() => {
    let active = true;
    idbGet(STORAGE_KEYS.blueprints).then((stored) => {
      if (!active) return;
      if (Array.isArray(stored) && stored.length > 0) {
        setAllBlueprints(stored.map((b) => (b.projectId ? b : { ...b, projectId: DEFAULT_PROJECT_ID })));
      }
      setBpLoadedFromIdb(true);
    });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => writeLocal(STORAGE_KEYS.categories, categories), [categories]);
  useEffect(() => writeLocal(STORAGE_KEYS.tasks, allTasks), [allTasks]);
  useEffect(() => writeLocal(STORAGE_KEYS.employees, employees), [employees]);
  useEffect(() => writeLocal(STORAGE_KEYS.inventory, allInventory), [allInventory]);
  useEffect(() => writeLocal(STORAGE_KEYS.materialLogs, allMaterialLogs), [allMaterialLogs]);
  useEffect(() => writeLocal(STORAGE_KEYS.tools, allTools), [allTools]);
  useEffect(() => writeLocal(STORAGE_KEYS.timesheets, allTimesheets), [allTimesheets]);
  useEffect(() => writeLocal(STORAGE_KEYS.damages, allDamages), [allDamages]);
  useEffect(() => writeLocal(STORAGE_KEYS.todos, allTodos), [allTodos]);
  useEffect(() => {
    if (!bpLoadedFromIdb) return;
    idbSet(STORAGE_KEYS.blueprints, allBlueprints);
  }, [allBlueprints, bpLoadedFromIdb]);
  useEffect(() => writeLocal(STORAGE_KEYS.pins, allPins), [allPins]);
  useEffect(() => writeLocal(STORAGE_KEYS.jobProgressMap, jobProgressMap), [jobProgressMap]);

  // Scoped Data for Current Job Site
  const tasks = useMemo(
    () => allTasks.filter((t) => (t.projectId || DEFAULT_PROJECT_ID) === selectedProjectId),
    [allTasks, selectedProjectId]
  );
  const inventory = useMemo(
    () => allInventory.filter((m) => (m.projectId || DEFAULT_PROJECT_ID) === selectedProjectId),
    [allInventory, selectedProjectId]
  );
  const materialLogs = useMemo(
    () => allMaterialLogs.filter((l) => (l.projectId || DEFAULT_PROJECT_ID) === selectedProjectId),
    [allMaterialLogs, selectedProjectId]
  );
  const tools = useMemo(
    () => allTools.filter((t) => (t.projectId || DEFAULT_PROJECT_ID) === selectedProjectId),
    [allTools, selectedProjectId]
  );
  const timesheets = useMemo(
    () => allTimesheets.filter((ts) => (ts.projectId || DEFAULT_PROJECT_ID) === selectedProjectId),
    [allTimesheets, selectedProjectId]
  );
  const damages = useMemo(
    () => allDamages.filter((d) => (d.projectId || DEFAULT_PROJECT_ID) === selectedProjectId),
    [allDamages, selectedProjectId]
  );
  const todos = useMemo(
    () => allTodos.filter((td) => (td.projectId || DEFAULT_PROJECT_ID) === selectedProjectId),
    [allTodos, selectedProjectId]
  );
  const blueprints = useMemo(
    () => allBlueprints.filter((b) => (b.projectId || DEFAULT_PROJECT_ID) === selectedProjectId),
    [allBlueprints, selectedProjectId]
  );
  const pins = useMemo(
    () => allPins.filter((p) => (p.projectId || DEFAULT_PROJECT_ID) === selectedProjectId),
    [allPins, selectedProjectId]
  );
  const jobProgress = useMemo(
    () =>
      jobProgressMap[selectedProjectId] ||
      createEmptyJobProgress(currentProject?.name || 'Job Site', currentProject?.address || ''),
    [jobProgressMap, selectedProjectId, currentProject]
  );

  // Scoped Setters
  const setTasks = (updater) => {
    setAllTasks((prev) => {
      const current = prev.filter((t) => (t.projectId || DEFAULT_PROJECT_ID) === selectedProjectId);
      const others = prev.filter((t) => (t.projectId || DEFAULT_PROJECT_ID) !== selectedProjectId);
      const next = typeof updater === 'function' ? updater(current) : updater;
      return [...next.map((t) => (t.projectId ? t : { ...t, projectId: selectedProjectId })), ...others];
    });
  };
  const setInventory = (updater) => {
    setAllInventory((prev) => {
      const current = prev.filter((m) => (m.projectId || DEFAULT_PROJECT_ID) === selectedProjectId);
      const others = prev.filter((m) => (m.projectId || DEFAULT_PROJECT_ID) !== selectedProjectId);
      const next = typeof updater === 'function' ? updater(current) : updater;
      return [...next.map((m) => (m.projectId ? m : { ...m, projectId: selectedProjectId })), ...others];
    });
  };
  const setMaterialLogs = (updater) => {
    setAllMaterialLogs((prev) => {
      const current = prev.filter((l) => (l.projectId || DEFAULT_PROJECT_ID) === selectedProjectId);
      const others = prev.filter((l) => (l.projectId || DEFAULT_PROJECT_ID) !== selectedProjectId);
      const next = typeof updater === 'function' ? updater(current) : updater;
      return [...next.map((l) => (l.projectId ? l : { ...l, projectId: selectedProjectId })), ...others];
    });
  };
  const setTools = (updater) => {
    setAllTools((prev) => {
      const current = prev.filter((t) => (t.projectId || DEFAULT_PROJECT_ID) === selectedProjectId);
      const others = prev.filter((t) => (t.projectId || DEFAULT_PROJECT_ID) !== selectedProjectId);
      const next = typeof updater === 'function' ? updater(current) : updater;
      return [...next.map((t) => (t.projectId ? t : { ...t, projectId: selectedProjectId })), ...others];
    });
  };
  const setTimesheets = (updater) => {
    setAllTimesheets((prev) => {
      const current = prev.filter((ts) => (ts.projectId || DEFAULT_PROJECT_ID) === selectedProjectId);
      const others = prev.filter((ts) => (ts.projectId || DEFAULT_PROJECT_ID) !== selectedProjectId);
      const next = typeof updater === 'function' ? updater(current) : updater;
      return [...next.map((ts) => (ts.projectId ? ts : { ...ts, projectId: selectedProjectId })), ...others];
    });
  };
  const setDamages = (updater) => {
    setAllDamages((prev) => {
      const current = prev.filter((d) => (d.projectId || DEFAULT_PROJECT_ID) === selectedProjectId);
      const others = prev.filter((d) => (d.projectId || DEFAULT_PROJECT_ID) !== selectedProjectId);
      const next = typeof updater === 'function' ? updater(current) : updater;
      return [...next.map((d) => (d.projectId ? d : { ...d, projectId: selectedProjectId })), ...others];
    });
  };
  const setTodos = (updater) => {
    setAllTodos((prev) => {
      const current = prev.filter((td) => (td.projectId || DEFAULT_PROJECT_ID) === selectedProjectId);
      const others = prev.filter((td) => (td.projectId || DEFAULT_PROJECT_ID) !== selectedProjectId);
      const next = typeof updater === 'function' ? updater(current) : updater;
      return [...next.map((td) => (td.projectId ? td : { ...td, projectId: selectedProjectId })), ...others];
    });
  };
  const setBlueprints = (updater) => {
    setAllBlueprints((prev) => {
      const current = prev.filter((b) => (b.projectId || DEFAULT_PROJECT_ID) === selectedProjectId);
      const others = prev.filter((b) => (b.projectId || DEFAULT_PROJECT_ID) !== selectedProjectId);
      const next = typeof updater === 'function' ? updater(current) : updater;
      return [...next.map((b) => (b.projectId ? b : { ...b, projectId: selectedProjectId })), ...others];
    });
  };
  const setPins = (updater) => {
    setAllPins((prev) => {
      const current = prev.filter((p) => (p.projectId || DEFAULT_PROJECT_ID) === selectedProjectId);
      const others = prev.filter((p) => (p.projectId || DEFAULT_PROJECT_ID) !== selectedProjectId);
      const next = typeof updater === 'function' ? updater(current) : updater;
      return [...next.map((p) => (p.projectId ? p : { ...p, projectId: selectedProjectId })), ...others];
    });
  };
  const setJobProgress = (updater) => {
    setJobProgressMap((prev) => {
      const current =
        prev[selectedProjectId] ||
        createEmptyJobProgress(currentProject?.name || 'Job Site', currentProject?.address || '');
      const next = typeof updater === 'function' ? updater(current) : updater;
      return { ...prev, [selectedProjectId]: next };
    });
  };

  // UI View States (Cards / List for all tabs)
  const [taskViewMode, setTaskViewMode] = useState('kanban');
  const [matTab, setMatTab] = useState('to_order');
  const [matViewMode, setMatViewMode] = useState('cards');
  const [empViewMode, setEmpViewMode] = useState('cards');
  const [todoViewMode, setTodoViewMode] = useState('cards');

  // Search & Filter States
  const [taskSearch, setTaskSearch] = useState('');
  const [filterStage, setFilterStage] = useState('All');
  const [matSearch, setMatSearch] = useState('');
  const [toolSearch, setToolSearch] = useState('');
  const [empSearch, setEmpSearch] = useState('');
  const [empRoleFilter, setEmpRoleFilter] = useState('All');
  const [tsSearch, setTsSearch] = useState('');
  const [tsStatusFilter, setTsStatusFilter] = useState('All');

  // Damages Search & Filter States
  const [damageSearch, setDamageSearch] = useState('');
  const [damageRespFilter, setDamageRespFilter] = useState('All');
  const [damageStatusFilter, setDamageStatusFilter] = useState('All');

  // Modals & Forms
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [newProjectForm, setNewProjectForm] = useState({ name: '', address: '' });

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [detailTaskId, setDetailTaskId] = useState(null);
  const [pendingPinLinkId, setPendingPinLinkId] = useState(null);
  const [taskForm, setTaskForm] = useState({
    title: '',
    stage: DEFAULT_CATEGORIES[0],
    area: '',
    status: 'Ready to Start',
    priority: 'Medium',
    assignee: '',
    dueDate: '',
    notes: '',
    materials: [],
    leftoverMaterials: [],
  });

  const [showAddMatModal, setShowAddMatModal] = useState(false);
  const [taskMatInput, setTaskMatInput] = useState({ type: '', size: '', quantity: '1 pcs' });
  const [addMatForm, setAddMatForm] = useState({
    type: '',
    size: '',
    quantity: '1 pcs',
    location: '',
    status: 'to_order',
  });

  const [showEmpModal, setShowEmpModal] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [empForm, setEmpForm] = useState({
    name: '',
    role: 'Boardman',
    phone: '',
    company: '',
    address: '',
    payRate: '',
    paySchedule: 'Bi-weekly (Friday)',
    experience: '',
  });

  // Tool Control Modal State
  const [showToolModal, setShowToolModal] = useState(false);
  const [editingTool, setEditingTool] = useState(null);
  const [toolForm, setToolForm] = useState({
    name: '',
    brand: '',
    serial: '',
    hasBattery: false,
    batteryCount: 1,
    locationType: 'shack',
    assignee: '',
  });

  // Timesheet Modal State
  const [showTsModal, setShowTsModal] = useState(false);
  const [editingTs, setEditingTs] = useState(null);
  const [receiptTs, setReceiptTs] = useState(null);
  const [tsForm, setTsForm] = useState({
    employeeName: '',
    date: new Date().toISOString().slice(0, 10),
    period: '',
    workDescription: '',
    billingMode: 'sqft', // 'sqft' | 'hourly'
    quantity: '',
    rate: '',
    status: 'Pending',
    notes: '',
  });

  // Damage Modal State
  const [showDamageModal, setShowDamageModal] = useState(false);
  const [editingDamage, setEditingDamage] = useState(null);
  const [invoiceDamage, setInvoiceDamage] = useState(null);
  const damagePhotoRef = useRef(null);
  const damageCameraRef = useRef(null);
  const damageFileRef = useRef(null);
  const [damageForm, setDamageForm] = useState({
    referenceNo: '',
    title: '',
    location: '',
    date: new Date().toISOString().slice(0, 10),
    responsibleType: 'Other Trade', // 'Other Trade' | 'Building / GC' | 'Employee' | 'Our Company'
    responsibleName: '',
    description: '',
    billingMode: 'sqft', // 'sqft' | 'lf' | 'hourly'
    quantity: '',
    rate: '',
    estimatedCost: '',
    status: 'Tracked',
    paymentStatus: 'Pending',
    photos: [],
    files: [],
  });

  // Supplier Order (PO) Modal State
  const [showPoModal, setShowPoModal] = useState(false);
  const [poSelectedIds, setPoSelectedIds] = useState([]);
  const [poForm, setPoForm] = useState({
    poNumber: '',
    supplier: '',
    contact: '',
    deliveryAddress: '',
    deliveryDate: new Date().toISOString().slice(0, 10),
    requestedBy: '',
    notes: '',
  });

  // Categories Quick Manager
  const [showCatModal, setShowCatModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');

  // To-Do Forms
  const [newTodoTitle, setNewTodoTitle] = useState('');
  const [newTodoStage, setNewTodoStage] = useState('All');
  const [todoItemDrafts, setTodoItemDrafts] = useState({});

  // Blueprint Viewer
  const [selectedBpId, setSelectedBpId] = useState('bp-sample');
  const [bpZoom, setBpZoom] = useState(1);
  const [addPinMode, setAddPinMode] = useState(false);
  const bpUploadRef = useRef(null);

  // Blueprint Annotation & Multi-page PDF States
  const [bpTool, setBpTool] = useState('select'); // 'select' | 'pin' | 'pen' | 'highlighter' | 'eraser'
  const [bpColor, setBpColor] = useState('#EF4444');
  const [bpHighlightColor, setBpHighlightColor] = useState('#FACC15');
  const [bpStrokeWidth, setBpStrokeWidth] = useState(3);
  const [bpPenOpacity, setBpPenOpacity] = useState(1);
  const [bpHighlightWidth, setBpHighlightWidth] = useState(18);
  const [bpHighlightOpacity, setBpHighlightOpacity] = useState(0.38);
  const [bpEraserSize, setBpEraserSize] = useState(16);
  const [bpPencilOnly, setBpPencilOnly] = useState(false);
  const [bpRedoStack, setBpRedoStack] = useState({});
  const [bpPage, setBpPage] = useState(1);
  const [bpTotalPages, setBpTotalPages] = useState(1);
  const [pdfPageDataUrl, setPdfPageDataUrl] = useState('');
  const [pdfLoading, setPdfLoading] = useState(false);
  const [bpAnnotations, setBpAnnotations] = useState(() => readLocal('vision_drywall_ipad_bp_annotations_v1', {}));
  const [activePinId, setActivePinId] = useState(null);
  const [draggingPinId, setDraggingPinId] = useState(null);
  const bpPinPhotoRef = useRef(null);
  const bpPinCameraRef = useRef(null);
  const bpPinPdfRef = useRef(null);
  const bpStageRef = useRef(null);
  const bpDrawingRef = useRef({ active: false, strokeId: null });
  const bpPinchRef = useRef({ active: false, startDist: 0, startZoom: 1 });

  useEffect(() => {
    writeLocal('vision_drywall_ipad_bp_annotations_v1', bpAnnotations);
  }, [bpAnnotations]);

  // Job Progress Forms
  const [newFloorName, setNewFloorName] = useState('');
  const [newBlocker, setNewBlocker] = useState({ floor: '', issue: '', owner: '', targetDate: '', status: 'Open' });

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast((prev) => (prev && prev.msg === msg ? null : prev)), 3000);
  };

  const getStageColor = (stage) => {
    const idx = categories.indexOf(stage);
    return CATEGORY_COLORS[(idx >= 0 ? idx : 0) % CATEGORY_COLORS.length];
  };

  const logMaterialAction = (action, item, deltaStr = '') => {
    setMaterialLogs((prev) => [
      {
        id: genId('log'),
        projectId: selectedProjectId,
        action,
        type: item.type,
        size: item.size || '',
        location: item.location || '',
        qty: deltaStr || item.quantity,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  // Smart Material Catalog (scoped to current job site + known types across all sites)
  const knownMaterialTypes = useMemo(() => {
    const map = new Map();
    allInventory.forEach((m) => {
      if (m.type) map.set(normalizeKey(m.type), m.type.trim());
    });
    allTasks.forEach((t) => {
      [...(t.materials || []), ...(t.leftoverMaterials || [])].forEach((m) => {
        if (m.type) map.set(normalizeKey(m.type), m.type.trim());
      });
    });
    return Array.from(map.values()).sort();
  }, [allInventory, allTasks]);

  const getKnownSizesFor = (typeStr) => {
    const key = normalizeKey(typeStr);
    const set = new Set();
    const scan = (m) => {
      if (m.size && (!key || normalizeKey(m.type) === key)) set.add(m.size.trim());
    };
    allInventory.forEach(scan);
    allTasks.forEach((t) => [...(t.materials || []), ...(t.leftoverMaterials || [])].forEach(scan));
    return Array.from(set).sort();
  };

  // Stats
  const stats = useMemo(() => {
    const total = tasks.length;
    const done = tasks.filter((t) => t.status === 'Completed').length;
    const inProg = tasks.filter((t) => t.status === 'In Progress').length;
    const ready = tasks.filter((t) => t.status === 'Ready to Start').length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    const byStage = categories.map((stage) => {
      const sTasks = tasks.filter((t) => t.stage === stage);
      const sDone = sTasks.filter((t) => t.status === 'Completed').length;
      return {
        stage,
        total: sTasks.length,
        done: sDone,
        pct: sTasks.length > 0 ? Math.round((sDone / sTasks.length) * 100) : 0,
      };
    });
    return { total, done, inProg, ready, pct, byStage };
  }, [tasks, categories]);

  const filteredTasks = useMemo(() => {
    const q = taskSearch.trim().toLowerCase();
    return tasks.filter((t) => {
      if (filterStage !== 'All' && t.stage !== filterStage) return false;
      if (q && !`${t.title || ''} ${t.area || ''} ${t.assignee || ''} ${t.stage || ''}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [tasks, taskSearch, filterStage]);

  const toOrderItems = useMemo(() => inventory.filter((m) => m.status === 'to_order'), [inventory]);
  const toOrderCount = toOrderItems.length;

  const groupedInventory = useMemo(() => {
    const q = matSearch.trim().toLowerCase();
    const filtered = inventory.filter((m) => {
      if (m.status !== matTab) return false;
      if (q && !`${m.type} ${m.size} ${m.location} ${m.taskTitle || ''} ${m.poNumber || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const groups = new Map();
    filtered.forEach((item) => {
      const key = normalizeKey(item.type);
      if (!groups.has(key)) groups.set(key, { key, type: item.type, items: [] });
      groups.get(key).items.push(item);
    });
    return Array.from(groups.values()).sort((a, b) => a.type.localeCompare(b.type));
  }, [inventory, matTab, matSearch]);

  const detailTask = useMemo(() => tasks.find((t) => t.id === detailTaskId) || null, [tasks, detailTaskId]);

  const selectedPoItems = useMemo(
    () => toOrderItems.filter((m) => poSelectedIds.includes(m.id)),
    [toOrderItems, poSelectedIds]
  );

  // ============================================================================
  // HANDLERS: EMPLOYEES, TIMESHEET & DAMAGES
  // ============================================================================
  const openNewEmployee = () => {
    setEditingEmp(null);
    setEmpForm({
      name: '',
      role: 'Boardman',
      phone: '',
      company: 'Vision Drywall',
      address: '',
      payRate: '',
      paySchedule: 'Bi-weekly (Friday)',
      experience: '',
    });
    setShowEmpModal(true);
  };

  const openEditEmployee = (emp) => {
    setEditingEmp(emp);
    setEmpForm({
      name: emp.name || '',
      role: emp.role || 'Boardman',
      phone: emp.phone || '',
      company: emp.company || '',
      address: emp.address || '',
      payRate: emp.payRate || '',
      paySchedule: emp.paySchedule || 'Bi-weekly (Friday)',
      experience: emp.experience || '',
    });
    setShowEmpModal(true);
  };

  const handleSaveEmployee = (e) => {
    e.preventDefault();
    if (!empForm.name.trim()) return;
    if (editingEmp) {
      setEmployees((prev) =>
        prev.map((x) => (x.id === editingEmp.id ? { ...x, ...empForm, name: empForm.name.trim() } : x))
      );
      showToast('Employee updated!');
    } else {
      setEmployees((prev) => [
        { id: genId('emp'), ...empForm, name: empForm.name.trim() },
        ...prev,
      ]);
      showToast('Employee added!');
    }
    setShowEmpModal(false);
  };

  const handleSaveTimesheet = (e) => {
    e.preventDefault();
    const qty = parseFloat(tsForm.quantity) || 0;
    const rate = parseFloat(tsForm.rate) || 0;
    const total = Math.round(qty * rate * 100) / 100;
    const entry = {
      ...tsForm,
      quantity: qty,
      rate,
      total,
      projectId: selectedProjectId,
    };
    if (editingTs) {
      setTimesheets((prev) => prev.map((x) => (x.id === editingTs.id ? { ...x, ...entry } : x)));
      showToast('Timesheet updated!');
    } else {
      setTimesheets((prev) => [{ id: genId('ts'), ...entry, createdAt: new Date().toISOString() }, ...prev]);
      showToast('Timesheet entry saved!');
    }
    setShowTsModal(false);
  };

  const buildReceiptText = (ts) => {
    const unit = getBillingMeta(ts.billingMode).unit;
    return [
      'VISION DRYWALL — PAYMENT RECEIPT',
      `Project: ${currentProject?.name || 'Job Site'}`,
      `Employee: ${ts.employeeName}`,
      `Date: ${ts.date}${ts.period ? ` (${ts.period})` : ''}`,
      `Work: ${ts.workDescription || '—'}`,
      `Calculation: ${ts.quantity} ${unit} × $${Number(ts.rate).toFixed(2)}`,
      `Total: $${Number(ts.total).toFixed(2)}`,
      `Status: ${ts.status}`,
    ].join('\n');
  };

  const handlePrintReceipt = () => {
    window.print();
  };

  const nextDamageRefNo = () => {
    const year = new Date().getFullYear();
    const num = String(damages.length + 1).padStart(3, '0');
    return `REF-${year}-${num}`;
  };

  const openNewDamage = () => {
    setEditingDamage(null);
    setDamageForm({
      referenceNo: nextDamageRefNo(),
      title: '',
      location: '',
      date: new Date().toISOString().slice(0, 10),
      responsibleType: 'Other Trade',
      responsibleName: '',
      description: '',
      billingMode: 'sqft',
      quantity: '',
      rate: '',
      estimatedCost: '',
      status: 'Tracked',
      paymentStatus: 'Pending',
      photos: [],
      files: [],
    });
    setShowDamageModal(true);
  };

  const openEditDamage = (d) => {
    setEditingDamage(d);
    setDamageForm({
      referenceNo: d.referenceNo || d.id,
      title: d.title || '',
      location: d.location || '',
      date: d.date || new Date().toISOString().slice(0, 10),
      responsibleType: d.responsibleType || 'Other Trade',
      responsibleName: d.responsibleName || '',
      description: d.description || '',
      billingMode: d.billingMode || 'sqft',
      quantity: d.quantity || '',
      rate: d.rate || '',
      estimatedCost: d.estimatedCost || '',
      status: d.status || 'Tracked',
      paymentStatus: d.paymentStatus || 'Pending',
      photos: d.photos || [],
      files: d.files || [],
    });
    setShowDamageModal(true);
  };

  const handleDamageFileUpload = (file, field) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const item = { id: genId('att'), name: file.name, url: String(reader.result || '') };
      setDamageForm((prev) => ({
        ...prev,
        [field]: [...(prev[field] || []), item],
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveDamage = (e) => {
    e.preventDefault();
    if (!damageForm.title.trim()) return;
    const qty = parseFloat(damageForm.quantity) || 0;
    const rate = parseFloat(damageForm.rate) || 0;
    const computedCost = qty > 0 && rate > 0 ? (qty * rate).toFixed(2) : damageForm.estimatedCost;
    const payload = {
      ...damageForm,
      title: damageForm.title.trim(),
      referenceNo: damageForm.referenceNo || nextDamageRefNo(),
      estimatedCost: computedCost,
      projectId: selectedProjectId,
    };
    if (editingDamage) {
      setDamages((prev) => prev.map((x) => (x.id === editingDamage.id ? { ...x, ...payload } : x)));
      showToast('Damage report updated!');
    } else {
      setDamages((prev) => [{ id: genId('dmg'), ...payload, createdAt: new Date().toISOString() }, ...prev]);
      showToast(`Damage logged (${payload.referenceNo})!`);
    }
    setShowDamageModal(false);
  };

  // ============================================================================
  // RENDER: OVERVIEW (DASHBOARD)
  // ============================================================================
  const renderDashboard = () => (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Overview</h1>
          <p className="text-xs text-slate-500">
            {currentProject?.name} • Live field summary
          </p>
        </div>
        <button
          onClick={() => setActiveTab('tasks')}
          className="inline-flex items-center gap-1.5 bg-[#335DFF] text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer"
        >
          <Plus size={15} /> Go to Task Board
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <p className="text-[11px] font-bold text-slate-500 uppercase">Total Tasks</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.total}</p>
          <p className="text-[11px] text-emerald-600 font-bold mt-1">{stats.pct}% complete</p>
        </div>
        <div className="bg-white border border-amber-200 rounded-2xl p-4 shadow-sm">
          <p className="text-[11px] font-bold text-amber-600 uppercase">Ready / In Prog</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.ready + stats.inProg}</p>
          <p className="text-[11px] text-slate-500 font-bold mt-1">{stats.inProg} active now</p>
        </div>
        <div className="bg-white border border-blue-200 rounded-2xl p-4 shadow-sm">
          <p className="text-[11px] font-bold text-[#335DFF] uppercase">Materials To Order</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{toOrderCount}</p>
          <p className="text-[11px] text-slate-500 font-bold mt-1">{inventory.length} total items</p>
        </div>
        <div className="bg-white border border-red-200 rounded-2xl p-4 shadow-sm">
          <p className="text-[11px] font-bold text-red-600 uppercase">Damages Logged</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{damages.length}</p>
          <p className="text-[11px] text-slate-500 font-bold mt-1">{employees.length} crew members</p>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-sm">
        <h2 className="text-sm font-extrabold text-slate-900">Progress by Trade Category</h2>
        <div className="space-y-2.5">
          {stats.byStage.map((s) => (
            <div key={s.stage} className="space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-slate-700">{s.stage}</span>
                <span className="text-slate-500">{s.done}/{s.total} ({s.pct}%)</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${s.pct}%`, backgroundColor: getStageColor(s.stage) }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // ============================================================================
  // RENDER: TASK BOARD
  // ============================================================================
  const renderTasks = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Task Board</h1>
          <p className="text-xs text-slate-500">
            {currentProject?.name} • Manage tasks, crews &amp; material orders
          </p>
        </div>
        <button
          onClick={() => {
            setEditingTask(null);
            setTaskForm({
              title: '',
              stage: categories[0] || DEFAULT_CATEGORIES[0],
              area: '',
              status: 'Ready to Start',
              priority: 'Medium',
              assignee: '',
              dueDate: '',
              notes: '',
              materials: [],
              leftoverMaterials: [],
            });
            setShowTaskModal(true);
          }}
          className="inline-flex items-center gap-1.5 bg-[#335DFF] text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer"
        >
          <Plus size={15} /> New Task
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[180px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={taskSearch}
              onChange={(e) => setTaskSearch(e.target.value)}
              placeholder="Search task, location or employee..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
            />
          </div>
          <select
            value={filterStage}
            onChange={(e) => setFilterStage(e.target.value)}
            className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="inline-flex bg-slate-100 p-1 rounded-lg">
          <button
            onClick={() => setTaskViewMode('kanban')}
            className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer ${
              taskViewMode === 'kanban' ? 'bg-white shadow-sm' : 'text-slate-500'
            }`}
          >
            <LayoutGrid size={13} /> Board
          </button>
          <button
            onClick={() => setTaskViewMode('list')}
            className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer ${
              taskViewMode === 'list' ? 'bg-white shadow-sm' : 'text-slate-500'
            }`}
          >
            <List size={13} /> List
          </button>
        </div>
      </div>

      {taskViewMode === 'kanban' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {STATUSES.map((status) => {
            const colTasks = filteredTasks.filter((t) => t.status === status);
            const meta = STATUS_META[status];
            return (
              <div key={status} className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-3 min-h-[260px]">
                <div className="flex items-center justify-between px-1">
                  <span className="flex items-center gap-2 text-xs font-extrabold text-slate-700 uppercase">
                    <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
                    {status}
                  </span>
                  <span className="bg-white border border-slate-200 text-slate-600 text-[11px] font-bold px-2 py-0.5 rounded-full">
                    {colTasks.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {colTasks.map((t) => (
                    <div key={t.id} className="bg-white border border-slate-200 rounded-xl p-3 space-y-2 shadow-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="text-[10px] font-bold text-white px-2 py-0.5 rounded-full"
                          style={{ backgroundColor: getStageColor(t.stage) }}
                        >
                          {t.stage}
                        </span>
                        <button
                          onClick={() => setTasks((prev) => prev.filter((x) => x.id !== t.id))}
                          className="text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                      <h4 className="text-xs font-extrabold text-slate-900">{t.title}</h4>
                      {t.area && (
                        <p className="text-[11px] text-slate-500 flex items-center gap-1">
                          <MapPin size={11} /> {t.area}
                        </p>
                      )}
                      {t.assignee && (
                        <p className="text-[11px] font-bold text-slate-700">Assigned: {t.assignee}</p>
                      )}
                    </div>
                  ))}
                  {colTasks.length === 0 && (
                    <p className="text-center text-xs text-slate-400 py-8">No tasks</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
          {filteredTasks.map((t) => (
            <div key={t.id} className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-extrabold text-slate-900">{t.title}</p>
                <p className="text-slate-500">{t.stage} • {t.area || 'No location'}</p>
              </div>
              <span className="font-bold text-slate-700">{t.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // ============================================================================
  // RENDER: JOB PROGRESS
  // ============================================================================
  const renderJobProgress = () => {
    const floors = jobProgress.floors || [];
    const blockers = jobProgress.blockers || [];
    const meta = jobProgress.meta || {};
    const summary = jobProgress.summary || {};
    const production = jobProgress.production || {};
    const lookahead = jobProgress.lookahead || {};
    const signOff = jobProgress.signOff || {};

    const updateMeta = (field, value) =>
      setJobProgress((prev) => ({ ...prev, meta: { ...(prev.meta || {}), [field]: value } }));
    const updateSummary = (field, value) =>
      setJobProgress((prev) => ({ ...prev, summary: { ...(prev.summary || {}), [field]: value } }));
    const updateProduction = (field, value) =>
      setJobProgress((prev) => ({ ...prev, production: { ...(prev.production || {}), [field]: value } }));
    const updateLookahead = (field, value) =>
      setJobProgress((prev) => ({ ...prev, lookahead: { ...(prev.lookahead || {}), [field]: value } }));
    const updateSignOff = (field, value) =>
      setJobProgress((prev) => ({ ...prev, signOff: { ...(prev.signOff || {}), [field]: value } }));

    const cycleStatus = (floorId, stageKey) => {
      setJobProgress((prev) => ({
        ...prev,
        floors: (prev.floors || []).map((fl) => {
          if (fl.id !== floorId) return fl;
          const cur = fl.cells?.[stageKey]?.status || 'NS';
          const next = JP_STATUS_ORDER[(JP_STATUS_ORDER.indexOf(cur) + 1) % JP_STATUS_ORDER.length];
          return {
            ...fl,
            cells: {
              ...(fl.cells || {}),
              [stageKey]: { ...(fl.cells?.[stageKey] || {}), status: next },
            },
          };
        }),
      }));
    };

    const updateCellNote = (floorId, stageKey, note) => {
      setJobProgress((prev) => ({
        ...prev,
        floors: (prev.floors || []).map((fl) =>
          fl.id !== floorId
            ? fl
            : {
                ...fl,
                cells: {
                  ...(fl.cells || {}),
                  [stageKey]: { ...(fl.cells?.[stageKey] || {}), note },
                },
              }
        ),
      }));
    };

    const updateFloorPhotoRef = (floorId, photoRef) => {
      setJobProgress((prev) => ({
        ...prev,
        floors: (prev.floors || []).map((fl) => (fl.id === floorId ? { ...fl, photoRef } : fl)),
      }));
    };

    const removeFloor = (floorId) => {
      setJobProgress((prev) => ({
        ...prev,
        floors: (prev.floors || []).filter((fl) => fl.id !== floorId),
      }));
      showToast('Floor removed');
    };

    const addFloor = () => {
      if (!newFloorName.trim()) return;
      const cells = {};
      JOB_PROGRESS_STAGES.forEach((s) => {
        cells[s.key] = { status: 'NS', note: '' };
      });
      setJobProgress((prev) => ({
        ...prev,
        floors: [{ id: genId('fl'), name: newFloorName.trim(), photoRef: '', cells }, ...(prev.floors || [])],
      }));
      setNewFloorName('');
      showToast('Floor added!');
    };

    const addBlocker = () => {
      if (!newBlocker.issue.trim()) return;
      const nextNum = String(blockers.length + 1).padStart(2, '0');
      setJobProgress((prev) => ({
        ...prev,
        blockers: [
          {
            id: `BLK-${nextNum}`,
            floor: newBlocker.floor.trim(),
            issue: newBlocker.issue.trim(),
            owner: newBlocker.owner.trim(),
            targetDate: newBlocker.targetDate,
            status: 'Open',
          },
          ...(prev.blockers || []),
        ],
      }));
      setNewBlocker({ floor: '', issue: '', owner: '', targetDate: '', status: 'Open' });
      showToast('Blocker added!');
    };

    const toggleBlockerStatus = (id) => {
      setJobProgress((prev) => ({
        ...prev,
        blockers: (prev.blockers || []).map((b) =>
          b.id === id ? { ...b, status: b.status === 'Open' ? 'Resolved' : 'Open' } : b
        ),
      }));
    };

    const removeBlocker = (id) => {
      setJobProgress((prev) => ({
        ...prev,
        blockers: (prev.blockers || []).filter((b) => b.id !== id),
      }));
    };

    const totalCells = floors.length * JOB_PROGRESS_STAGES.length;
    const weightedSum = floors.reduce(
      (acc, fl) =>
        acc +
        JOB_PROGRESS_STAGES.reduce((sAcc, st) => {
          const code = fl.cells?.[st.key]?.status || 'NS';
          return sAcc + (JP_STATUS_META[code]?.weight || 0);
        }, 0),
      0
    );
    const overallPct = totalCells > 0 ? Math.round((weightedSum / totalCells) * 100) : 0;
    const openBlockers = blockers.filter((b) => b.status === 'Open').length;

    return (
      <div className="space-y-4">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Job Progress</h1>
            <p className="text-xs text-slate-500">
              {currentProject?.name} • {meta.reportSubtitle || 'Interior Partition, Boarding, Finishing & Inspection Tracker'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 bg-[#0F172A] text-white text-xs font-bold px-3.5 py-2 rounded-xl cursor-pointer"
            >
              <Printer size={14} /> Print / PDF
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-blue-200 rounded-2xl p-4 shadow-sm">
            <p className="text-[11px] font-bold text-[#335DFF] uppercase">Overall Completion</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{overallPct}%</p>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-2">
              <div className="h-full bg-[#335DFF] rounded-full transition-all" style={{ width: `${overallPct}%` }} />
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
            <p className="text-[11px] font-bold text-slate-500 uppercase">Tracked Floors</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{floors.length}</p>
            <p className="text-[11px] text-slate-500 font-bold mt-1">{JOB_PROGRESS_STAGES.length} stages per floor</p>
          </div>
          <div className="bg-white border border-amber-200 rounded-2xl p-4 shadow-sm">
            <p className="text-[11px] font-bold text-amber-600 uppercase">Open Blockers / RFIs</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{openBlockers}</p>
            <p className="text-[11px] text-slate-500 font-bold mt-1">{blockers.length} total logged</p>
          </div>
        </div>

        {/* Report Metadata */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
          <h2 className="text-sm font-extrabold text-slate-900">Report Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs items-end">
            <div className="min-w-0">
              <label className="block font-bold text-slate-500 mb-1 truncate">Report #</label>
              <input
                value={meta.reportNo || ''}
                onChange={(e) => updateMeta('reportNo', e.target.value)}
                className="w-full h-9 box-border px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
              />
            </div>
            <div className="min-w-0">
              <label className="block font-bold text-slate-500 mb-1 truncate">Report Date</label>
              <input
                type="date"
                value={meta.reportDate || ''}
                onChange={(e) => updateMeta('reportDate', e.target.value)}
                className="w-full h-9 box-border px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50 appearance-none"
              />
            </div>
            <div className="min-w-0">
              <label className="block font-bold text-slate-500 mb-1 truncate">Active Floors</label>
              <input
                value={meta.activeFloors || ''}
                onChange={(e) => updateMeta('activeFloors', e.target.value)}
                placeholder="e.g. Levels 14–18"
                className="w-full h-9 box-border px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
              />
            </div>
            <div className="min-w-0">
              <label className="block font-bold text-slate-500 mb-1 truncate">Temp / Humidity</label>
              <input
                value={meta.tempRh || ''}
                onChange={(e) => updateMeta('tempRh', e.target.value)}
                placeholder="e.g. 19°C / 42% RH"
                className="w-full h-9 box-border px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
              />
            </div>
            <div className="min-w-0">
              <label className="block font-bold text-slate-500 mb-1 truncate">General Contractor</label>
              <input
                value={meta.contractor || ''}
                onChange={(e) => updateMeta('contractor', e.target.value)}
                placeholder="GC name"
                className="w-full h-9 box-border px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
              />
            </div>
            <div className="min-w-0">
              <label className="block font-bold text-slate-500 mb-1 truncate">Prepared By</label>
              <input
                value={meta.preparedBy || ''}
                onChange={(e) => updateMeta('preparedBy', e.target.value)}
                className="w-full h-9 box-border px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
              />
            </div>
            <div className="min-w-0">
              <label className="block font-bold text-slate-500 mb-1 truncate">Expected Completion</label>
              <input
                type="date"
                value={meta.expectedDate || ''}
                onChange={(e) => updateMeta('expectedDate', e.target.value)}
                className="w-full h-9 box-border px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50 appearance-none"
              />
            </div>
            <div className="min-w-0">
              <label className="block font-bold text-slate-500 mb-1 truncate">Hoist / Access</label>
              <input
                value={meta.hoist || ''}
                onChange={(e) => updateMeta('hoist', e.target.value)}
                placeholder="e.g. North Hoist"
                className="w-full h-9 box-border px-3 py-1.5 border border-slate-200 rounded-xl bg-slate-50"
              />
            </div>
          </div>
        </div>

        {/* Floor-by-Floor Status Matrix */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-4 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">Floor-by-Floor Matrix</h2>
              <p className="text-[11px] text-slate-500">Tap any status pill to cycle: Not Started → In Progress → Awaiting QC → Complete</p>
            </div>
            <div className="flex items-center gap-2 print:hidden">
              <input
                value={newFloorName}
                onChange={(e) => setNewFloorName(e.target.value)}
                placeholder="New floor (e.g. Level 19)"
                className="text-xs px-3 py-1.5 border border-slate-200 rounded-xl bg-white"
              />
              <button
                onClick={addFloor}
                className="bg-[#335DFF] text-white text-xs font-bold px-3.5 py-1.5 rounded-xl cursor-pointer whitespace-nowrap"
              >
                + Add Floor
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead className="bg-white border-b border-slate-200 text-slate-500 uppercase text-[10px] tracking-wide">
                <tr>
                  <th className="py-3 px-4 sticky left-0 bg-white z-10 min-w-[140px]">Floor / Photo Ref</th>
                  {JOB_PROGRESS_STAGES.map((st) => (
                    <th key={st.key} className="py-3 px-2.5 text-center min-w-[130px]">{st.label}</th>
                  ))}
                  <th className="py-3 px-3 text-center w-12 print:hidden">Del</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {floors.map((fl) => (
                  <tr key={fl.id} className="align-middle hover:bg-slate-50/70">
                    <td className="py-3 px-4 sticky left-0 bg-white z-10 whitespace-nowrap space-y-1 border-r border-slate-100">
                      <p className="font-extrabold text-slate-900">{fl.name}</p>
                      <input
                        value={fl.photoRef || ''}
                        onChange={(e) => updateFloorPhotoRef(fl.id, e.target.value)}
                        placeholder="Photo ref..."
                        className="w-28 text-[10px] px-2 py-1 border border-slate-200 rounded-md bg-slate-50 text-slate-600"
                      />
                    </td>
                    {JOB_PROGRESS_STAGES.map((st) => {
                      const code = fl.cells?.[st.key]?.status || 'NS';
                      const note = fl.cells?.[st.key]?.note || '';
                      const metaStyle = JP_STATUS_META[code] || JP_STATUS_META.NS;
                      return (
                        <td key={st.key} className="py-2.5 px-2 text-center space-y-1.5">
                          <button
                            onClick={() => cycleStatus(fl.id, st.key)}
                            className={`w-full py-1.5 px-2 rounded-lg border font-bold text-[10px] cursor-pointer transition ${metaStyle.cls}`}
                          >
                            {metaStyle.label}
                          </button>
                          <input
                            value={note}
                            onChange={(e) => updateCellNote(fl.id, st.key, e.target.value)}
                            placeholder="Note..."
                            className="w-full text-[10px] px-2 py-1 border border-slate-200 rounded-md bg-slate-50 text-slate-600 text-center"
                          />
                        </td>
                      );
                    })}
                    <td className="py-3 px-3 text-center print:hidden">
                      <button
                        onClick={() => removeFloor(fl.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
                {floors.length === 0 && (
                  <tr>
                    <td colSpan={JOB_PROGRESS_STAGES.length + 2} className="py-8 text-center text-slate-400">
                      No floors tracked yet. Add a floor above to start tracking.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Executive Summary */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
          <h2 className="text-sm font-extrabold text-slate-900">Executive Summary</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block font-bold text-slate-500 mb-1">Overall Status</label>
              <textarea
                rows={2}
                value={summary.overall || ''}
                onChange={(e) => updateSummary('overall', e.target.value)}
                placeholder="Summary of current site progress..."
                className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-500 mb-1">Next Milestone</label>
              <textarea
                rows={2}
                value={summary.milestone || ''}
                onChange={(e) => updateSummary('milestone', e.target.value)}
                placeholder="Upcoming inspection or boarding target..."
                className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-500 mb-1">Key Risk / Delay</label>
              <textarea
                rows={2}
                value={summary.risk || ''}
                onChange={(e) => updateSummary('risk', e.target.value)}
                placeholder="Any schedule or material risks..."
                className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
              />
            </div>
          </div>
        </div>

        {/* Blockers & RFIs */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
          <h2 className="text-sm font-extrabold text-slate-900">Blockers &amp; RFIs ({blockers.length})</h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs print:hidden">
            <input
              value={newBlocker.floor}
              onChange={(e) => setNewBlocker({ ...newBlocker, floor: e.target.value })}
              placeholder="Floor / Area"
              className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
            />
            <input
              value={newBlocker.issue}
              onChange={(e) => setNewBlocker({ ...newBlocker, issue: e.target.value })}
              placeholder="Issue description..."
              className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50 sm:col-span-2"
            />
            <div className="flex gap-2">
              <input
                value={newBlocker.owner}
                onChange={(e) => setNewBlocker({ ...newBlocker, owner: e.target.value })}
                placeholder="Owner / Trade"
                className="flex-1 min-w-0 px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
              />
              <button
                onClick={addBlocker}
                className="bg-[#335DFF] text-white font-bold px-3 py-2 rounded-xl cursor-pointer shrink-0"
              >
                + Add
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {blockers.map((b) => (
              <div key={b.id} className="border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="text-[10px] font-extrabold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full mr-2">
                    {b.id}
                  </span>
                  <span className="font-extrabold text-slate-900">{b.floor || 'General'}</span>
                  <span className="text-slate-600"> — {b.issue}</span>
                  {b.owner && <span className="text-slate-400"> ({b.owner})</span>}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleBlockerStatus(b.id)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer border ${
                      b.status === 'Resolved'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {b.status}
                  </button>
                  <button
                    onClick={() => removeBlocker(b.id)}
                    className="text-slate-400 hover:text-red-600 cursor-pointer print:hidden"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
            {blockers.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-4">No blockers logged.</p>
            )}
          </div>
        </div>

        {/* Production, Lookahead & Sign-Off */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3 text-xs">
            <h2 className="text-sm font-extrabold text-slate-900">Production &amp; Lookahead</h2>
            <input
              value={production.sheetsHung || ''}
              onChange={(e) => updateProduction('sheetsHung', e.target.value)}
              placeholder="Sheets hung this period (e.g. 420 sheets)"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
            />
            <textarea
              rows={2}
              value={production.finishingNotes || ''}
              onChange={(e) => updateProduction('finishingNotes', e.target.value)}
              placeholder="Finishing / taping notes..."
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
            />
            <input
              value={lookahead.priority1 || ''}
              onChange={(e) => updateLookahead('priority1', e.target.value)}
              placeholder="Next week priority #1"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
            />
            <input
              value={lookahead.priority2 || ''}
              onChange={(e) => updateLookahead('priority2', e.target.value)}
              placeholder="Next week priority #2"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
            />
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3 text-xs">
            <h2 className="text-sm font-extrabold text-slate-900">Sign-Off</h2>
            <input
              value={signOff.preparedBy || ''}
              onChange={(e) => updateSignOff('preparedBy', e.target.value)}
              placeholder="Prepared by (Vision Drywall)"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
            />
            <input
              value={signOff.gcSuper || ''}
              onChange={(e) => updateSignOff('gcSuper', e.target.value)}
              placeholder="GC Superintendent"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
            />
            <input
              type="date"
              value={signOff.date || ''}
              onChange={(e) => updateSignOff('date', e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-slate-50"
            />
          </div>
        </div>
      </div>
    );
  };

  // ============================================================================
  // RENDER: MATERIALS
  // ============================================================================
  const renderMaterials = () => {
    const shackItems = inventory.filter((m) => m.status === 'shack');
    const tabItems = inventory.filter((m) => m.status === matTab);
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Materials</h1>
            <p className="text-xs text-slate-500">
              {currentProject?.name} • To Order → Ordered → On Jobsite → Leftover &amp; Shack
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setAddMatForm({ type: '', size: '', quantity: '1 pcs', location: '', status: matTab });
                setShowAddMatModal(true);
              }}
              className="inline-flex items-center gap-1.5 bg-[#335DFF] text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer"
            >
              <Plus size={15} /> Add Material
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'to_order', label: 'To Order' },
            { id: 'ordered', label: 'Ordered' },
            { id: 'onsite', label: 'On Jobsite' },
            { id: 'leftover', label: 'Leftover' },
          ].map((tb) => {
            const count = inventory.filter((m) => m.status === tb.id).length;
            const active = matTab === tb.id;
            return (
              <button
                key={tb.id}
                onClick={() => setMatTab(tb.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                  active ? 'bg-amber-500 text-white border-amber-500' : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {tb.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-3">
            {tabItems.map((m) => (
              <div key={m.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">{m.type}</h3>
                    <p className="text-[11px] text-slate-500">Size: {m.size || '—'} • {m.location || 'No location'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        setInventory((prev) =>
                          prev.map((x) => (x.id === m.id ? { ...x, quantity: adjustQtyString(x.quantity, -1) } : x))
                        )
                      }
                      className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center cursor-pointer"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="text-xs font-extrabold min-w-[44px] text-center">{m.quantity}</span>
                    <button
                      onClick={() =>
                        setInventory((prev) =>
                          prev.map((x) => (x.id === m.id ? { ...x, quantity: adjustQtyString(x.quantity, 1) } : x))
                        )
                      }
                      className="w-7 h-7 rounded-lg border border-slate-200 flex items-center justify-center cursor-pointer"
                    >
                      <Plus size={12} />
                    </button>
                    <button
                      onClick={() => setInventory((prev) => prev.filter((x) => x.id !== m.id))}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {tabItems.length === 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-400">
                No items in this tab.
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 h-fit shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">Shack Storage</h3>
                <p className="text-[11px] text-slate-500">{shackItems.length} item(s) stored in Shack</p>
              </div>
            </div>
            {shackItems.length === 0 && (
              <p className="text-[11px] text-slate-400 text-center py-6">
                Shack is empty. Add materials here or send items from On Jobsite / Leftover.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  };

  // ============================================================================
  // RENDER: TOOLS
  // ============================================================================
  const renderTools = () => {
    const q = toolSearch.trim().toLowerCase();
    const filtered = tools.filter((t) =>
      !q || `${t.name} ${t.brand || ''} ${t.serial || ''} ${t.assignee || ''}`.toLowerCase().includes(q)
    );
    const inShack = filtered.filter((t) => t.locationType === 'shack');
    const withEmp = filtered.filter((t) => t.locationType !== 'shack');

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Tools Control</h1>
            <p className="text-xs text-slate-500">
              {currentProject?.name} • Track tools in Shack &amp; assigned to employees
            </p>
          </div>
          <button
            onClick={() => {
              setEditingTool(null);
              setToolForm({ name: '', brand: '', serial: '', hasBattery: false, batteryCount: 1, locationType: 'shack', assignee: '' });
              setShowToolModal(true);
            }}
            className="inline-flex items-center gap-1.5 bg-[#335DFF] text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer"
          >
            <Plus size={15} /> Add Tool
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-3">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={toolSearch}
              onChange={(e) => setToolSearch(e.target.value)}
              placeholder="Search tool name, brand, serial or employee..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-indigo-200 rounded-2xl p-4 space-y-3 shadow-sm">
            <h3 className="text-sm font-extrabold text-indigo-900">Tools in Shack ({inShack.length})</h3>
            {inShack.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">No tools currently in Shack.</p>
            ) : (
              inShack.map((tl) => (
                <div key={tl.id} className="border border-slate-200 rounded-xl p-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-extrabold text-slate-900">{tl.name}</p>
                    <p className="text-slate-500">{tl.brand} {tl.serial ? `• ${tl.serial}` : ''}</p>
                  </div>
                  <button
                    onClick={() => setTools((prev) => prev.filter((x) => x.id !== tl.id))}
                    className="text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="bg-white border border-emerald-200 rounded-2xl p-4 space-y-3 shadow-sm">
            <h3 className="text-sm font-extrabold text-emerald-900">With Employees ({withEmp.length})</h3>
            {withEmp.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">No tools currently assigned to employees.</p>
            ) : (
              withEmp.map((tl) => (
                <div key={tl.id} className="border border-slate-200 rounded-xl p-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-extrabold text-slate-900">{tl.name}</p>
                    <p className="text-slate-500">Assigned: <span className="font-bold text-slate-700">{tl.assignee || '—'}</span></p>
                  </div>
                  <button
                    onClick={() => setTools((prev) => prev.filter((x) => x.id !== tl.id))}
                    className="text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  };

  // ============================================================================
  // RENDER: TIMESHEET
  // ============================================================================
  const renderTimesheet = () => {
    const totalPending = timesheets
      .filter((t) => t.status === 'Pending')
      .reduce((s, t) => s + (Number(t.total) || 0), 0);
    const totalPaid = timesheets
      .filter((t) => t.status === 'Paid')
      .reduce((s, t) => s + (Number(t.total) || 0), 0);
    const totalSqFt = timesheets
      .filter((t) => t.billingMode === 'sqft')
      .reduce((s, t) => s + (Number(t.quantity) || 0), 0);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Timesheet</h1>
            <p className="text-xs text-slate-500">
              {currentProject?.name} • Track sq ft, lin ft or hourly work &amp; generate employee payment receipts
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setEditingTs(null);
                setTsForm({
                  employeeName: '',
                  date: new Date().toISOString().slice(0, 10),
                  period: '',
                  workDescription: '',
                  billingMode: 'sqft',
                  quantity: '',
                  rate: '',
                  status: 'Pending',
                  notes: '',
                });
                setShowTsModal(true);
              }}
              className="inline-flex items-center gap-1.5 bg-[#335DFF] text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer"
            >
              <Plus size={15} /> New Entry
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-amber-200 rounded-2xl p-4 shadow-sm">
            <p className="text-[11px] font-bold text-amber-600 uppercase">Total Pending</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">${totalPending.toFixed(2)}</p>
          </div>
          <div className="bg-white border border-emerald-200 rounded-2xl p-4 shadow-sm">
            <p className="text-[11px] font-bold text-emerald-600 uppercase">Total Paid</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">${totalPaid.toFixed(2)}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
            <p className="text-[11px] font-bold text-slate-500 uppercase">Total Sq Ft Logged</p>
            <p className="text-2xl font-extrabold text-slate-900 mt-1">{totalSqFt} sq ft</p>
          </div>
        </div>

        {timesheets.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-400">
            No timesheet entries yet. Click + New Entry to calculate sq ft, lin ft or hours and generate a receipt.
          </div>
        ) : (
          <div className="space-y-2.5">
            {timesheets.map((ts) => (
              <div key={ts.id} className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm text-xs">
                <div>
                  <p className="font-extrabold text-slate-900 text-sm">{ts.employeeName}</p>
                  <p className="text-slate-500">
                    {ts.date} • {ts.workDescription || '—'} • {ts.quantity} {getBillingMeta(ts.billingMode).unit} × ${Number(ts.rate).toFixed(2)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-base font-extrabold text-slate-900">${Number(ts.total).toFixed(2)}</span>
                  <button
                    onClick={() => setReceiptTs(ts)}
                    className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                  >
                    <Receipt size={13} /> Receipt
                  </button>
                  <button
                    onClick={() => setTimesheets((prev) => prev.filter((x) => x.id !== ts.id))}
                    className="text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // ============================================================================
  // RENDER: DAMAGES (REFERENCE # -> DAMAGE REPORTS & INVOICES)
  // ============================================================================
  const renderDamages = () => {
    const trackedCount = damages.filter((d) => d.status === 'Tracked').length;
    const reportedCount = damages.filter((d) => d.status === 'Reported').length;
    const completedCount = damages.filter((d) => d.status === 'Completed').length;
    const pendingPay = damages
      .filter((d) => (d.paymentStatus || 'Pending') !== 'Paid')
      .reduce((s, d) => s + (parseFloat(d.estimatedCost) || 0), 0);
    const paidPay = damages
      .filter((d) => d.paymentStatus === 'Paid')
      .reduce((s, d) => s + (parseFloat(d.estimatedCost) || 0), 0);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Damages</h1>
            <p className="text-xs text-slate-500">
              {currentProject?.name} • Track damages by Reference # &amp; generate backcharge invoices
            </p>
          </div>
          <div className="flex items-center gap-2">
            {damages[0] && (
              <button
                onClick={() => setInvoiceDamage(damages[0])}
                className="inline-flex items-center gap-1.5 bg-[#0F172A] text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer"
              >
                <Receipt size={14} /> Open Invoice
              </button>
            )}
            <button
              onClick={openNewDamage}
              className="inline-flex items-center gap-1.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer"
            >
              <Plus size={15} /> Log Damage
            </button>
          </div>
        </div>

        {/* Top 2 Summary Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
            <p className="text-[11px] font-extrabold text-slate-500 uppercase mb-3">Damage Tracking</p>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                <p className="text-lg font-extrabold text-amber-700">{trackedCount}</p>
                <p className="text-[10px] font-bold text-amber-700">Tracked</p>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-2.5">
                <p className="text-lg font-extrabold text-[#335DFF]">{reportedCount}</p>
                <p className="text-[10px] font-bold text-[#335DFF]">Reported</p>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5">
                <p className="text-lg font-extrabold text-emerald-700">{completedCount}</p>
                <p className="text-[10px] font-bold text-emerald-700">Completed</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
            <p className="text-[11px] font-extrabold text-slate-500 uppercase mb-3">Payments / Billing</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                <p className="text-[10px] font-bold text-amber-700 uppercase">Pending Payment</p>
                <p className="text-xl font-extrabold text-slate-900">${pendingPay.toFixed(2)}</p>
              </div>
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5">
                <p className="text-[10px] font-bold text-emerald-700 uppercase">Paid / Recovered</p>
                <p className="text-xl font-extrabold text-slate-900">${paidPay.toFixed(2)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom 2 Columns: Damage Reports (Left) & Invoices (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm">
            <h2 className="text-sm font-extrabold text-slate-900">Damage Reports ({damages.length})</h2>
            {damages.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">No damages logged yet.</p>
            ) : (
              damages.map((d) => (
                <div key={d.id} className="border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-extrabold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full">
                        {d.referenceNo || d.id}
                      </span>
                      <h4 className="font-extrabold text-slate-900 mt-1">{d.title}</h4>
                      <p className="text-slate-500">{d.responsibleType}{d.responsibleName ? ` • ${d.responsibleName}` : ''}</p>
                    </div>
                    <span className="font-extrabold text-slate-900">${Number(d.estimatedCost || 0).toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <span className="font-bold text-slate-600">{d.status}</span>
                    <div className="flex items-center gap-2">
                      <button onClick={() => setInvoiceDamage(d)} className="text-[#335DFF] font-bold hover:underline cursor-pointer">
                        Open Invoice →
                      </button>
                      <button onClick={() => openEditDamage(d)} className="text-slate-400 hover:text-slate-800 cursor-pointer"><Edit3 size={13} /></button>
                      <button onClick={() => setDamages((prev) => prev.filter((x) => x.id !== d.id))} className="text-slate-400 hover:text-red-600 cursor-pointer"><Trash2 size={13} /></button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm">
            <h2 className="text-sm font-extrabold text-slate-900">Invoices ({damages.length})</h2>
            {damages.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-8">Log a damage to generate a linked invoice.</p>
            ) : (
              damages.map((d) => (
                <div key={`inv-${d.id}`} className="border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-extrabold text-slate-900">{d.referenceNo || d.id}</p>
                    <p className="text-slate-500">{d.title}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        setDamages((prev) =>
                          prev.map((x) =>
                            x.id === d.id
                              ? { ...x, paymentStatus: x.paymentStatus === 'Paid' ? 'Pending' : 'Paid' }
                              : x
                          )
                        )
                      }
                      className={`px-2.5 py-1 rounded-full font-bold text-[10px] cursor-pointer ${
                        d.paymentStatus === 'Paid'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {d.paymentStatus || 'Pending'}
                    </button>
                    <button
                      onClick={() => setInvoiceDamage(d)}
                      className="inline-flex items-center gap-1 bg-slate-100 hover:bg-slate-200 font-bold px-2.5 py-1 rounded-lg cursor-pointer"
                    >
                      <Printer size={12} /> PDF
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  };

  // ============================================================================
  // RENDER: TO-DO LISTS
  // ============================================================================
  const renderTodos = () => {
    const createList = () => {
      if (!newTodoTitle.trim()) return;
      setTodos((prev) => [
        { id: genId('td'), projectId: selectedProjectId, title: newTodoTitle.trim(), stage: newTodoStage, items: [] },
        ...prev,
      ]);
      setNewTodoTitle('');
      showToast('Checklist created!');
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">To-Do Lists</h1>
            <p className="text-xs text-slate-500">
              {currentProject?.name} • Field checklists &amp; punch lists
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-3 flex flex-wrap gap-2">
          <input
            value={newTodoTitle}
            onChange={(e) => setNewTodoTitle(e.target.value)}
            placeholder="New checklist title..."
            className="flex-1 min-w-[180px] px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
          />
          <select
            value={newTodoStage}
            onChange={(e) => setNewTodoStage(e.target.value)}
            className="px-3 py-2 text-xs border border-slate-200 rounded-xl bg-white"
          >
            <option value="All">General</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button
            onClick={createList}
            className="bg-[#335DFF] text-white font-bold text-xs px-4 py-2 rounded-xl cursor-pointer"
          >
            + Create List
          </button>
        </div>

        {todos.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-400">
            No checklists for {currentProject?.name} yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {todos.map((td) => (
              <div key={td.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900">{td.title}</h3>
                  <button
                    onClick={() => setTodos((prev) => prev.filter((x) => x.id !== td.id))}
                    className="text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="space-y-1.5">
                  {(td.items || []).map((it) => (
                    <label key={it.id} className="flex items-center gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!it.done}
                        onChange={() =>
                          setTodos((prev) =>
                            prev.map((list) =>
                              list.id === td.id
                                ? { ...list, items: list.items.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)) }
                                : list
                            )
                          )
                        }
                      />
                      <span className={it.done ? 'line-through text-slate-400' : 'text-slate-700'}>{it.text}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // ============================================================================
  // RENDER: BLUEPRINTS (FULL TOOLBAR: PEN / HIGHLIGHTER / ERASER / PINS / 500% ZOOM)
  // ============================================================================
  const renderBlueprints = () => {
    const activeBp = blueprints.find((b) => b.id === selectedBpId) || blueprints[0] || null;
    const bpPins = activeBp ? pins.filter((p) => p.bpId === activeBp.id && (p.page || 1) === bpPage) : [];
    const pageKey = activeBp ? `${activeBp.id}__p${bpPage}` : '';
    const pageStrokes = bpAnnotations[pageKey] || [];

    const handleUploadBlueprint = (file) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const bp = {
          id: genId('bp'),
          projectId: selectedProjectId,
          name: file.name,
          url: String(reader.result || ''),
        };
        setBlueprints((prev) => [bp, ...prev]);
        setSelectedBpId(bp.id);
        setBpPage(1);
        setBpZoom(1);
        showToast('Blueprint uploaded & saved locally!');
      };
      reader.readAsDataURL(file);
    };

    const getRelPoint = (e) => {
      const rect = bpStageRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      const x = ((e.clientX - rect.left) / rect.width) * 1000;
      const y = ((e.clientY - rect.top) / rect.height) * 600;
      return {
        x: Math.max(0, Math.min(1000, x)),
        y: Math.max(0, Math.min(600, y)),
      };
    };

    const handlePointerDown = (e) => {
      if (!activeBp) return;
      if (bpPencilOnly && e.pointerType === 'touch') return;
      if (bpTool === 'pen' || bpTool === 'highlighter') {
        e.stopPropagation();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        const pt = getRelPoint(e);
        const strokeId = genId('stk');
        const newStroke = {
          id: strokeId,
          tool: bpTool,
          color: bpTool === 'highlighter' ? bpHighlightColor : bpColor,
          width: bpTool === 'highlighter' ? bpHighlightWidth : bpStrokeWidth,
          opacity: bpTool === 'highlighter' ? bpHighlightOpacity : bpPenOpacity,
          points: [pt],
        };
        bpDrawingRef.current = { active: true, strokeId };
        setBpAnnotations((prev) => ({
          ...prev,
          [pageKey]: [...(prev[pageKey] || []), newStroke],
        }));
        setBpRedoStack((prev) => ({ ...prev, [pageKey]: [] }));
      } else if (bpTool === 'eraser') {
        e.stopPropagation();
        const pt = getRelPoint(e);
        const radius = bpEraserSize * 2;
        setBpAnnotations((prev) => ({
          ...prev,
          [pageKey]: (prev[pageKey] || []).filter(
            (s) => !s.points.some((p) => Math.hypot(p.x - pt.x, p.y - pt.y) < radius)
          ),
        }));
      }
    };

    const handlePointerMove = (e) => {
      if (!activeBp || !bpDrawingRef.current.active) return;
      if (bpPencilOnly && e.pointerType === 'touch') return;
      const pt = getRelPoint(e);
      const { strokeId } = bpDrawingRef.current;
      setBpAnnotations((prev) => ({
        ...prev,
        [pageKey]: (prev[pageKey] || []).map((s) =>
          s.id === strokeId ? { ...s, points: [...s.points, pt] } : s
        ),
      }));
    };

    const handlePointerUp = () => {
      bpDrawingRef.current = { active: false, strokeId: null };
    };

    const handleUndo = () => {
      const list = bpAnnotations[pageKey] || [];
      if (list.length === 0) return;
      const last = list[list.length - 1];
      setBpAnnotations((prev) => ({ ...prev, [pageKey]: list.slice(0, -1) }));
      setBpRedoStack((prev) => ({ ...prev, [pageKey]: [last, ...(prev[pageKey] || [])] }));
    };

    const handleRedo = () => {
      const redoList = bpRedoStack[pageKey] || [];
      if (redoList.length === 0) return;
      const [first, ...rest] = redoList;
      setBpAnnotations((prev) => ({ ...prev, [pageKey]: [...(prev[pageKey] || []), first] }));
      setBpRedoStack((prev) => ({ ...prev, [pageKey]: rest }));
    };

    const handleClearInk = () => {
      setBpAnnotations((prev) => ({ ...prev, [pageKey]: [] }));
      setBpRedoStack((prev) => ({ ...prev, [pageKey]: [] }));
      showToast('Ink cleared!');
    };

    const handleStageClick = (e) => {
      if (!activeBp || bpTool !== 'pin') return;
      const rect = e.currentTarget.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      const newPin = {
        id: genId('pin'),
        projectId: selectedProjectId,
        bpId: activeBp.id,
        page: bpPage,
        x: Math.max(0, Math.min(100, x)),
        y: Math.max(0, Math.min(100, y)),
        color: '#335DFF',
        label: `Note #${bpPins.length + 1}`,
        note: '',
        photos: [],
        files: [],
        linkedTaskIds: [],
        linkedMaterialIds: [],
        linkedToolIds: [],
      };
      setPins((prev) => [...prev, newPin]);
      setActivePinId(newPin.id);
      showToast('Pin added!');
    };

    const activePin = pins.find((p) => p.id === activePinId) || null;

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Blueprints</h1>
            <p className="text-xs text-slate-500">
              {currentProject?.name} • Multi-page PDF, Apple Pencil drawing, highlighter, eraser, note pins &amp; photos
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={bpUploadRef}
              type="file"
              accept="image/*,.pdf"
              className="hidden"
              onChange={(e) => {
                handleUploadBlueprint(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              onClick={() => bpUploadRef.current?.click()}
              className="inline-flex items-center gap-1.5 bg-[#335DFF] text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer"
            >
              <Upload size={14} /> Upload Plan (PDF / CAD / Img)
            </button>
            {activeBp && (
              <a
                href={activeBp.url}
                download={activeBp.name}
                className="inline-flex items-center gap-1.5 bg-white border border-slate-300 text-slate-700 font-bold text-xs px-3.5 py-2.5 rounded-xl cursor-pointer hover:bg-slate-50"
              >
                <Download size={14} /> Download
              </a>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {blueprints.map((bp) => (
            <button
              key={bp.id}
              onClick={() => {
                setSelectedBpId(bp.id);
                setBpPage(1);
                setBpZoom(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                activeBp?.id === bp.id
                  ? 'bg-[#0F172A] text-white border-[#0F172A]'
                  : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              {bp.name}
            </button>
          ))}
        </div>

        {/* Full Annotation Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl p-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'select', label: 'Move / Select' },
              { id: 'pin', label: 'Note Pin' },
              { id: 'pen', label: 'Pen' },
              { id: 'highlighter', label: 'Highlighter' },
              { id: 'eraser', label: 'Eraser' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setBpTool(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  bpTool === t.id ? 'bg-[#335DFF] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
            <button
              onClick={() => setBpPencilOnly((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                bpPencilOnly
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200'
              }`}
            >
              {bpPencilOnly ? 'Pencil Only' : 'Touch + Pencil'}
            </button>
            <div className="h-5 w-px bg-slate-200 mx-1" />
            <button onClick={handleUndo} className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 cursor-pointer">Undo</button>
            <button onClick={handleRedo} className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 cursor-pointer">Redo</button>
            <button onClick={handleClearInk} className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-red-50 hover:text-red-600 cursor-pointer">Clear Ink</button>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold bg-slate-50">
              <button
                onClick={() => setBpPage((p) => Math.max(1, p - 1))}
                className="px-1.5 py-0.5 rounded hover:bg-slate-200 cursor-pointer"
                title="Previous Page"
              >
                ←
              </button>
              <span className="min-w-[68px] text-center">Page {bpPage}</span>
              <button
                onClick={() => setBpPage((p) => p + 1)}
                className="px-1.5 py-0.5 rounded hover:bg-slate-200 cursor-pointer"
                title="Next Page"
              >
                →
              </button>
            </div>
            <button
              onClick={() => setBpZoom((z) => Math.max(0.5, Math.round((z - 0.25) * 100) / 100))}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              <ZoomOut size={15} />
            </button>
            <span className="text-xs font-extrabold min-w-[46px] text-center">{Math.round(bpZoom * 100)}%</span>
            <button
              onClick={() => setBpZoom((z) => Math.min(5, Math.round((z + 0.25) * 100) / 100))}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              <ZoomIn size={15} />
            </button>
          </div>
        </div>

        {/* Color & Stroke Controls when drawing */}
        {(bpTool === 'pen' || bpTool === 'highlighter') && (
          <div className="flex flex-wrap items-center gap-3 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs">
            <div className="flex items-center gap-1.5">
              {(bpTool === 'highlighter'
                ? ['#FACC15', '#4ADE80', '#38BDF8', '#F472B6', '#FB923C']
                : ['#EF4444', '#335DFF', '#10B981', '#F59E0B', '#0F172A', '#FFFFFF']
              ).map((c) => {
                const active = (bpTool === 'highlighter' ? bpHighlightColor : bpColor) === c;
                return (
                  <button
                    key={c}
                    onClick={() => (bpTool === 'highlighter' ? setBpHighlightColor(c) : setBpColor(c))}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer ${active ? 'border-slate-900 scale-110' : 'border-slate-300'}`}
                    style={{ backgroundColor: c }}
                  />
                );
              })}
            </div>
            <label className="flex items-center gap-2 font-bold text-slate-600">
              Size
              <input
                type="range"
                min={bpTool === 'highlighter' ? 8 : 1}
                max={bpTool === 'highlighter' ? 40 : 12}
                value={bpTool === 'highlighter' ? bpHighlightWidth : bpStrokeWidth}
                onChange={(e) =>
                  bpTool === 'highlighter'
                    ? setBpHighlightWidth(Number(e.target.value))
                    : setBpStrokeWidth(Number(e.target.value))
                }
              />
            </label>
          </div>
        )}

        {/* Canvas Stage */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 overflow-auto max-h-[72vh]">
          {activeBp ? (
            <div
              ref={bpStageRef}
              onClick={handleStageClick}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="relative inline-block origin-top-left"
              style={{
                width: `${bpZoom * 100}%`,
                minWidth: '600px',
                touchAction: bpTool === 'pen' || bpTool === 'highlighter' || bpTool === 'eraser' ? 'none' : 'auto',
              }}
            >
              {activeBp.url?.startsWith('data:application/pdf') ? (
                <iframe
                  key={`${activeBp.id}-p${bpPage}`}
                  src={`${activeBp.url}#page=${bpPage}&view=FitH`}
                  title={`${activeBp.name} - Page ${bpPage}`}
                  className="w-full h-[65vh] bg-white rounded-xl"
                />
              ) : (
                <img src={activeBp.url} alt={activeBp.name} className="w-full h-auto rounded-xl select-none" draggable={false} />
              )}

              {/* SVG Annotation Layer */}
              <svg
                viewBox="0 0 1000 600"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
              >
                {pageStrokes.map((s) => (
                  <polyline
                    key={s.id}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={s.width}
                    strokeOpacity={s.opacity}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={s.points.map((p) => `${p.x},${p.y}`).join(' ')}
                  />
                ))}
              </svg>

              {/* Pins Layer */}
              {bpPins.map((pin) => {
                const hasTask = (pin.linkedTaskIds || []).length > 0;
                const hasTool = (pin.linkedToolIds || []).length > 0;
                const hasMat = (pin.linkedMaterialIds || []).length > 0;
                const PinIcon = hasTask ? KanbanSquare : hasTool ? Wrench : hasMat ? Package : MapPin;
                return (
                  <div
                    key={pin.id}
                    style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActivePinId(pin.id);
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1 cursor-pointer"
                  >
                    <div
                      className="w-7 h-7 rounded-full border-2 border-white shadow-lg flex items-center justify-center text-white"
                      style={{ backgroundColor: pin.color || '#335DFF' }}
                    >
                      <PinIcon size={14} />
                    </div>
                    <span className="bg-slate-900/90 text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow whitespace-nowrap">
                      {pin.label}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-center text-slate-400 py-16 text-xs">Upload a blueprint PDF or image to get started.</p>
          )}
        </div>

        {/* Active Pin Modal */}
        {activePin && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3">
            <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
              <div className="px-5 py-3.5 bg-[#0F172A] text-white flex items-center justify-between">
                <h3 className="font-bold text-sm">Pin Details — {activePin.label}</h3>
                <button onClick={() => setActivePinId(null)} className="cursor-pointer"><X size={18} /></button>
              </div>
              <div className="p-5 space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Label</label>
                  <input
                    value={activePin.label}
                    onChange={(e) =>
                      setPins((prev) => prev.map((p) => (p.id === activePin.id ? { ...p, label: e.target.value } : p)))
                    }
                    className="w-full px-3 py-2 border rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Notes</label>
                  <textarea
                    rows={3}
                    value={activePin.note || ''}
                    onChange={(e) =>
                      setPins((prev) => prev.map((p) => (p.id === activePin.id ? { ...p, note: e.target.value } : p)))
                    }
                    placeholder="Add field notes for this pin..."
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-100">
                  <button
                    onClick={() => {
                      setPins((prev) => prev.filter((p) => p.id !== activePin.id));
                      setActivePinId(null);
                      showToast('Pin deleted!');
                    }}
                    className="text-red-600 font-bold hover:underline cursor-pointer"
                  >
                    Delete Pin
                  </button>
                  <button
                    onClick={() => setActivePinId(null)}
                    className="bg-[#335DFF] text-white font-bold px-4 py-2 rounded-xl cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // ============================================================================
  // RENDER: EMPLOYEES
  // ============================================================================
  const renderEmployees = () => {
    const q = empSearch.trim().toLowerCase();
    const filtered = employees.filter((emp) => {
      if (empRoleFilter !== 'All' && emp.role !== empRoleFilter) return false;
      if (q && !`${emp.name} ${emp.role || ''} ${emp.company || ''} ${emp.experience || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Employees</h1>
            <p className="text-xs text-slate-500">
              Shared crew roster across all job sites • Rates, pay schedule &amp; experience
            </p>
          </div>
          <button
            onClick={openNewEmployee}
            className="inline-flex items-center gap-1.5 bg-[#335DFF] text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer"
          >
            <Plus size={15} /> Add Employee
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl p-3">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative flex-1 min-w-[180px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={empSearch}
                onChange={(e) => setEmpSearch(e.target.value)}
                placeholder="Search name, company, role, experience..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
              />
            </div>
            <select
              value={empRoleFilter}
              onChange={(e) => setEmpRoleFilter(e.target.value)}
              className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50"
            >
              <option value="All">All Roles</option>
              {EMPLOYEE_ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
          <div className="inline-flex bg-slate-100 p-1 rounded-lg">
            <button onClick={() => setEmpViewMode('cards')} className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer ${empViewMode === 'cards' ? 'bg-white shadow-sm' : 'text-slate-500'}`}><LayoutGrid size={13} /> Cards</button>
            <button onClick={() => setEmpViewMode('list')} className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer ${empViewMode === 'list' ? 'bg-white shadow-sm' : 'text-slate-500'}`}><List size={13} /> List</button>
          </div>
        </div>

        <div className={empViewMode === 'cards' ? 'grid grid-cols-1 md:grid-cols-3 gap-4' : 'space-y-2'}>
          {filtered.map((emp) => {
            const inProg = tasks.filter((t) => t.assignee === emp.name && t.status === 'In Progress').length;
            const done = tasks.filter((t) => t.assignee === emp.name && t.status === 'Completed').length;
            return (
              <div key={emp.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">{emp.name}</h3>
                    <span className="inline-block text-[10px] font-bold bg-blue-50 text-[#335DFF] px-2.5 py-0.5 rounded-full mt-1">
                      {emp.role}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => openEditEmployee(emp)} className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer"><Edit3 size={13} /></button>
                    <button onClick={() => setEmployees((prev) => prev.filter((x) => x.id !== emp.id))} className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"><Trash2 size={13} /></button>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] font-bold pt-2 border-t border-slate-100">
                  <span className="text-[#335DFF]">{inProg} In Prog (this site)</span>
                  <span className="text-emerald-600">{done} Done</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // ============================================================================
  // RENDER: REPORTS (TASK COMPLETION & MATERIAL MOVEMENTS LOG)
  // ============================================================================
  const renderReports = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Reports</h1>
          <p className="text-xs text-slate-500">
            {currentProject?.name} • Material logs &amp; crew completion tracking
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() =>
              exportCSV(
                `materials-${(currentProject?.name || 'site').replace(/\s+/g, '-')}.csv`,
                ['Type', 'Size', 'Quantity', 'Location', 'Status', 'PO #'],
                inventory.map((m) => [m.type, m.size || '', m.quantity, m.location || '', m.status, m.poNumber || ''])
              )
            }
            className="inline-flex items-center gap-1.5 text-xs font-bold bg-[#335DFF] text-white px-4 py-2.5 rounded-xl cursor-pointer"
          >
            <Download size={14} /> Export Materials CSV
          </button>
          <button
            onClick={() =>
              exportCSV(
                `crew-tasks-${(currentProject?.name || 'site').replace(/\s+/g, '-')}.csv`,
                ['Task', 'Location', 'Status', 'Employee'],
                tasks.map((t) => [t.title, t.area || '', t.status, t.assignee || 'Unassigned'])
              )
            }
            className="inline-flex items-center gap-1.5 text-xs font-bold bg-[#0F172A] text-white px-4 py-2.5 rounded-xl cursor-pointer"
          >
            <Download size={14} /> Export Crew CSV
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <h2 className="text-sm font-extrabold text-slate-900">Task Completion by Employee</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500 uppercase">
              <tr>
                <th className="py-2 pr-4">Task</th>
                <th className="py-2 pr-4">Location</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Employee</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tasks.map((t) => (
                <tr key={t.id}>
                  <td className="py-2.5 pr-4 font-extrabold text-slate-900">{t.title}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{t.area || '—'}</td>
                  <td className="py-2.5 pr-4 font-bold">{t.status}</td>
                  <td className="py-2.5">{t.assignee || 'Unassigned'}</td>
                </tr>
              ))}
              {tasks.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-4 text-center text-slate-400">No tasks recorded yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <h2 className="text-sm font-extrabold text-slate-900">Material Movements &amp; Usage Log</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 text-slate-500 uppercase">
              <tr>
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Action</th>
                <th className="py-2 pr-4">Material</th>
                <th className="py-2 pr-4">Size</th>
                <th className="py-2 pr-4">Location</th>
                <th className="py-2 text-right">Qty</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {materialLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 pr-4 text-slate-500 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 pr-4 font-bold text-slate-900">{log.action}</td>
                  <td className="py-2.5 pr-4">{log.type}</td>
                  <td className="py-2.5 pr-4 text-slate-500">{log.size || '—'}</td>
                  <td className="py-2.5 pr-4 text-slate-500">{log.location || '—'}</td>
                  <td className="py-2.5 font-extrabold text-right">{log.qty}</td>
                </tr>
              ))}
              {materialLogs.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-4 text-center text-slate-400">No material movements logged yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  // ============================================================================
  // MAIN LAYOUT RENDER (PROJMAN • VISION DRYWALL SIDEBAR)
  // ============================================================================
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-[#0F172A] text-white flex flex-col shrink-0 print:hidden">
        <div className="p-4 flex items-center gap-3">
          <VisionDrywallLogo size={32} />
          <div>
            <p className="text-sm font-extrabold tracking-wide leading-tight">PROJMAN</p>
            <p className="text-[10px] text-slate-400 tracking-wider uppercase">Vision Drywall</p>
          </div>
        </div>

        {/* Active Job Site Switcher */}
        <div className="px-3 pb-3 space-y-2 border-b border-slate-800">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-1 flex items-center gap-1">
            <Building2 size={11} /> Active Job Site
          </p>
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 text-white text-xs font-bold rounded-xl px-3 py-2 focus:outline-none"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <button
            onClick={() => setShowProjectModal(true)}
            className="w-full bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold rounded-xl py-2 cursor-pointer"
          >
            + New Job Site
          </button>
        </div>

        <nav className="p-2 flex md:flex-col gap-1 overflow-x-auto md:overflow-visible flex-1">
          {[
            { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
            { id: 'tasks', label: 'Task Board', icon: KanbanSquare },
            { id: 'jobProgress', label: 'Job Progress', icon: ClipboardCheck },
            { id: 'materials', label: 'Materials', icon: Package, badge: toOrderCount },
            { id: 'tools', label: 'Tools', icon: Wrench },
            { id: 'timesheet', label: 'Timesheet', icon: Clock },
            { id: 'damages', label: 'Damages', icon: AlertTriangle },
            { id: 'blueprints', label: 'Blueprints', icon: MapIcon },
            { id: 'todos', label: 'To-Do Lists', icon: CheckSquare },
            { id: 'employees', label: 'Employees', icon: Users },
            { id: 'reports', label: 'Reports', icon: FileBarChart2 },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition ${
                  active ? 'bg-[#335DFF] text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon size={16} />
                  {item.label}
                </span>
                {item.badge > 0 && (
                  <span className="bg-amber-400 text-slate-900 text-[10px] font-extrabold px-1.5 py-0.5 rounded-full min-w-[20px] text-center">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2 px-4 py-3 border-t border-slate-800 text-[11px] text-slate-400">
          {MANUAL_FIREBASE_CONFIG.apiKey ? (
            <>
              <Cloud size={14} className="text-emerald-400" /> Cloud Sync Live
            </>
          ) : (
            <>
              <WifiOff size={14} className="text-emerald-400" /> Cloud Sync Live (Local)
            </>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-6 overflow-y-auto">
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'tasks' && renderTasks()}
        {activeTab === 'jobProgress' && renderJobProgress()}
        {activeTab === 'materials' && renderMaterials()}
        {activeTab === 'tools' && renderTools()}
        {activeTab === 'timesheet' && renderTimesheet()}
        {activeTab === 'damages' && renderDamages()}
        {activeTab === 'blueprints' && renderBlueprints()}
        {activeTab === 'todos' && renderTodos()}
        {activeTab === 'employees' && renderEmployees()}
        {activeTab === 'reports' && renderReports()}
      </main>

      {/* MODAL: TIMESHEET ENTRY */}
      {showTsModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#0F172A] text-white flex items-center justify-between">
              <h3 className="font-bold">{editingTs ? 'Edit Timesheet Entry' : 'New Timesheet Entry'}</h3>
              <button onClick={() => setShowTsModal(false)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveTimesheet} className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <select
                  required
                  value={tsForm.employeeName}
                  onChange={(e) => setTsForm({ ...tsForm, employeeName: e.target.value })}
                  className="px-3 py-2 border rounded-xl bg-white"
                >
                  <option value="">Select Employee...</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.name}>{emp.name}</option>
                  ))}
                </select>
                <input
                  type="date"
                  value={tsForm.date}
                  onChange={(e) => setTsForm({ ...tsForm, date: e.target.value })}
                  className="px-3 py-2 border rounded-xl"
                />
              </div>
              <input
                value={tsForm.workDescription}
                onChange={(e) => setTsForm({ ...tsForm, workDescription: e.target.value })}
                placeholder="Work description..."
                className="w-full px-3 py-2 border rounded-xl"
              />
              <div className="grid grid-cols-3 gap-2">
                {BILLING_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setTsForm({ ...tsForm, billingMode: m.id })}
                    className={`py-2 px-2 rounded-xl border font-bold cursor-pointer ${
                      tsForm.billingMode === m.id
                        ? 'bg-[#335DFF] text-white border-[#335DFF]'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">
                    Quantity ({getBillingMeta(tsForm.billingMode).unit})
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    value={tsForm.quantity}
                    onChange={(e) => setTsForm({ ...tsForm, quantity: e.target.value })}
                    placeholder={tsForm.billingMode === 'hourly' ? 'e.g. 40' : 'e.g. 1200'}
                    className="w-full px-3 py-2 border rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">
                    {getBillingMeta(tsForm.billingMode).rateLabel}
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    value={tsForm.rate}
                    onChange={(e) => setTsForm({ ...tsForm, rate: e.target.value })}
                    placeholder={tsForm.billingMode === 'hourly' ? 'e.g. 35' : 'e.g. 0.45'}
                    className="w-full px-3 py-2 border rounded-xl font-bold"
                  />
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between">
                <span className="font-bold text-slate-600">Calculated Total</span>
                <span className="text-lg font-extrabold text-slate-900">
                  ${((parseFloat(tsForm.quantity) || 0) * (parseFloat(tsForm.rate) || 0)).toFixed(2)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={tsForm.status}
                  onChange={(e) => setTsForm({ ...tsForm, status: e.target.value })}
                  className="px-3 py-2 border rounded-xl bg-white"
                >
                  <option value="Pending">Pending</option>
                  <option value="Paid">Paid</option>
                </select>
                <input
                  value={tsForm.notes}
                  onChange={(e) => setTsForm({ ...tsForm, notes: e.target.value })}
                  placeholder="Optional notes..."
                  className="px-3 py-2 border rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowTsModal(false)} className="px-4 py-2 font-bold text-slate-600 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 font-bold bg-[#335DFF] text-white rounded-xl cursor-pointer">
                  {editingTs ? 'Save Changes' : 'Save Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PAYMENT RECEIPT */}
      {receiptTs && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#0F172A] text-white flex items-center justify-between">
              <h3 className="font-bold">Payment Receipt</h3>
              <button onClick={() => setReceiptTs(null)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="border-b border-slate-200 pb-2">
                <p className="text-sm font-extrabold text-slate-900 uppercase">Vision Drywall</p>
                <p className="text-slate-500">{currentProject?.name}{currentProject?.address ? ` • ${currentProject.address}` : ''}</p>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between"><span className="text-slate-500">Employee</span><span className="font-bold">{receiptTs.employeeName}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Date / Period</span><span className="font-bold">{receiptTs.date}{receiptTs.period ? ` (${receiptTs.period})` : ''}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Work</span><span className="font-bold">{receiptTs.workDescription}</span></div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Calculation</span>
                  <span className="font-bold">
                    {receiptTs.quantity} {getBillingMeta(receiptTs.billingMode).unit} × ${Number(receiptTs.rate).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between"><span className="text-slate-500">Status</span><span className="font-bold">{receiptTs.status}</span></div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between">
                <span className="font-extrabold text-slate-700">TOTAL</span>
                <span className="text-xl font-extrabold text-slate-900">${Number(receiptTs.total).toFixed(2)}</span>
              </div>
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  onClick={() => {
                    const txt = buildReceiptText(receiptTs);
                    if (navigator.clipboard) {
                      navigator.clipboard.writeText(txt).then(() => showToast('Receipt copied!'));
                    }
                  }}
                  className="px-3 py-2 font-bold bg-white border border-slate-300 rounded-xl hover:bg-slate-100 cursor-pointer"
                >
                  Copy Text
                </button>
                <button
                  onClick={() => handlePrintReceipt(receiptTs)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 font-bold bg-[#335DFF] text-white rounded-xl cursor-pointer"
                >
                  <Printer size={14} /> Print / PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: LOG / EDIT DAMAGE */}
      {showDamageModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <div className="bg-white w-full max-w-lg max-h-[90vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 bg-red-600 text-white flex items-center justify-between shrink-0">
              <h3 className="font-bold">{editingDamage ? 'Edit Damage Report' : 'Log Damage Report'}</h3>
              <button onClick={() => setShowDamageModal(false)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveDamage} className="p-5 space-y-3 text-xs overflow-y-auto flex-1">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Reference #</label>
                  <input
                    value={damageForm.referenceNo}
                    onChange={(e) => setDamageForm({ ...damageForm, referenceNo: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl font-bold bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Date</label>
                  <input
                    type="date"
                    value={damageForm.date}
                    onChange={(e) => setDamageForm({ ...damageForm, date: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
              </div>
              <input
                required
                value={damageForm.title}
                onChange={(e) => setDamageForm({ ...damageForm, title: e.target.value })}
                placeholder="Damage title (e.g. Broken drywall in corridor)"
                className="w-full px-3 py-2 border rounded-xl"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={damageForm.location}
                  onChange={(e) => setDamageForm({ ...damageForm, location: e.target.value })}
                  placeholder="Location / Floor / Room"
                  className="px-3 py-2 border rounded-xl"
                />
                <select
                  value={damageForm.responsibleType}
                  onChange={(e) => setDamageForm({ ...damageForm, responsibleType: e.target.value })}
                  className="px-3 py-2 border rounded-xl bg-white"
                >
                  <option value="Other Trade">Other Trade</option>
                  <option value="Building / GC">Building / GC</option>
                  <option value="Employee">Employee</option>
                  <option value="Our Company">Our Company</option>
                </select>
              </div>
              <input
                value={damageForm.responsibleName}
                onChange={(e) => setDamageForm({ ...damageForm, responsibleName: e.target.value })}
                placeholder="Company / Person responsible (optional)"
                className="w-full px-3 py-2 border rounded-xl"
              />
              <div className="space-y-2 border-t border-slate-100 pt-2">
                <label className="block font-bold text-slate-600">Billing Type (Piecework / Hourly)</label>
                <div className="grid grid-cols-3 gap-2">
                  {BILLING_MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setDamageForm({ ...damageForm, billingMode: m.id })}
                      className={`py-2 px-2 rounded-xl border font-bold cursor-pointer ${
                        damageForm.billingMode === m.id
                          ? 'bg-red-600 text-white border-red-600'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">
                      Quantity ({getBillingMeta(damageForm.billingMode).unit})
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={damageForm.quantity}
                      onChange={(e) => {
                        const qty = e.target.value;
                        const total = (parseFloat(qty) || 0) * (parseFloat(damageForm.rate) || 0);
                        setDamageForm({
                          ...damageForm,
                          quantity: qty,
                          estimatedCost: total > 0 ? total.toFixed(2) : damageForm.estimatedCost,
                        });
                      }}
                      placeholder={damageForm.billingMode === 'hourly' ? 'e.g. 8' : 'e.g. 120'}
                      className="w-full px-3 py-2 border rounded-xl font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">
                      {getBillingMeta(damageForm.billingMode).rateLabel}
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={damageForm.rate}
                      onChange={(e) => {
                        const rate = e.target.value;
                        const total = (parseFloat(damageForm.quantity) || 0) * (parseFloat(rate) || 0);
                        setDamageForm({
                          ...damageForm,
                          rate,
                          estimatedCost: total > 0 ? total.toFixed(2) : damageForm.estimatedCost,
                        });
                      }}
                      placeholder={damageForm.billingMode === 'hourly' ? 'e.g. 45' : 'e.g. 2.50'}
                      className="w-full px-3 py-2 border rounded-xl font-bold"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Total Cost ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={damageForm.estimatedCost}
                    onChange={(e) => setDamageForm({ ...damageForm, estimatedCost: e.target.value })}
                    placeholder="e.g. 450.00"
                    className="w-full px-3 py-2 border rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Status</label>
                  <select
                    value={damageForm.status}
                    onChange={(e) => setDamageForm({ ...damageForm, status: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl bg-white"
                  >
                    <option value="Tracked">Tracked</option>
                    <option value="Reported">Reported</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Description / Repair Details</label>
                <textarea
                  rows={3}
                  value={damageForm.description}
                  onChange={(e) => setDamageForm({ ...damageForm, description: e.target.value })}
                  placeholder="Describe the damage, materials & labor required to fix..."
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>

              {/* Photos, Camera & Files */}
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <label className="block font-bold text-slate-600">Evidence (Photos, Camera &amp; Files)</label>
                <div className="flex flex-wrap gap-2">
                  <input
                    ref={damagePhotoRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      handleDamageFileUpload(e.target.files?.[0], 'photos');
                      e.target.value = '';
                    }}
                  />
                  <input
                    ref={damageCameraRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => {
                      handleDamageFileUpload(e.target.files?.[0], 'photos');
                      e.target.value = '';
                    }}
                  />
                  <input
                    ref={damageFileRef}
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg"
                    className="hidden"
                    onChange={(e) => {
                      handleDamageFileUpload(e.target.files?.[0], 'files');
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => damagePhotoRef.current?.click()}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 font-bold rounded-lg cursor-pointer"
                  >
                    <Upload size={13} /> Photo Album
                  </button>
                  <button
                    type="button"
                    onClick={() => damageCameraRef.current?.click()}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 font-bold rounded-lg cursor-pointer"
                  >
                    <Camera size={13} /> Camera
                  </button>
                  <button
                    type="button"
                    onClick={() => damageFileRef.current?.click()}
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 font-bold rounded-lg cursor-pointer"
                  >
                    <FileText size={13} /> Add File / PDF
                  </button>
                </div>

                {(damageForm.photos || []).length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {damageForm.photos.map((ph) => (
                      <div key={ph.id} className="relative rounded-lg overflow-hidden border border-slate-200">
                        <img src={ph.url} alt={ph.name} className="w-full h-20 object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setDamageForm((prev) => ({
                              ...prev,
                              photos: (prev.photos || []).filter((x) => x.id !== ph.id),
                            }))
                          }
                          className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5 cursor-pointer"
                        >
                          <X size={11} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {(damageForm.files || []).length > 0 && (
                  <div className="space-y-1">
                    {damageForm.files.map((fl) => (
                      <div key={fl.id} className="flex items-center justify-between bg-slate-50 border rounded-lg px-2.5 py-1.5 text-[11px]">
                        <a href={fl.url} download={fl.name} className="font-bold text-[#335DFF] truncate hover:underline">
                          {fl.name}
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            setDamageForm((prev) => ({
                              ...prev,
                              files: (prev.files || []).filter((x) => x.id !== fl.id),
                            }))
                          }
                          className="text-slate-400 hover:text-red-600 ml-2 cursor-pointer"
                        >
                          <X size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowDamageModal(false)} className="px-4 py-2 font-bold text-slate-600 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 font-bold bg-red-600 hover:bg-red-700 text-white rounded-xl cursor-pointer">
                  {editingDamage ? 'Save Changes' : 'Save Damage Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: DAMAGE INVOICE / RECEIPT */}
      {invoiceDamage && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <div className="bg-white w-full max-w-md max-h-[90vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 bg-[#0F172A] text-white flex items-center justify-between shrink-0">
              <h3 className="font-bold">Damage Backcharge / Invoice</h3>
              <button onClick={() => setInvoiceDamage(null)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <div className="p-5 space-y-3 text-xs overflow-y-auto">
              <div className="border-b border-slate-200 pb-2">
                <p className="text-sm font-extrabold text-slate-900 uppercase">Vision Drywall</p>
                <p className="text-slate-500">
                  {invoiceDamage.invoiceNo || invoiceDamage.id} • {currentProject?.name}
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="flex justify-between"><span className="text-slate-500">Date</span><span className="font-bold">{invoiceDamage.date}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Damage</span><span className="font-bold">{invoiceDamage.title}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Location</span><span className="font-bold">{invoiceDamage.location || '—'}</span></div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Responsible</span>
                  <span className="font-bold">
                    {invoiceDamage.responsibleType}{invoiceDamage.responsibleName ? ` — ${invoiceDamage.responsibleName}` : ''}
                  </span>
                </div>
                <div className="flex justify-between"><span className="text-slate-500">Status</span><span className="font-bold">{invoiceDamage.status}</span></div>
                {Number(invoiceDamage.quantity) > 0 && Number(invoiceDamage.rate) > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Calculation</span>
                    <span className="font-bold">
                      {invoiceDamage.quantity} {getBillingMeta(invoiceDamage.billingMode).unit} × ${Number(invoiceDamage.rate).toFixed(2)}
                    </span>
                  </div>
                )}
              </div>
              {invoiceDamage.description && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-700 whitespace-pre-wrap">
                  {invoiceDamage.description}
                </div>
              )}
              <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between">
                <span className="font-extrabold text-slate-700">TOTAL</span>
                <span className="text-xl font-extrabold text-slate-900">
                  ${Number(invoiceDamage.estimatedCost || 0).toFixed(2)}
                </span>
              </div>
              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  onClick={() => {
                    const txt = `VISION DRYWALL — DAMAGE BACKCHARGE\nRef: ${invoiceDamage.referenceNo || invoiceDamage.invoiceNo || invoiceDamage.id}\nDate: ${invoiceDamage.date}\nDamage: ${invoiceDamage.title}\nLocation: ${invoiceDamage.location || '—'}\nResponsible: ${invoiceDamage.responsibleType}${invoiceDamage.responsibleName ? ` - ${invoiceDamage.responsibleName}` : ''}\nTotal: $${Number(invoiceDamage.estimatedCost || 0).toFixed(2)}`;
                    if (navigator.clipboard) {
                      navigator.clipboard.writeText(txt).then(() => showToast('Invoice text copied!'));
                    }
                  }}
                  className="px-3 py-2 font-bold bg-white border border-slate-300 rounded-xl hover:bg-slate-100 cursor-pointer"
                >
                  Copy Text
                </button>
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 font-bold bg-[#335DFF] text-white rounded-xl cursor-pointer"
                >
                  <Printer size={14} /> Print / PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: EMPLOYEE */}
      {showEmpModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#0F172A] text-white flex items-center justify-between">
              <h3 className="font-bold">{editingEmp ? 'Edit Employee' : 'Add Employee'}</h3>
              <button onClick={() => setShowEmpModal(false)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveEmployee} className="p-5 space-y-3 text-xs">
              <input
                required
                value={empForm.name}
                onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
                placeholder="Full name"
                className="w-full px-3 py-2 border rounded-xl"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={empForm.role}
                  onChange={(e) => setEmpForm({ ...empForm, role: e.target.value })}
                  className="px-3 py-2 border rounded-xl bg-white"
                >
                  {EMPLOYEE_ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <input
                  value={empForm.phone}
                  onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
                  placeholder="Phone"
                  className="px-3 py-2 border rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={empForm.payRate}
                  onChange={(e) => setEmpForm({ ...empForm, payRate: e.target.value })}
                  placeholder="Pay rate (e.g. $35/hr)"
                  className="px-3 py-2 border rounded-xl"
                />
                <select
                  value={empForm.paySchedule}
                  onChange={(e) => setEmpForm({ ...empForm, paySchedule: e.target.value })}
                  className="px-3 py-2 border rounded-xl bg-white"
                >
                  {PAY_SCHEDULES.map((ps) => (
                    <option key={ps} value={ps}>{ps}</option>
                  ))}
                </select>
              </div>
              <input
                value={empForm.company}
                onChange={(e) => setEmpForm({ ...empForm, company: e.target.value })}
                placeholder="Company"
                className="w-full px-3 py-2 border rounded-xl"
              />
              <input
                value={empForm.experience}
                onChange={(e) => setEmpForm({ ...empForm, experience: e.target.value })}
                placeholder="Experience / Notes"
                className="w-full px-3 py-2 border rounded-xl"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowEmpModal(false)} className="px-4 py-2 font-bold text-slate-600 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 font-bold bg-[#335DFF] text-white rounded-xl cursor-pointer">
                  {editingEmp ? 'Save Changes' : 'Add Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-[70] bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 print:hidden">
          <CheckCircle2 size={14} className="text-emerald-400" /> {toast.msg}
        </div>
      )}

      {/* MODAL: NEW JOB SITE */}
      {showProjectModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#0F172A] text-white flex items-center justify-between">
              <h3 className="font-bold">New Job Site</h3>
              <button onClick={() => setShowProjectModal(false)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newProjectForm.name.trim()) return;
                const proj = {
                  id: genId('proj'),
                  name: newProjectForm.name.trim(),
                  address: newProjectForm.address.trim(),
                  createdAt: new Date().toISOString(),
                };
                setProjects((prev) => [proj, ...prev]);
                setSelectedProjectId(proj.id);
                setNewProjectForm({ name: '', address: '' });
                setShowProjectModal(false);
                showToast('Job site created!');
              }}
              className="p-5 space-y-3 text-xs"
            >
              <div>
                <label className="block font-bold text-slate-600 mb-1">Job Site Name</label>
                <input
                  required
                  value={newProjectForm.name}
                  onChange={(e) => setNewProjectForm({ ...newProjectForm, name: e.target.value })}
                  placeholder="e.g. Pickering Corporate Centre — Building B"
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Address (optional)</label>
                <input
                  value={newProjectForm.address}
                  onChange={(e) => setNewProjectForm({ ...newProjectForm, address: e.target.value })}
                  placeholder="e.g. 1030 Salk Rd, Pickering, ON"
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowProjectModal(false)} className="px-4 py-2 font-bold text-slate-600 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 font-bold bg-[#335DFF] text-white rounded-xl cursor-pointer">
                  Create Job Site
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NEW / EDIT TASK */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-3">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#0F172A] text-white flex items-center justify-between">
              <h3 className="font-bold">{editingTask ? 'Edit Task' : 'New Task'}</h3>
              <button onClick={() => setShowTaskModal(false)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!taskForm.title.trim()) return;
                if (editingTask) {
                  setTasks((prev) =>
                    prev.map((t) => (t.id === editingTask.id ? { ...t, ...taskForm, title: taskForm.title.trim() } : t))
                  );
                  showToast('Task updated!');
                } else {
                  const newTask = {
                    id: genId('t'),
                    projectId: selectedProjectId,
                    ...taskForm,
                    title: taskForm.title.trim(),
                    photos: [],
                    createdAt: new Date().toISOString(),
                  };
                  setTasks((prev) => [newTask, ...prev]);
                  if (pendingPinLinkId) {
                    setPins((prev) =>
                      prev.map((p) =>
                        p.id === pendingPinLinkId
                          ? { ...p, linkedTaskIds: [...(p.linkedTaskIds || []), newTask.id] }
                          : p
                      )
                    );
                    setPendingPinLinkId(null);
                  }
                  showToast('Task created!');
                }
                setShowTaskModal(false);
              }}
              className="p-5 space-y-3 text-xs"
            >
              <input
                required
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                placeholder="Task title (e.g. Hang 5/8&quot; Type X drywall)"
                className="w-full px-3 py-2 border rounded-xl font-bold"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={taskForm.stage}
                  onChange={(e) => setTaskForm({ ...taskForm, stage: e.target.value })}
                  className="px-3 py-2 border rounded-xl bg-white"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={taskForm.status}
                  onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })}
                  className="px-3 py-2 border rounded-xl bg-white"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <input
                value={taskForm.area}
                onChange={(e) => setTaskForm({ ...taskForm, area: e.target.value })}
                placeholder="Location / Floor / Room"
                className="w-full px-3 py-2 border rounded-xl"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={taskForm.assignee}
                  onChange={(e) => setTaskForm({ ...taskForm, assignee: e.target.value })}
                  className="px-3 py-2 border rounded-xl bg-white"
                >
                  <option value="">Unassigned</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.name}>{emp.name}</option>
                  ))}
                </select>
                <input
                  type="date"
                  value={taskForm.dueDate}
                  onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                  className="px-3 py-2 border rounded-xl"
                />
              </div>
              <textarea
                rows={2}
                value={taskForm.notes}
                onChange={(e) => setTaskForm({ ...taskForm, notes: e.target.value })}
                placeholder="Notes..."
                className="w-full px-3 py-2 border rounded-xl"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowTaskModal(false)} className="px-4 py-2 font-bold text-slate-600 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 font-bold bg-[#335DFF] text-white rounded-xl cursor-pointer">
                  {editingTask ? 'Save Changes' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD MATERIAL */}
      {showAddMatModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-3">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#0F172A] text-white flex items-center justify-between">
              <h3 className="font-bold">Add Material</h3>
              <button onClick={() => setShowAddMatModal(false)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!addMatForm.type.trim()) return;
                const newMat = {
                  id: genId('inv'),
                  projectId: selectedProjectId,
                  type: addMatForm.type.trim(),
                  size: addMatForm.size.trim(),
                  quantity: addMatForm.quantity.trim() || '1 pcs',
                  location: addMatForm.location.trim(),
                  status: addMatForm.status || 'to_order',
                  createdAt: new Date().toISOString(),
                };
                setInventory((prev) => [newMat, ...prev]);
                logMaterialAction(`Added (${newMat.status})`, newMat);
                if (pendingPinLinkId) {
                  setPins((prev) =>
                    prev.map((p) =>
                      p.id === pendingPinLinkId
                        ? { ...p, linkedMaterialIds: [...(p.linkedMaterialIds || []), newMat.id] }
                        : p
                    )
                  );
                  setPendingPinLinkId(null);
                }
                setShowAddMatModal(false);
                showToast('Material added!');
              }}
              className="p-5 space-y-3 text-xs"
            >
              <input
                required
                value={addMatForm.type}
                onChange={(e) => setAddMatForm({ ...addMatForm, type: e.target.value })}
                placeholder="Material type (e.g. Drywall - 5/8 Type X)"
                className="w-full px-3 py-2 border rounded-xl font-bold"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={addMatForm.size}
                  onChange={(e) => setAddMatForm({ ...addMatForm, size: e.target.value })}
                  placeholder="Size (e.g. 10', 8')"
                  className="px-3 py-2 border rounded-xl"
                />
                <input
                  value={addMatForm.quantity}
                  onChange={(e) => setAddMatForm({ ...addMatForm, quantity: e.target.value })}
                  placeholder="Quantity (e.g. 10 sheets)"
                  className="px-3 py-2 border rounded-xl font-bold"
                />
              </div>
              <input
                value={addMatForm.location}
                onChange={(e) => setAddMatForm({ ...addMatForm, location: e.target.value })}
                placeholder="Location / Floor / Room"
                className="w-full px-3 py-2 border rounded-xl"
              />
              <select
                value={addMatForm.status}
                onChange={(e) => setAddMatForm({ ...addMatForm, status: e.target.value })}
                className="w-full px-3 py-2 border rounded-xl bg-white"
              >
                <option value="to_order">To Order</option>
                <option value="ordered">Ordered</option>
                <option value="onsite">On Jobsite</option>
                <option value="leftover">Leftover</option>
                <option value="shack">Shack Storage</option>
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddMatModal(false)} className="px-4 py-2 font-bold text-slate-600 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 font-bold bg-[#335DFF] text-white rounded-xl cursor-pointer">
                  Add Material
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT TOOL */}
      {showToolModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] flex items-center justify-center p-3">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-[#0F172A] text-white flex items-center justify-between">
              <h3 className="font-bold">{editingTool ? 'Edit Tool' : 'Add Tool'}</h3>
              <button onClick={() => setShowToolModal(false)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!toolForm.name.trim()) return;
                if (editingTool) {
                  setTools((prev) =>
                    prev.map((x) => (x.id === editingTool.id ? { ...x, ...toolForm, name: toolForm.name.trim() } : x))
                  );
                  showToast('Tool updated!');
                } else {
                  const newTool = {
                    id: genId('tool'),
                    projectId: selectedProjectId,
                    ...toolForm,
                    name: toolForm.name.trim(),
                    createdAt: new Date().toISOString(),
                  };
                  setTools((prev) => [newTool, ...prev]);
                  if (pendingPinLinkId) {
                    setPins((prev) =>
                      prev.map((p) =>
                        p.id === pendingPinLinkId
                          ? { ...p, linkedToolIds: [...(p.linkedToolIds || []), newTool.id] }
                          : p
                      )
                    );
                    setPendingPinLinkId(null);
                  }
                  showToast('Tool added!');
                }
                setShowToolModal(false);
              }}
              className="p-5 space-y-3 text-xs"
            >
              <input
                required
                value={toolForm.name}
                onChange={(e) => setToolForm({ ...toolForm, name: e.target.value })}
                placeholder="Tool name (e.g. Drywall Screwgun)"
                className="w-full px-3 py-2 border rounded-xl font-bold"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={toolForm.brand}
                  onChange={(e) => setToolForm({ ...toolForm, brand: e.target.value })}
                  placeholder="Brand (e.g. DeWalt)"
                  className="px-3 py-2 border rounded-xl"
                />
                <input
                  value={toolForm.serial}
                  onChange={(e) => setToolForm({ ...toolForm, serial: e.target.value })}
                  placeholder="Serial #"
                  className="px-3 py-2 border rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={toolForm.locationType}
                  onChange={(e) => setToolForm({ ...toolForm, locationType: e.target.value })}
                  className="px-3 py-2 border rounded-xl bg-white"
                >
                  <option value="shack">In Shack</option>
                  <option value="employee">With Employee</option>
                </select>
                {toolForm.locationType === 'employee' && (
                  <select
                    value={toolForm.assignee}
                    onChange={(e) => setToolForm({ ...toolForm, assignee: e.target.value })}
                    className="px-3 py-2 border rounded-xl bg-white"
                  >
                    <option value="">Select Employee...</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.name}>{emp.name}</option>
                    ))}
                  </select>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowToolModal(false)} className="px-4 py-2 font-bold text-slate-600 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 font-bold bg-[#335DFF] text-white rounded-xl cursor-pointer">
                  {editingTool ? 'Save Changes' : 'Add Tool'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
