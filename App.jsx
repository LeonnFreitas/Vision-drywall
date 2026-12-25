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
      floor: 'L15 Unit 1504',
      issue: 'Missing in-wall backing for washroom grab bars / TV',
      owner: 'Framing Trade',
      targetDate: '',
      status: 'RFI Sent',
    },
  ],
};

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

  // Modals & Forms
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [newProjectForm, setNewProjectForm] = useState({ name: '', address: '' });

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [detailTaskId, setDetailTaskId] = useState(null);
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
  // ACTION HANDLERS (PROJECTS, TASKS, MATERIALS, TOOLS, TIMESHEET, EMPLOYEES, PO)
  // ============================================================================
  const handleCreateProject = (e) => {
    e.preventDefault();
    const name = newProjectForm.name.trim();
    if (!name) return;
    const newProj = {
      id: genId('proj'),
      name,
      address: newProjectForm.address.trim(),
      createdAt: new Date().toISOString(),
    };
    setProjects((prev) => [...prev, newProj]);
    setSelectedProjectId(newProj.id);
    setNewProjectForm({ name: '', address: '' });
    setShowProjectModal(false);
    showToast(`Job site "${name}" created!`);
  };

  const openNewTask = (defaultStatus = 'Ready to Start') => {
    setEditingTask(null);
    setTaskMatInput({ type: '', size: '', quantity: '1 pcs' });
    setTaskForm({
      title: '',
      stage: categories[0] || 'Drywall',
      area: '',
      status: defaultStatus,
      priority: 'Medium',
      assignee: '',
      dueDate: '',
      notes: '',
      materials: [],
      leftoverMaterials: [],
    });
    setShowTaskModal(true);
  };

  const openEditTask = (task) => {
    setEditingTask(task);
    setTaskMatInput({ type: '', size: '', quantity: '1 pcs' });
    setTaskForm({
      title: task.title || '',
      stage: task.stage || categories[0] || 'Drywall',
      area: task.area || '',
      status: task.status || 'Ready to Start',
      priority: task.priority || 'Medium',
      assignee: task.assignee || '',
      dueDate: task.dueDate || '',
      notes: task.notes || '',
      materials: Array.isArray(task.materials) ? [...task.materials] : [],
      leftoverMaterials: Array.isArray(task.leftoverMaterials) ? [...task.leftoverMaterials] : [],
    });
    setShowTaskModal(true);
  };

  const handleAddMatToTaskForm = () => {
    const type = taskMatInput.type.trim();
    if (!type) return;
    const isCompleted = taskForm.status === 'Completed';
    const field = isCompleted ? 'leftoverMaterials' : 'materials';
    const newItem = {
      id: genId('tm'),
      type,
      size: taskMatInput.size.trim(),
      quantity: taskMatInput.quantity.trim() || '1 pcs',
    };
    setTaskForm((prev) => ({ ...prev, [field]: [...(prev[field] || []), newItem] }));
    setTaskMatInput({ type: '', size: '', quantity: '1 pcs' });
  };

  const handleSaveTask = (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    const isCompleted = taskForm.status === 'Completed';
    let mats = [...(taskForm.materials || [])];
    let leftovers = [...(taskForm.leftoverMaterials || [])];

    // Auto-include material typed in the input even if user forgot to click '+'
    if (taskMatInput.type.trim()) {
      const autoMat = {
        id: genId('tm'),
        type: taskMatInput.type.trim(),
        size: taskMatInput.size.trim(),
        quantity: taskMatInput.quantity.trim() || '1 pcs',
      };
      if (isCompleted) leftovers.push(autoMat);
      else mats.push(autoMat);
    }

    const taskId = editingTask ? editingTask.id : genId('t');
    const savedTask = {
      ...(editingTask || { id: taskId, createdAt: new Date().toISOString() }),
      ...taskForm,
      projectId: selectedProjectId,
      title: taskForm.title.trim(),
      materials: mats,
      leftoverMaterials: leftovers,
    };

    if (editingTask) {
      setTasks((prev) => prev.map((t) => (t.id === taskId ? savedTask : t)));
    } else {
      setTasks((prev) => [savedTask, ...prev]);
    }

    // Sync task materials into Materials -> To Order (or Leftover if Completed)
    const targetStatus = isCompleted ? 'leftover' : 'to_order';
    const syncList = isCompleted ? leftovers : mats;
    if (syncList.length > 0) {
      setInventory((prev) => {
        const next = [...prev];
        syncList.forEach((m) => {
          const exists = next.some(
            (inv) =>
              inv.taskId === taskId &&
              inv.status === targetStatus &&
              normalizeKey(inv.type) === normalizeKey(m.type) &&
              normalizeKey(inv.size) === normalizeKey(m.size)
          );
          if (!exists) {
            const newInv = {
              id: genId('inv'),
              projectId: selectedProjectId,
              type: m.type,
              size: m.size || '',
              quantity: m.quantity || '1 pcs',
              location: savedTask.area || '',
              status: targetStatus,
              taskId,
              taskTitle: savedTask.title,
              createdAt: new Date().toISOString(),
            };
            next.unshift(newInv);
            logMaterialAction(
              targetStatus === 'leftover' ? 'Task Leftover Added' : 'Added to To Order (Task)',
              newInv
            );
          }
        });
        return next;
      });
    }

    setTaskMatInput({ type: '', size: '', quantity: '1 pcs' });
    setShowTaskModal(false);
    showToast(editingTask ? 'Task updated!' : 'Task created!');
  };

  const handleSaveManualMaterial = (e) => {
    e.preventDefault();
    if (!addMatForm.type.trim()) return;
    const newInv = {
      id: genId('inv'),
      projectId: selectedProjectId,
      type: addMatForm.type.trim(),
      size: addMatForm.size.trim(),
      quantity: addMatForm.quantity.trim() || '1 pcs',
      location: addMatForm.location.trim() || (addMatForm.status === 'shack' ? 'Shack' : ''),
      status: addMatForm.status || 'to_order',
      createdAt: new Date().toISOString(),
    };
    setInventory((prev) => [newInv, ...prev]);
    logMaterialAction(`Added (${newInv.status})`, newInv);
    setShowAddMatModal(false);
    showToast(`Material added to ${newInv.status.replace('_', ' ')}!`);
  };

  const handleAdjustInventoryQty = (item, delta) => {
    const newQty = adjustQtyString(item.quantity, delta);
    setInventory((prev) => prev.map((m) => (m.id === item.id ? { ...m, quantity: newQty } : m)));
    logMaterialAction(delta > 0 ? 'Qty +' : 'Qty -', { ...item, quantity: newQty }, newQty);
  };

  const handleMoveInventory = (item, nextStatus, extra = {}) => {
    setInventory((prev) =>
      prev.map((m) => (m.id === item.id ? { ...m, status: nextStatus, ...extra } : m))
    );
    logMaterialAction(`Moved → ${nextStatus}`, { ...item, ...extra });
    showToast(`Moved to ${nextStatus.replace('_', ' ')}`);
  };

  const handleUpdateInventoryLocation = (item, newLocation) => {
    setInventory((prev) =>
      prev.map((m) => (m.id === item.id ? { ...m, location: newLocation } : m))
    );
  };

  const openNewEmployee = () => {
    setEditingEmp(null);
    setEmpForm({
      name: '',
      role: 'Boardman',
      phone: '',
      company: '',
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
        prev.map((emp) => (emp.id === editingEmp.id ? { ...emp, ...empForm, name: empForm.name.trim() } : emp))
      );
      showToast('Employee updated!');
    } else {
      setEmployees((prev) => [{ id: genId('emp'), ...empForm, name: empForm.name.trim() }, ...prev]);
      showToast('Employee added!');
    }
    setShowEmpModal(false);
  };

  const openNewTool = (defaultLoc = 'shack') => {
    setEditingTool(null);
    setToolForm({
      name: '',
      brand: '',
      serial: '',
      hasBattery: false,
      batteryCount: 1,
      locationType: defaultLoc,
      assignee: defaultLoc === 'employee' ? employees[0]?.name || '' : '',
    });
    setShowToolModal(true);
  };

  const openEditTool = (tool) => {
    setEditingTool(tool);
    setToolForm({
      name: tool.name || '',
      brand: tool.brand || '',
      serial: tool.serial || '',
      hasBattery: !!tool.hasBattery,
      batteryCount: tool.batteryCount || 1,
      locationType: tool.locationType || 'shack',
      assignee: tool.assignee || '',
    });
    setShowToolModal(true);
  };

  const handleSaveTool = (e) => {
    e.preventDefault();
    if (!toolForm.name.trim()) return;
    const saved = {
      ...(editingTool || { id: genId('tool'), createdAt: new Date().toISOString() }),
      ...toolForm,
      projectId: selectedProjectId,
      name: toolForm.name.trim(),
      batteryCount: toolForm.hasBattery ? Number(toolForm.batteryCount) || 1 : 0,
      assignee: toolForm.locationType === 'employee' ? toolForm.assignee : '',
    };
    if (editingTool) {
      setTools((prev) => prev.map((t) => (t.id === editingTool.id ? saved : t)));
      showToast('Tool updated!');
    } else {
      setTools((prev) => [saved, ...prev]);
      showToast('Tool added!');
    }
    setShowToolModal(false);
  };

  const handleAssignTool = (toolId, locationType, assignee = '') => {
    setTools((prev) =>
      prev.map((t) =>
        t.id === toolId ? { ...t, locationType, assignee: locationType === 'employee' ? assignee : '' } : t
      )
    );
    showToast(locationType === 'shack' ? 'Returned to Shack' : `Assigned to ${assignee}`);
  };

  // TIMESHEET HANDLERS
  const openNewTimesheet = () => {
    setEditingTs(null);
    setTsForm({
      employeeName: employees[0]?.name || '',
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
  };

  const openEditTimesheet = (ts) => {
    setEditingTs(ts);
    setTsForm({
      employeeName: ts.employeeName || '',
      date: ts.date || new Date().toISOString().slice(0, 10),
      period: ts.period || '',
      workDescription: ts.workDescription || '',
      billingMode: ts.billingMode || 'sqft',
      quantity: String(ts.quantity ?? ''),
      rate: String(ts.rate ?? ''),
      status: ts.status || 'Pending',
      notes: ts.notes || '',
    });
    setShowTsModal(true);
  };

  const handleSaveTimesheet = (e) => {
    e.preventDefault();
    if (!tsForm.employeeName) return;
    const qty = parseFloat(tsForm.quantity) || 0;
    const rate = parseFloat(tsForm.rate) || 0;
    const total = Math.round(qty * rate * 100) / 100;
    const entry = {
      ...(editingTs || { id: genId('ts'), createdAt: new Date().toISOString() }),
      ...tsForm,
      projectId: selectedProjectId,
      quantity: qty,
      rate,
      total,
    };
    if (editingTs) {
      setTimesheets((prev) => prev.map((x) => (x.id === editingTs.id ? entry : x)));
      showToast('Timesheet entry updated!');
    } else {
      setTimesheets((prev) => [entry, ...prev]);
      showToast('Timesheet entry saved!');
    }
    setShowTsModal(false);
  };

  const handleToggleTsStatus = (ts) => {
    const next = ts.status === 'Paid' ? 'Pending' : 'Paid';
    setTimesheets((prev) => prev.map((x) => (x.id === ts.id ? { ...x, status: next } : x)));
    showToast(`Marked as ${next}`);
  };

  const buildReceiptText = (ts) => {
    const modeLabel = ts.billingMode === 'sqft' ? 'sq ft' : 'hrs';
    return [
      'VISION DRYWALL — PAYMENT RECEIPT',
      `Job Site: ${currentProject?.name || ''}${currentProject?.address ? ` (${currentProject.address})` : ''}`,
      `Employee: ${ts.employeeName}`,
      `Date: ${ts.date}${ts.period ? ` | Period: ${ts.period}` : ''}`,
      `Work: ${ts.workDescription || '—'}`,
      `Calculation: ${ts.quantity} ${modeLabel} × $${Number(ts.rate).toFixed(2)}`,
      `TOTAL: $${Number(ts.total).toFixed(2)}`,
      `Status: ${ts.status}`,
      ts.notes ? `Notes: ${ts.notes}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  };

  const handlePrintReceipt = (ts) => {
    const modeLabel = ts.billingMode === 'sqft' ? 'sq ft' : 'hrs';
    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Receipt — ${ts.employeeName}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 32px; font-size: 13px; }
    .box { max-width: 520px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; }
    h1 { margin: 0 0 4px; font-size: 20px; color: #0f172a; }
    .sub { color: #64748b; font-size: 12px; margin-bottom: 18px; }
    .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid #f1f5f9; }
    .total { display: flex; justify-content: space-between; margin-top: 16px; padding: 12px 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 18px; font-weight: 800; }
  </style>
</head>
<body>
  <div class="box">
    <h1>VISION DRYWALL — PAYMENT RECEIPT</h1>
    <div class="sub">${currentProject?.name || ''}${currentProject?.address ? ` • ${currentProject.address}` : ''}</div>
    <div class="row"><span>Employee</span><strong>${ts.employeeName}</strong></div>
    <div class="row"><span>Date / Period</span><strong>${ts.date}${ts.period ? ` (${ts.period})` : ''}</strong></div>
    <div class="row"><span>Work</span><strong>${ts.workDescription || '—'}</strong></div>
    <div class="row"><span>Calculation</span><strong>${ts.quantity} ${modeLabel} × $${Number(ts.rate).toFixed(2)}</strong></div>
    <div class="row"><span>Status</span><strong>${ts.status}</strong></div>
    ${ts.notes ? `<div class="row"><span>Notes</span><strong>${ts.notes}</strong></div>` : ''}
    <div class="total"><span>TOTAL</span><span>$${Number(ts.total).toFixed(2)}</span></div>
  </div>
</body>
</html>`;
    const win = window.open('', '_blank', 'width=720,height=640');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      win.focus();
      setTimeout(() => {
        try {
          win.print();
        } catch {
          // ignore
        }
      }, 300);
    } else {
      window.print();
    }
  };

  // SUPPLIER ORDER (PO) HANDLERS
  const openPoModal = () => {
    const poNum = `PO-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 900))}`;
    setPoSelectedIds(toOrderItems.map((m) => m.id));
    setPoForm((prev) => ({
      ...prev,
      poNumber: poNum,
      deliveryAddress: prev.deliveryAddress || currentProject?.address || '',
    }));
    setShowPoModal(true);
  };

  const buildPoText = () => {
    const lines = [
      `SUPPLIER ORDER: ${poForm.poNumber}`,
      `Job Site: ${currentProject?.name || ''}`,
      `Supplier: ${poForm.supplier || '—'} (${poForm.contact || '—'})`,
      `Needed By: ${poForm.deliveryDate || '—'}`,
      `Delivery Address: ${poForm.deliveryAddress || '—'}`,
      '',
      'ITEMS:',
      ...selectedPoItems.map(
        (m, i) => `${i + 1}. ${m.type}${m.size ? ` (${m.size})` : ''} — Qty: ${m.quantity}${m.location ? ` [${m.location}]` : ''}`
      ),
      poForm.notes ? `\nNotes: ${poForm.notes}` : '',
    ];
    return lines.filter((l) => l !== undefined).join('\n');
  };

  const handleConfirmPoToOrdered = () => {
    if (selectedPoItems.length === 0) return;
    const ids = new Set(selectedPoItems.map((m) => m.id));
    setInventory((prev) =>
      prev.map((m) =>
        ids.has(m.id) ? { ...m, status: 'ordered', poNumber: poForm.poNumber } : m
      )
    );
    selectedPoItems.forEach((m) =>
      logMaterialAction(`Ordered (${poForm.poNumber})`, { ...m, poNumber: poForm.poNumber })
    );
    setShowPoModal(false);
    setMatTab('ordered');
    showToast(`${selectedPoItems.length} item(s) moved to Ordered (${poForm.poNumber})!`);
  };

  // ============================================================================
  // RENDER: DASHBOARD / OVERVIEW
  // ============================================================================
  const renderDashboard = () => (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Overview</h1>
          <p className="text-xs text-slate-500">
            {currentProject?.name}
            {currentProject?.address ? ` • ${currentProject.address}` : ''}
          </p>
        </div>
        <button
          onClick={() => openNewTask('Ready to Start')}
          className="inline-flex items-center gap-1.5 bg-[#335DFF] hover:bg-[#254CE6] text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl cursor-pointer"
        >
          <Plus size={18} /> New Task
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Total Tasks</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.total}</p>
        </div>
        <div className="bg-white border border-amber-200 rounded-2xl p-4">
          <p className="text-[11px] font-bold uppercase text-amber-600">Ready to Start</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.ready}</p>
        </div>
        <div className="bg-white border border-blue-200 rounded-2xl p-4">
          <p className="text-[11px] font-bold uppercase text-blue-600">In Progress</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.inProg}</p>
        </div>
        <div className="bg-white border border-emerald-200 rounded-2xl p-4">
          <p className="text-[11px] font-bold uppercase text-emerald-700">Completed ({stats.pct}%)</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.done}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          <h2 className="text-base font-extrabold text-slate-900">Progress by Stage</h2>
          <div className="space-y-2.5">
            {stats.byStage.map((s) => (
              <div key={s.stage} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold">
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

        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900">Quick Alerts</h2>
            <button onClick={() => setActiveTab('materials')} className="text-xs font-bold text-[#335DFF] cursor-pointer">
              Go to Materials →
            </button>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5">
              <span className="font-bold text-amber-800">Materials To Order</span>
              <span className="font-extrabold text-amber-900">{toOrderCount}</span>
            </div>
            <div className="flex items-center justify-between bg-indigo-50 border border-indigo-200 rounded-xl px-3 py-2.5">
              <span className="font-bold text-indigo-800">Tools in Shack</span>
              <span className="font-extrabold text-indigo-900">{tools.filter((t) => t.locationType !== 'employee').length}</span>
            </div>
            <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2.5">
              <span className="font-bold text-emerald-800">Pending Timesheet</span>
              <span className="font-extrabold text-emerald-900">${tsSummary.pendingTotal.toFixed(2)}</span>
            </div>
          </div>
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
          <p className="text-xs text-slate-500">{currentProject?.name} • Manage tasks, crews &amp; material orders</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCatModal(true)}
            className="text-xs font-bold px-3 py-2 rounded-xl border border-slate-300 bg-white cursor-pointer"
          >
            Categories
          </button>
          <button
            onClick={() => openNewTask('Ready to Start')}
            className="inline-flex items-center gap-1.5 bg-[#335DFF] hover:bg-[#254CE6] text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl cursor-pointer"
          >
            <Plus size={18} /> New Task
          </button>
        </div>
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
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="inline-flex bg-slate-100 p-1 rounded-lg">
          <button
            onClick={() => setTaskViewMode('kanban')}
            className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer ${taskViewMode === 'kanban' ? 'bg-white shadow-sm' : 'text-slate-500'}`}
          >
            <LayoutGrid size={13} /> Board
          </button>
          <button
            onClick={() => setTaskViewMode('list')}
            className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer ${taskViewMode === 'list' ? 'bg-white shadow-sm' : 'text-slate-500'}`}
          >
            <List size={13} /> List
          </button>
        </div>
      </div>

      {taskViewMode === 'kanban' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {STATUSES.map((status) => {
            const meta = STATUS_META[status];
            const colTasks = filteredTasks.filter((t) => t.status === status);
            return (
              <div key={status} className="bg-slate-100/70 border border-slate-200 rounded-2xl p-3 space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${meta.dot}`} />
                    <h3 className="text-xs font-extrabold uppercase text-slate-700">{status}</h3>
                  </div>
                  <span className="text-[11px] font-bold bg-white px-2 py-0.5 rounded-full border">{colTasks.length}</span>
                </div>
                <div className="space-y-2.5">
                  {colTasks.map((t) => (
                    <div key={t.id} className="bg-white border border-slate-200 rounded-xl p-3 space-y-2 shadow-sm">
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                          style={{ backgroundColor: getStageColor(t.stage) }}
                        >
                          {t.stage}
                        </span>
                        <div className="flex gap-1">
                          <button onClick={() => openEditTask(t)} className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer"><Edit3 size={13} /></button>
                          <button onClick={() => setTasks((prev) => prev.filter((x) => x.id !== t.id))} className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"><Trash2 size={13} /></button>
                        </div>
                      </div>
                      <p className="text-sm font-extrabold text-slate-900">{t.title}</p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1">
                        <MapPin size={11} /> {t.area}
                      </p>
                      {t.assignee && <p className="text-[11px] font-semibold text-slate-700">Assigned: {t.assignee}</p>}
                    </div>
                  ))}
                  {colTasks.length === 0 && (
                    <p className="text-xs text-slate-400 text-center py-6">No tasks</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Task</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Assignee</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTasks.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-900">{t.title}</td>
                  <td className="px-4 py-3">{t.stage}</td>
                  <td className="px-4 py-3 text-slate-600">{t.area}</td>
                  <td className="px-4 py-3 font-semibold">{t.status}</td>
                  <td className="px-4 py-3">{t.assignee || '—'}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button onClick={() => openEditTask(t)} className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer"><Edit3 size={13} /></button>
                    <button onClick={() => setTasks((prev) => prev.filter((x) => x.id !== t.id))} className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"><Trash2 size={13} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  // ============================================================================
  // RENDER: MATERIALS (WITH PERMANENT SHACK CARD)
  // ============================================================================
  const renderMaterials = () => {
    const counts = {
      to_order: inventory.filter((m) => m.status === 'to_order').length,
      ordered: inventory.filter((m) => m.status === 'ordered').length,
      on_site: inventory.filter((m) => m.status === 'on_site').length,
      leftover: inventory.filter((m) => m.status === 'leftover').length,
    };
    const shackItems = inventory.filter((m) => m.status === 'shack');
    const tabs = [
      { id: 'to_order', label: 'To Order', activeCls: 'bg-amber-500 text-white' },
      { id: 'ordered', label: 'Ordered', activeCls: 'bg-blue-600 text-white' },
      { id: 'on_site', label: 'On Jobsite', activeCls: 'bg-emerald-600 text-white' },
      { id: 'leftover', label: 'Leftover', activeCls: 'bg-slate-800 text-white' },
    ];

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Materials</h1>
            <p className="text-xs text-slate-500">{currentProject?.name} • To Order → Ordered → On Jobsite → Leftover &amp; Shack</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={openPoModal}
              className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm px-3.5 py-2.5 rounded-xl cursor-pointer"
            >
              <Printer size={16} /> Create Supplier Order (PO)
            </button>
            <button
              onClick={() => {
                setAddMatForm({ type: '', size: '', quantity: '1 pcs', location: '', status: matTab });
                setShowAddMatModal(true);
              }}
              className="inline-flex items-center gap-1.5 bg-[#335DFF] hover:bg-[#254CE6] text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl cursor-pointer"
            >
              <Plus size={18} /> Add Material
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setMatTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold border cursor-pointer transition ${
                matTab === t.id ? `${t.activeCls} border-transparent shadow-sm` : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {t.label} ({counts[t.id]})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl p-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={matSearch}
              onChange={(e) => setMatSearch(e.target.value)}
              placeholder="Search material, size, location or PO..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
            />
          </div>
          <div className="inline-flex bg-slate-100 p-1 rounded-lg">
            <button onClick={() => setMatViewMode('cards')} className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer ${matViewMode === 'cards' ? 'bg-white shadow-sm' : 'text-slate-500'}`}><LayoutGrid size={13} /> Cards</button>
            <button onClick={() => setMatViewMode('list')} className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer ${matViewMode === 'list' ? 'bg-white shadow-sm' : 'text-slate-500'}`}><List size={13} /> List</button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
          {/* Active Materials List */}
          <div className="xl:col-span-2 space-y-3">
            {groupedInventory.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
                No materials in this tab yet.
              </div>
            ) : matViewMode === 'cards' ? (
              groupedInventory.map((grp) => (
                <div key={grp.key} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                  <h3 className="text-sm font-extrabold text-slate-900">{grp.type}</h3>
                  <div className="space-y-2">
                    {grp.items.map((item) => (
                      <div key={item.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              {item.size && <span className="font-bold text-slate-700">Size: {item.size}</span>}
                              {item.poNumber && (
                                <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                                  {item.poNumber}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1 text-xs text-slate-600">
                              <MapPin size={12} className="text-slate-400 shrink-0" />
                              <input
                                value={item.location || ''}
                                onChange={(e) => handleUpdateInventoryLocation(item, e.target.value)}
                                placeholder="Set location..."
                                className="flex-1 bg-white border border-slate-200 rounded-md px-2 py-0.5 text-xs focus:outline-none"
                              />
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button onClick={() => handleAdjustInventoryQty(item, -1)} className="w-7 h-7 bg-white border rounded-lg flex items-center justify-center cursor-pointer"><Minus size={12} /></button>
                            <span className="text-xs font-extrabold min-w-[64px] text-center">{item.quantity}</span>
                            <button onClick={() => handleAdjustInventoryQty(item, 1)} className="w-7 h-7 bg-white border rounded-lg flex items-center justify-center cursor-pointer"><Plus size={12} /></button>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex flex-wrap gap-1.5">
                            {matTab === 'ordered' && (
                              <button onClick={() => handleMoveInventory(item, 'to_order')} className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 cursor-pointer">← To Order</button>
                            )}
                            {matTab === 'on_site' && (
                              <button onClick={() => handleMoveInventory(item, 'ordered')} className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 cursor-pointer">← Ordered</button>
                            )}
                            {matTab === 'leftover' && (
                              <button onClick={() => handleMoveInventory(item, 'on_site')} className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 cursor-pointer">← On Jobsite</button>
                            )}
                            {matTab === 'to_order' && (
                              <button onClick={() => handleMoveInventory(item, 'ordered')} className="text-[11px] font-bold px-3 py-1 rounded-lg bg-[#335DFF] text-white cursor-pointer">✓ Mark Ordered</button>
                            )}
                            {matTab === 'ordered' && (
                              <button onClick={() => handleMoveInventory(item, 'on_site')} className="text-[11px] font-bold px-3 py-1 rounded-lg bg-emerald-600 text-white cursor-pointer">→ On Jobsite</button>
                            )}
                            {matTab === 'on_site' && (
                              <button onClick={() => handleMoveInventory(item, 'leftover')} className="text-[11px] font-bold px-3 py-1 rounded-lg bg-slate-800 text-white cursor-pointer">→ Leftover</button>
                            )}
                            {(matTab === 'on_site' || matTab === 'leftover') && (
                              <button onClick={() => handleMoveInventory(item, 'shack', { location: 'Shack' })} className="text-[11px] font-bold px-3 py-1 rounded-lg bg-indigo-600 text-white cursor-pointer">→ Shack</button>
                            )}
                          </div>
                          <button onClick={() => setInventory((prev) => prev.filter((x) => x.id !== item.id))} className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"><Trash2 size={14} /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b text-slate-500 uppercase">
                    <tr>
                      <th className="px-3 py-2.5">Material</th>
                      <th className="px-3 py-2.5">Size</th>
                      <th className="px-3 py-2.5">Location</th>
                      <th className="px-3 py-2.5">Qty</th>
                      <th className="px-3 py-2.5 text-right">Move</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {groupedInventory.flatMap((g) => g.items).map((item) => (
                      <tr key={item.id}>
                        <td className="px-3 py-2.5 font-bold">{item.type}</td>
                        <td className="px-3 py-2.5">{item.size || '—'}</td>
                        <td className="px-3 py-2.5">
                          <input
                            value={item.location || ''}
                            onChange={(e) => handleUpdateInventoryLocation(item, e.target.value)}
                            className="w-36 bg-slate-50 border border-slate-200 rounded px-2 py-0.5 text-xs"
                          />
                        </td>
                        <td className="px-3 py-2.5 font-bold whitespace-nowrap">{item.quantity}</td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-1">
                          {(matTab === 'on_site' || matTab === 'leftover') && (
                            <button onClick={() => handleMoveInventory(item, 'shack', { location: 'Shack' })} className="text-[10px] font-bold px-2 py-1 rounded bg-indigo-600 text-white cursor-pointer">→ Shack</button>
                          )}
                          <button onClick={() => setInventory((prev) => prev.filter((x) => x.id !== item.id))} className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"><Trash2 size={13} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Permanent Shack Card */}
          <div className="bg-white border-2 border-indigo-200 rounded-2xl p-4 space-y-3 xl:sticky xl:top-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div>
                <h2 className="text-base font-extrabold text-indigo-900">Shack Storage</h2>
                <p className="text-[11px] text-slate-500">{shackItems.length} item(s) stored in Shack</p>
              </div>
              <button
                onClick={() => {
                  setAddMatForm({ type: '', size: '', quantity: '1 pcs', location: 'Shack', status: 'shack' });
                  setShowAddMatModal(true);
                }}
                className="inline-flex items-center gap-1 bg-indigo-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer"
              >
                <Plus size={13} /> Add
              </button>
            </div>
            {shackItems.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                Shack is empty. Add materials here or send items from <b>On Jobsite</b> / <b>Leftover</b>.
              </p>
            ) : (
              <div className="space-y-2 max-h-[60vh] overflow-y-auto">
                {shackItems.map((item) => (
                  <div key={item.id} className="bg-indigo-50/50 border border-indigo-100 rounded-xl p-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">{item.type}</p>
                        {item.size && <p className="text-[10px] text-slate-600">Size: {item.size}</p>}
                      </div>
                      <span className="text-xs font-extrabold text-indigo-800 whitespace-nowrap">{item.quantity}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        onClick={() => handleMoveInventory(item, 'on_site')}
                        className="text-[10px] font-bold px-2 py-1 rounded bg-white border border-slate-300 text-slate-700 cursor-pointer"
                      >
                        ← On Jobsite
                      </button>
                      <button
                        onClick={() => setInventory((prev) => prev.filter((x) => x.id !== item.id))}
                        className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // ============================================================================
  // RENDER: TOOLS CONTROL (SHACK & WITH EMPLOYEES)
  // ============================================================================
  const renderTools = () => {
    const q = toolSearch.trim().toLowerCase();
    const filtered = tools.filter(
      (t) => !q || `${t.name || ''} ${t.brand || ''} ${t.serial || ''} ${t.assignee || ''}`.toLowerCase().includes(q)
    );
    const shackTools = filtered.filter((t) => t.locationType !== 'employee');
    const empTools = filtered.filter((t) => t.locationType === 'employee');

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Tools Control</h1>
            <p className="text-xs text-slate-500">{currentProject?.name} • Track tools in Shack &amp; assigned to employees</p>
          </div>
          <button
            onClick={() => openNewTool('shack')}
            className="inline-flex items-center gap-1.5 bg-[#335DFF] hover:bg-[#254CE6] text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl cursor-pointer"
          >
            <Plus size={18} /> Add Tool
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
          {/* Card 1: Shack */}
          <div className="bg-white border border-indigo-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-base font-extrabold text-indigo-900">Tools in Shack ({shackTools.length})</h2>
              <button onClick={() => openNewTool('shack')} className="text-xs font-bold text-indigo-600 cursor-pointer">+ Add to Shack</button>
            </div>
            {shackTools.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">No tools currently in Shack.</p>
            ) : (
              <div className="space-y-2">
                {shackTools.map((tool) => (
                  <div key={tool.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-slate-900">{tool.name}</p>
                        <p className="text-[11px] text-slate-600">{tool.brand || 'No brand'} {tool.serial ? `• S/N: ${tool.serial}` : ''}</p>
                        {tool.hasBattery && (
                          <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">
                            <BatteryCharging size={11} /> {tool.batteryCount} battery(ies)
                          </span>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => openEditTool(tool)} className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer"><Edit3 size={13} /></button>
                        <button onClick={() => setTools((prev) => prev.filter((x) => x.id !== tool.id))} className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"><Trash2 size={13} /></button>
                      </div>
                    </div>
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) handleAssignTool(tool.id, 'employee', e.target.value);
                      }}
                      className="w-full text-[11px] font-bold bg-white border border-slate-300 rounded-lg px-2 py-1"
                    >
                      <option value="">Assign to employee...</option>
                      {employees.map((emp) => (
                        <option key={emp.id} value={emp.name}>{emp.name} ({emp.role})</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Card 2: With Employees */}
          <div className="bg-white border border-emerald-200 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h2 className="text-base font-extrabold text-emerald-900">With Employees ({empTools.length})</h2>
              <button onClick={() => openNewTool('employee')} className="text-xs font-bold text-emerald-700 cursor-pointer">+ Assign Tool</button>
            </div>
            {empTools.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">No tools currently assigned to employees.</p>
            ) : (
              <div className="space-y-2">
                {empTools.map((tool) => (
                  <div key={tool.id} className="bg-emerald-50/40 border border-emerald-100 rounded-xl p-3 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-slate-900">{tool.name}</p>
                        <p className="text-[11px] font-bold text-emerald-800">With: {tool.assignee}</p>
                        <p className="text-[11px] text-slate-600">{tool.brand || 'No brand'} {tool.serial ? `• S/N: ${tool.serial}` : ''}</p>
                        {tool.hasBattery && (
                          <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">
                            <BatteryCharging size={11} /> {tool.batteryCount} battery(ies)
                          </span>
                        )}
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => openEditTool(tool)} className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer"><Edit3 size={13} /></button>
                        <button onClick={() => setTools((prev) => prev.filter((x) => x.id !== tool.id))} className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"><Trash2 size={13} /></button>
                      </div>
                    </div>
                    <button
                      onClick={() => handleAssignTool(tool.id, 'shack')}
                      className="text-[11px] font-bold px-3 py-1 rounded-lg bg-indigo-600 text-white cursor-pointer"
                    >
                      → Return to Shack
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // ============================================================================
  // RENDER: TIMESHEET & PAYMENT RECEIPTS
  // ============================================================================
  const filteredTimesheets = useMemo(() => {
    const q = tsSearch.trim().toLowerCase();
    return timesheets.filter((ts) => {
      if (tsStatusFilter !== 'All' && ts.status !== tsStatusFilter) return false;
      if (
        q &&
        !`${ts.employeeName || ''} ${ts.workDescription || ''} ${ts.period || ''} ${ts.date || ''}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [timesheets, tsSearch, tsStatusFilter]);

  const tsSummary = useMemo(() => {
    const pendingTotal = timesheets
      .filter((t) => t.status !== 'Paid')
      .reduce((s, t) => s + (Number(t.total) || 0), 0);
    const paidTotal = timesheets
      .filter((t) => t.status === 'Paid')
      .reduce((s, t) => s + (Number(t.total) || 0), 0);
    const totalSqFt = timesheets
      .filter((t) => t.billingMode === 'sqft')
      .reduce((s, t) => s + (Number(t.quantity) || 0), 0);
    return { pendingTotal, paidTotal, totalSqFt };
  }, [timesheets]);

  const renderTimesheet = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Timesheet</h1>
          <p className="text-xs text-slate-500">
            {currentProject?.name} • Track sq ft or hourly work &amp; generate employee payment receipts
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() =>
              exportCSV(
                `timesheet-${(currentProject?.name || 'site').replace(/\s+/g, '-')}.csv`,
                ['Job Site', 'Employee', 'Date', 'Period', 'Work', 'Mode', 'Qty', 'Rate', 'Total', 'Status'],
                timesheets.map((t) => [
                  currentProject?.name || '',
                  t.employeeName,
                  t.date,
                  t.period || '',
                  t.workDescription,
                  t.billingMode === 'sqft' ? 'Sq Ft' : 'Hourly',
                  t.quantity,
                  t.rate,
                  t.total,
                  t.status,
                ])
              )
            }
            className="inline-flex items-center gap-1.5 bg-white border border-slate-300 text-slate-800 font-bold text-xs sm:text-sm px-3.5 py-2.5 rounded-xl cursor-pointer"
          >
            <Download size={15} /> CSV
          </button>
          <button
            onClick={openNewTimesheet}
            className="inline-flex items-center gap-1.5 bg-[#335DFF] hover:bg-[#254CE6] text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl cursor-pointer"
          >
            <Plus size={18} /> New Entry
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white border border-amber-200 rounded-2xl p-4">
          <p className="text-[11px] font-bold uppercase text-amber-600">Total Pending</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">${tsSummary.pendingTotal.toFixed(2)}</p>
        </div>
        <div className="bg-white border border-emerald-200 rounded-2xl p-4">
          <p className="text-[11px] font-bold uppercase text-emerald-700">Total Paid</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">${tsSummary.paidTotal.toFixed(2)}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-[11px] font-bold uppercase text-slate-500">Total Sq Ft Logged</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{tsSummary.totalSqFt.toLocaleString()} sq ft</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-xl p-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={tsSearch}
            onChange={(e) => setTsSearch(e.target.value)}
            placeholder="Search employee, work or period..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
          />
        </div>
        <select
          value={tsStatusFilter}
          onChange={(e) => setTsStatusFilter(e.target.value)}
          className="text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50"
        >
          <option value="All">All Status</option>
          <option value="Pending">Pending</option>
          <option value="Paid">Paid</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        {filteredTimesheets.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No timesheet entries yet. Click <b>+ New Entry</b> to calculate sq ft or hours and generate a receipt.
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Date / Period</th>
                <th className="px-4 py-3">Work</th>
                <th className="px-4 py-3">Qty × Rate</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTimesheets.map((ts) => (
                <tr key={ts.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-extrabold text-slate-900 whitespace-nowrap">{ts.employeeName}</td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                    {ts.date}
                    {ts.period ? <div className="text-[10px] text-slate-400">{ts.period}</div> : null}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{ts.workDescription}</td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                    {ts.quantity} {ts.billingMode === 'sqft' ? 'sq ft' : 'hrs'} × ${Number(ts.rate).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 font-extrabold text-slate-900 whitespace-nowrap">
                    ${Number(ts.total).toFixed(2)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <button
                      onClick={() => handleToggleTsStatus(ts)}
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border cursor-pointer ${
                        ts.status === 'Paid'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {ts.status}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                    <button
                      onClick={() => setReceiptTs(ts)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold bg-slate-900 text-white px-2.5 py-1 rounded-lg cursor-pointer"
                    >
                      <Receipt size={12} /> Receipt
                    </button>
                    <button onClick={() => openEditTimesheet(ts)} className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer"><Edit3 size={13} /></button>
                    <button onClick={() => setTimesheets((prev) => prev.filter((x) => x.id !== ts.id))} className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"><Trash2 size={13} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );

  // ============================================================================
  // RENDER: JOB PROGRESS
  // ============================================================================
  const cycleFloorCell = (floorId, stageKey) => {
    setJobProgress((prev) => ({
      ...prev,
      floors: prev.floors.map((fl) => {
        if (fl.id !== floorId) return fl;
        const curr = fl.cells[stageKey]?.status || 'NS';
        const nextStatus = JP_STATUS_ORDER[(JP_STATUS_ORDER.indexOf(curr) + 1) % JP_STATUS_ORDER.length];
        return {
          ...fl,
          cells: { ...fl.cells, [stageKey]: { ...fl.cells[stageKey], status: nextStatus } },
        };
      }),
    }));
  };

  const getFloorPct = (fl) => {
    const total = JOB_PROGRESS_STAGES.reduce(
      (sum, st) => sum + (JP_STATUS_META[fl.cells[st.key]?.status || 'NS']?.weight || 0),
      0
    );
    return Math.round((total / JOB_PROGRESS_STAGES.length) * 100);
  };

  const handlePrintJobProgress = () => {
    const m = jobProgress.meta || {};
    const title = m.reportTitle || 'Progress Report';
    const subtitle = m.reportSubtitle || '';
    const esc = (v) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const floorRows = (jobProgress.floors || [])
      .map((fl) => {
        const cells = JOB_PROGRESS_STAGES.map((s) => {
          const c = fl.cells[s.key] || { status: 'NS', note: '' };
          const colors = {
            NS: 'background:#f1f5f9;color:#475569;border-color:#cbd5e1;',
            IP: 'background:#eff6ff;color:#1d4ed8;border-color:#93c5fd;',
            QC: 'background:#fffbeb;color:#b45309;border-color:#fcd34d;',
            C: 'background:#ecfdf5;color:#047857;border-color:#6ee7b7;',
          };
          return `<td><span class="badge" style="${colors[c.status] || colors.NS}">${esc(c.status)}</span>${
            c.note ? `<span class="note">${esc(c.note)}</span>` : ''
          }</td>`;
        }).join('');
        return `<tr>
          <td class="bold">${esc(fl.name)}</td>
          ${cells}
          <td class="right bold">${getFloorPct(fl)}%</td>
          <td>${esc(fl.photoRef || '')}</td>
        </tr>`;
      })
      .join('');

    const blockerRows = (jobProgress.blockers || [])
      .map(
        (b) => `<tr>
          <td class="bold">${esc(b.id)}</td>
          <td>${esc(b.floor)}</td>
          <td>${esc(b.issue)}</td>
          <td>${esc(b.owner)}</td>
          <td>${esc(b.status)}</td>
        </tr>`
      )
      .join('');

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${esc(title)} — ${esc(m.project || currentProject?.name || 'Job Site')}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 24px; font-size: 12px; }
    .header { background: #163462; color: #fff; padding: 18px 20px; border-radius: 10px; margin-bottom: 16px; }
    .header h1 { margin: 0; font-size: 20px; text-transform: uppercase; letter-spacing: 0.5px; }
    .header p { margin: 4px 0 0; font-size: 11px; color: #dbeafe; }
    .header-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 12px; }
    .header-box { background: rgba(255,255,255,0.12); padding: 8px 10px; border-radius: 6px; }
    .header-box .lbl { font-size: 9px; text-transform: uppercase; color: #bfdbfe; font-weight: 700; }
    .header-box .val { font-size: 12px; font-weight: 700; margin-top: 2px; }
    .meta { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin-bottom: 16px; }
    .meta .lbl { font-size: 10px; font-weight: 700; color: #64748b; }
    .meta .val { font-size: 11px; margin-top: 2px; }
    h2 { font-size: 13px; margin: 16px 0 8px; color: #163462; border-bottom: 2px solid #e2e8f0; padding-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    th, td { border: 1px solid #e2e8f0; padding: 6px 8px; text-align: left; font-size: 11px; }
    th { background: #f8fafc; font-weight: 700; color: #334155; }
    .bold { font-weight: 700; }
    .right { text-align: right; }
    .badge { display: inline-block; padding: 2px 6px; border-radius: 4px; font-size: 10px; font-weight: 800; border: 1px solid; }
    .note { display: inline-block; margin-left: 5px; font-size: 10px; color: #475569; }
    .signoff { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 28px; }
    .sig-line { border-top: 1px solid #334155; padding-top: 4px; font-size: 11px; color: #475569; }
    @media print { body { margin: 10px; } .header { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  <div class="header">
    <h1>${esc(title)}</h1>
    ${subtitle ? `<p>${esc(subtitle)}</p>` : ''}
    <div class="header-grid">
      <div class="header-box"><div class="lbl">Drywall Company</div><div class="val">${esc(m.drywallCompany || m.subcontractor || '—')}</div></div>
      <div class="header-box"><div class="lbl">General Contractor</div><div class="val">${esc(m.contractor || '—')}</div></div>
      <div class="header-box"><div class="lbl">Job / Building Address</div><div class="val">${esc(m.address || currentProject?.address || '—')}</div></div>
    </div>
  </div>

  <div class="meta">
    <div><div class="lbl">Job / Building Name</div><div class="val">${esc(m.project || currentProject?.name || '—')}</div></div>
    <div><div class="lbl">Report # / Period</div><div class="val">${esc(m.reportNo || '—')}</div></div>
    <div><div class="lbl">Report Date</div><div class="val">${esc(m.reportDate || '—')}</div></div>
    <div><div class="lbl">Expected Completion</div><div class="val">${esc(m.expectedDate || '—')}</div></div>
    <div><div class="lbl">Prepared By</div><div class="val">${esc(m.preparedBy || '—')}</div></div>
    <div><div class="lbl">Active Floors / Areas</div><div class="val">${esc(m.activeFloors || '—')}</div></div>
    <div><div class="lbl">Ambient Temp / RH</div><div class="val">${esc(m.tempRh || '—')}</div></div>
    <div><div class="lbl">Hoist / Material Staging</div><div class="val">${esc(m.hoist || '—')}</div></div>
  </div>

  <h2>Floor-by-Floor Progress Matrix</h2>
  <table>
    <thead>
      <tr>
        <th>Floor / Zone</th>
        ${JOB_PROGRESS_STAGES.map((s) => `<th>${esc(s.label)}</th>`).join('')}
        <th class="right">%</th>
        <th>Photo</th>
      </tr>
    </thead>
    <tbody>${floorRows || '<tr><td colspan="9">No floors added yet.</td></tr>'}</tbody>
  </table>

  <h2>Blockers, RFIs &amp; Backcharges</h2>
  <table>
    <thead><tr><th>ID</th><th>Floor / Suite</th><th>Issue</th><th>Owner</th><th>Status</th></tr></thead>
    <tbody>${blockerRows || '<tr><td colspan="5">No blockers recorded.</td></tr>'}</tbody>
  </table>

  <div class="signoff">
    <div class="sig-line"><strong>Prepared By:</strong> ${esc(jobProgress.signOff?.preparedBy || '')}</div>
    <div class="sig-line"><strong>GC Site Super:</strong> ${esc(jobProgress.signOff?.gcSuper || '')}</div>
    <div class="sig-line"><strong>Date:</strong> ${esc(jobProgress.signOff?.date || '')}</div>
  </div>
</body>
</html>`;

    const win = window.open('', '_blank', 'width=1024,height=768');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      win.focus();
      setTimeout(() => {
        try {
          win.print();
        } catch {
          // ignore
        }
      }, 300);
    } else {
      window.print();
    }
  };

  const renderJobProgress = () => (
    <div className="space-y-5">
      <div className="bg-[#163462] text-white rounded-2xl p-5 flex flex-wrap items-start justify-between gap-4">
        <div className="flex-1 min-w-[240px] space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={jobProgress.meta.reportTitle ?? 'Progress Report'}
              onChange={(e) =>
                setJobProgress((p) => ({ ...p, meta: { ...p.meta, reportTitle: e.target.value } }))
              }
              placeholder="Progress Report"
              className="w-full sm:w-auto flex-1 bg-transparent hover:bg-white/10 focus:bg-white/15 text-xl sm:text-2xl font-extrabold tracking-wide uppercase text-white placeholder-blue-200/70 rounded-lg px-2 py-1 border border-transparent focus:border-white/30 focus:outline-none print:px-0 print:border-none"
            />
          </div>
          <input
            value={jobProgress.meta.reportSubtitle ?? ''}
            onChange={(e) =>
              setJobProgress((p) => ({ ...p, meta: { ...p.meta, reportSubtitle: e.target.value } }))
            }
            placeholder="Subtitle / scope (e.g. Drywall, Framing, Boarding & Finishing)"
            className="w-full bg-transparent hover:bg-white/10 focus:bg-white/15 text-xs text-blue-100 placeholder-blue-200/60 rounded-lg px-2 py-1 border border-transparent focus:border-white/30 focus:outline-none print:px-0 print:border-none"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-1 text-xs">
            <div className="bg-white/10 rounded-lg px-2.5 py-1.5 border border-white/15 print:bg-transparent print:border-white/40">
              <label className="block text-[9px] font-bold uppercase tracking-wider text-blue-200">
                Drywall Company
              </label>
              <input
                value={jobProgress.meta.drywallCompany ?? jobProgress.meta.subcontractor ?? ''}
                onChange={(e) =>
                  setJobProgress((p) => ({
                    ...p,
                    meta: { ...p.meta, drywallCompany: e.target.value, subcontractor: e.target.value },
                  }))
                }
                placeholder="e.g. Vision Drywall"
                className="w-full bg-transparent font-extrabold text-white placeholder-blue-200/60 focus:outline-none"
              />
            </div>
            <div className="bg-white/10 rounded-lg px-2.5 py-1.5 border border-white/15 print:bg-transparent print:border-white/40">
              <label className="block text-[9px] font-bold uppercase tracking-wider text-blue-200">
                General Contractor
              </label>
              <input
                value={jobProgress.meta.contractor ?? ''}
                onChange={(e) =>
                  setJobProgress((p) => ({ ...p, meta: { ...p.meta, contractor: e.target.value } }))
                }
                placeholder="e.g. ABC Builders"
                className="w-full bg-transparent font-extrabold text-white placeholder-blue-200/60 focus:outline-none"
              />
            </div>
            <div className="bg-white/10 rounded-lg px-2.5 py-1.5 border border-white/15 print:bg-transparent print:border-white/40">
              <label className="block text-[9px] font-bold uppercase tracking-wider text-blue-200">
                Job / Building Address
              </label>
              <input
                value={jobProgress.meta.address ?? ''}
                onChange={(e) =>
                  setJobProgress((p) => ({ ...p, meta: { ...p.meta, address: e.target.value } }))
                }
                placeholder="Street, city, postal code"
                className="w-full bg-transparent font-semibold text-white placeholder-blue-200/60 focus:outline-none"
              />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 print:hidden shrink-0">
          <button
            onClick={handlePrintJobProgress}
            className="inline-flex items-center gap-1.5 bg-white text-[#163462] font-bold text-xs px-3 py-2 rounded-xl cursor-pointer"
          >
            <Printer size={14} /> Print / PDF
          </button>
          <button
            onClick={() =>
              exportCSV(
                `job-progress-${(currentProject?.name || 'site').replace(/\s+/g, '-')}.csv`,
                ['Floor / Zone', ...JOB_PROGRESS_STAGES.map((s) => s.label), '%', 'Photo Ref'],
                jobProgress.floors.map((fl) => [
                  fl.name,
                  ...JOB_PROGRESS_STAGES.map((s) => `${fl.cells[s.key]?.status || 'NS'} ${fl.cells[s.key]?.note || ''}`.trim()),
                  `${getFloorPct(fl)}%`,
                  fl.photoRef || '',
                ])
              )
            }
            className="inline-flex items-center gap-1.5 bg-[#335DFF] text-white font-bold text-xs px-3 py-2 rounded-xl cursor-pointer"
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* Metadata Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-white border border-slate-200 rounded-2xl p-4 text-xs">
        {[
          { k: 'project', label: 'Job / Building Name', placeholder: 'e.g. Tower A / 123 Main St House' },
          { k: 'reportNo', label: 'Report # / Period', placeholder: 'e.g. Report #14 — Dec 17–23' },
          { k: 'reportDate', label: 'Report Date', type: 'date' },
          { k: 'expectedDate', label: 'Expected Completion Date', type: 'date' },
          { k: 'preparedBy', label: 'Prepared By / Role', placeholder: 'Superintendent / PM' },
          { k: 'activeFloors', label: 'Active Floors / Areas', placeholder: 'e.g. Main Floor & 2nd Floor' },
          { k: 'tempRh', label: 'Ambient Temp / RH', placeholder: 'e.g. 19°C / 42% RH' },
          { k: 'hoist', label: 'Hoist / Material Staging', placeholder: 'Delivery & staging notes' },
        ].map(({ k, label, placeholder, type }) => (
          <div key={k}>
            <label className="block font-bold text-slate-500 mb-1">{label}</label>
            <input
              type={type || 'text'}
              value={jobProgress.meta[k] || ''}
              onChange={(e) =>
                setJobProgress((p) => ({ ...p, meta: { ...p.meta, [k]: e.target.value } }))
              }
              placeholder={placeholder || ''}
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50"
            />
          </div>
        ))}
      </div>

      {/* Floor-by-Floor Matrix */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Floor-by-Floor Progress Matrix</h2>
            <p className="text-[11px] text-slate-500">Tap any status badge to cycle: NS → IP → QC → C</p>
          </div>
          <div className="flex items-center gap-2 print:hidden">
            <input
              value={newFloorName}
              onChange={(e) => setNewFloorName(e.target.value)}
              placeholder="New floor (e.g. Level 19)"
              className="px-2.5 py-1.5 text-xs border rounded-lg bg-slate-50"
            />
            <button
              onClick={() => {
                if (!newFloorName.trim()) return;
                setJobProgress((p) => ({
                  ...p,
                  floors: [
                    {
                      id: genId('fl'),
                      name: newFloorName.trim(),
                      photoRef: '',
                      cells: Object.fromEntries(JOB_PROGRESS_STAGES.map((s) => [s.key, { status: 'NS', note: '' }])),
                    },
                    ...p.floors,
                  ],
                }));
                setNewFloorName('');
              }}
              className="px-3 py-1.5 bg-[#335DFF] text-white text-xs font-bold rounded-lg cursor-pointer"
            >
              + Add Floor
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-y border-slate-200 text-slate-600">
                <th className="px-3 py-2 font-bold">Floor / Zone</th>
                {JOB_PROGRESS_STAGES.map((s) => (
                  <th key={s.key} className="px-2 py-2 font-bold">{s.label}</th>
                ))}
                <th className="px-2 py-2 font-bold text-right">%</th>
                <th className="px-2 py-2 font-bold">Photo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {jobProgress.floors.map((fl) => (
                <tr key={fl.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2 font-bold text-slate-900 whitespace-nowrap">{fl.name}</td>
                  {JOB_PROGRESS_STAGES.map((s) => {
                    const cell = fl.cells[s.key] || { status: 'NS', note: '' };
                    const meta = JP_STATUS_META[cell.status] || JP_STATUS_META.NS;
                    return (
                      <td key={s.key} className="px-2 py-2 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => cycleFloorCell(fl.id, s.key)}
                            className={`text-[10px] font-extrabold px-2 py-0.5 rounded border cursor-pointer ${meta.cls}`}
                          >
                            {cell.status}
                          </button>
                          <input
                            value={cell.note || ''}
                            onChange={(e) =>
                              setJobProgress((p) => ({
                                ...p,
                                floors: p.floors.map((x) =>
                                  x.id === fl.id
                                    ? { ...x, cells: { ...x.cells, [s.key]: { ...cell, note: e.target.value } } }
                                    : x
                                ),
                              }))
                            }
                            placeholder="+note"
                            className="w-16 text-[10px] bg-transparent border-b border-transparent focus:border-slate-300 focus:outline-none text-slate-600"
                          />
                        </div>
                      </td>
                    );
                  })}
                  <td className="px-2 py-2 text-right font-extrabold text-slate-900">{getFloorPct(fl)}%</td>
                  <td className="px-2 py-2">
                    <input
                      value={fl.photoRef || ''}
                      onChange={(e) =>
                        setJobProgress((p) => ({
                          ...p,
                          floors: p.floors.map((x) => (x.id === fl.id ? { ...x, photoRef: e.target.value } : x)),
                        }))
                      }
                      className="w-14 text-[11px] bg-transparent border-b border-slate-200 focus:outline-none"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Blockers */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <h2 className="text-base font-extrabold text-slate-900">Blockers, RFIs &amp; Backcharges</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-y text-slate-600">
              <tr>
                <th className="px-3 py-2">ID</th>
                <th className="px-3 py-2">Floor / Suite</th>
                <th className="px-3 py-2">Issue</th>
                <th className="px-3 py-2">Owner</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2 print:hidden"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {jobProgress.blockers.map((b) => (
                <tr key={b.id}>
                  <td className="px-3 py-2 font-bold">{b.id}</td>
                  <td className="px-3 py-2">{b.floor}</td>
                  <td className="px-3 py-2">{b.issue}</td>
                  <td className="px-3 py-2">{b.owner}</td>
                  <td className="px-3 py-2 font-semibold">{b.status}</td>
                  <td className="px-3 py-2 text-right print:hidden">
                    <button
                      onClick={() => setJobProgress((p) => ({ ...p, blockers: p.blockers.filter((x) => x.id !== b.id) }))}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 print:hidden">
          <input value={newBlocker.floor} onChange={(e) => setNewBlocker({ ...newBlocker, floor: e.target.value })} placeholder="Floor / Suite" className="px-2.5 py-1.5 text-xs border rounded-lg" />
          <input value={newBlocker.issue} onChange={(e) => setNewBlocker({ ...newBlocker, issue: e.target.value })} placeholder="Blocker description" className="sm:col-span-2 px-2.5 py-1.5 text-xs border rounded-lg" />
          <input value={newBlocker.owner} onChange={(e) => setNewBlocker({ ...newBlocker, owner: e.target.value })} placeholder="Owner" className="px-2.5 py-1.5 text-xs border rounded-lg" />
          <button
            onClick={() => {
              if (!newBlocker.issue.trim()) return;
              const nextId = `BLK-${String(jobProgress.blockers.length + 1).padStart(2, '0')}`;
              setJobProgress((p) => ({ ...p, blockers: [...p.blockers, { ...newBlocker, id: nextId }] }));
              setNewBlocker({ floor: '', issue: '', owner: '', targetDate: '', status: 'Open' });
            }}
            className="bg-slate-900 text-white text-xs font-bold rounded-lg py-1.5 cursor-pointer"
          >
            + Add Blocker
          </button>
        </div>
      </div>

      {/* Sign-Off */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white border border-slate-200 rounded-2xl p-4 text-xs">
        <div>
          <label className="block font-bold text-slate-500 mb-1">Prepared By</label>
          <input value={jobProgress.signOff.preparedBy || ''} onChange={(e) => setJobProgress((p) => ({ ...p, signOff: { ...p.signOff, preparedBy: e.target.value } }))} className="w-full px-2.5 py-1.5 border rounded-lg bg-slate-50" />
        </div>
        <div>
          <label className="block font-bold text-slate-500 mb-1">GC Site Super</label>
          <input value={jobProgress.signOff.gcSuper || ''} onChange={(e) => setJobProgress((p) => ({ ...p, signOff: { ...p.signOff, gcSuper: e.target.value } }))} className="w-full px-2.5 py-1.5 border rounded-lg bg-slate-50" />
        </div>
        <div>
          <label className="block font-bold text-slate-500 mb-1">Date</label>
          <input type="date" value={jobProgress.signOff.date || ''} onChange={(e) => setJobProgress((p) => ({ ...p, signOff: { ...p.signOff, date: e.target.value } }))} className="w-full px-2.5 py-1.5 border rounded-lg bg-slate-50" />
        </div>
      </div>
    </div>
  );

  // ============================================================================
  // RENDER: BLUEPRINTS
  // ============================================================================
  const currentBp = blueprints.find((b) => b.id === selectedBpId) || blueprints[0] || null;
  const currentBpKey = currentBp ? `${currentBp.id}::p${bpPage}` : '';
  const bpPins = pins.filter(
    (p) => currentBp && p.bpId === currentBp.id && (p.page || 1) === bpPage
  );
  const activePin = bpPins.find((p) => p.id === activePinId) || null;
  const currentStrokes = (currentBpKey && bpAnnotations[currentBpKey]) || [];

  const getBpFileKind = (bp) => {
    if (!bp) return 'image';
    const name = String(bp.name || '').toLowerCase();
    const mime = String(bp.mimeType || '').toLowerCase();
    if (mime === 'application/pdf' || name.endsWith('.pdf') || String(bp.url || '').startsWith('data:application/pdf')) {
      return 'pdf';
    }
    if (
      /\.(dwg|dxf|dwf|rvt|nwd|ifc|pln)$/.test(name) ||
      mime.includes('acad') ||
      mime.includes('dwg') ||
      mime.includes('dxf')
    ) {
      return 'cad';
    }
    if (/\.(png|jpe?g|webp|gif|svg|bmp|tiff?)$/.test(name) || mime.startsWith('image/') || String(bp.url || '').startsWith('data:image/')) {
      return 'image';
    }
    return 'other';
  };

  // Load PDF.js from CDN on demand and render the selected page to an image
  useEffect(() => {
    const kind = getBpFileKind(currentBp);
    if (!currentBp || kind !== 'pdf') {
      setPdfPageDataUrl('');
      setBpTotalPages(1);
      return;
    }

    let cancelled = false;
    const loadAndRender = async () => {
      setPdfLoading(true);
      try {
        if (!window.pdfjsLib) {
          await new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
            s.onload = resolve;
            s.onerror = reject;
            document.head.appendChild(s);
          });
          window.pdfjsLib.GlobalWorkerOptions.workerSrc =
            'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
        }

        const raw = String(currentBp.url || '');
        let loadingTask;
        if (raw.startsWith('data:application/pdf')) {
          const base64 = raw.split(',')[1];
          const bin = atob(base64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          loadingTask = window.pdfjsLib.getDocument({ data: bytes });
        } else {
          loadingTask = window.pdfjsLib.getDocument(raw);
        }

        const pdf = await loadingTask.promise;
        if (cancelled) return;
        setBpTotalPages(pdf.numPages || 1);
        const safePage = Math.min(Math.max(1, bpPage), pdf.numPages || 1);
        if (safePage !== bpPage) setBpPage(safePage);

        const page = await pdf.getPage(safePage);
        const viewport = page.getViewport({ scale: 1.8 });
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: ctx, viewport }).promise;
        if (!cancelled) {
          setPdfPageDataUrl(canvas.toDataURL('image/png'));
        }
      } catch (err) {
        console.warn('PDF render error:', err);
        if (!cancelled) setPdfPageDataUrl('');
      } finally {
        if (!cancelled) setPdfLoading(false);
      }
    };

    loadAndRender();
    return () => {
      cancelled = true;
    };
  }, [currentBp?.id, currentBp?.url, bpPage]);

  const getRelPoint = (e) => {
    const rect = bpStageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    return {
      x: Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)),
      y: Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100)),
    };
  };

  const handleBpPointerDown = (e) => {
    if (!currentBp) return;
    if (draggingPinId) return;
    if (bpPencilOnly && e.pointerType === 'touch' && (bpTool === 'pen' || bpTool === 'highlighter')) {
      return; // Palm rejection: only Apple Pencil / mouse draws
    }
    const pt = getRelPoint(e);

    if (bpTool === 'pin') {
      const newPin = {
        id: genId('pin'),
        projectId: selectedProjectId,
        bpId: currentBp.id,
        page: bpPage,
        x: pt.x,
        y: pt.y,
        color: '#FBBF24',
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
      setBpTool('select');
      showToast('Note pin created!');
      return;
    }

    if (bpTool === 'pen' || bpTool === 'highlighter') {
      e.currentTarget.setPointerCapture?.(e.pointerId);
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
      setBpRedoStack((prev) => ({ ...prev, [currentBpKey]: [] }));
      setBpAnnotations((prev) => ({
        ...prev,
        [currentBpKey]: [...(prev[currentBpKey] || []), newStroke],
      }));
    }
  };

  const handleBpPointerMove = (e) => {
    const pt = getRelPoint(e);

    if (draggingPinId) {
      e.preventDefault();
      setPins((prev) =>
        prev.map((p) => (p.id === draggingPinId ? { ...p, x: pt.x, y: pt.y } : p))
      );
      return;
    }

    if (bpDrawingRef.current.active && bpDrawingRef.current.strokeId) {
      e.preventDefault();
      const sid = bpDrawingRef.current.strokeId;
      setBpAnnotations((prev) => ({
        ...prev,
        [currentBpKey]: (prev[currentBpKey] || []).map((st) =>
          st.id === sid ? { ...st, points: [...st.points, pt] } : st
        ),
      }));
    }
  };

  const handleBpPointerUp = () => {
    if (draggingPinId) setDraggingPinId(null);
    bpDrawingRef.current = { active: false, strokeId: null };
  };

  // Two-finger pinch-to-zoom handlers (for iPad / touchscreens)
  const getTouchDist = (t1, t2) => {
    const dx = t1.clientX - t2.clientX;
    const dy = t1.clientY - t2.clientY;
    return Math.hypot(dx, dy);
  };

  const handleBpTouchStart = (e) => {
    if (e.touches.length === 2) {
      bpPinchRef.current = {
        active: true,
        startDist: getTouchDist(e.touches[0], e.touches[1]),
        startZoom: bpZoom,
      };
      // Cancel any active stroke if user starts pinching with two fingers
      bpDrawingRef.current = { active: false, strokeId: null };
    }
  };

  const handleBpTouchMove = (e) => {
    if (e.touches.length === 2 && bpPinchRef.current.active) {
      e.preventDefault();
      const dist = getTouchDist(e.touches[0], e.touches[1]);
      if (bpPinchRef.current.startDist > 0) {
        const nextZoom = bpPinchRef.current.startZoom * (dist / bpPinchRef.current.startDist);
        setBpZoom(Math.max(0.5, Math.min(5, +nextZoom.toFixed(2))));
      }
    }
  };

  const handleBpTouchEnd = (e) => {
    if (e.touches.length < 2) {
      bpPinchRef.current.active = false;
    }
  };

  const renderBlueprints = () => {
    const bpKind = getBpFileKind(currentBp);
    const isImage = bpKind === 'image';
    const isPdf = bpKind === 'pdf';
    const canAnnotate = isImage || (isPdf && !!pdfPageDataUrl);
    const displaySrc = isPdf ? pdfPageDataUrl : currentBp?.url || '';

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
              accept="image/*,.pdf,.dwg,.dxf,.dwf,.rvt,.ifc,.tif,.tiff"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  const newBp = {
                    id: genId('bp'),
                    projectId: selectedProjectId,
                    name: file.name,
                    mimeType: file.type || '',
                    size: file.size || 0,
                    url: reader.result,
                  };
                  setBlueprints((prev) => [newBp, ...prev]);
                  setSelectedBpId(newBp.id);
                  setBpPage(1);
                  setActivePinId(null);
                  showToast(`Blueprint "${file.name}" uploaded!`);
                };
                reader.readAsDataURL(file);
                e.target.value = '';
              }}
            />
            <button
              onClick={() => bpUploadRef.current?.click()}
              className="inline-flex items-center gap-1.5 bg-[#335DFF] text-white text-xs font-bold px-3 py-2 rounded-xl cursor-pointer"
            >
              <Upload size={14} /> Upload Plan (PDF / CAD / Img)
            </button>
            {currentBp && (
              <a
                href={currentBp.url}
                download={currentBp.name}
                className="inline-flex items-center gap-1.5 bg-white border border-slate-300 text-xs font-bold px-3 py-2 rounded-xl text-slate-800 hover:bg-slate-50"
              >
                <Download size={14} /> Download
              </a>
            )}
          </div>
        </div>

        {/* Blueprint File Selector */}
        <div className="flex flex-wrap items-center gap-2">
          {blueprints.map((bp) => {
            const kind = getBpFileKind(bp);
            return (
              <button
                key={bp.id}
                onClick={() => {
                  setSelectedBpId(bp.id);
                  setBpPage(1);
                  setActivePinId(null);
                }}
                className={`text-xs font-bold px-3 py-1.5 rounded-lg border cursor-pointer inline-flex items-center gap-1.5 ${
                  currentBp?.id === bp.id ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-slate-500/20">
                  {kind === 'pdf' ? 'PDF' : kind === 'cad' ? 'CAD' : kind === 'image' ? 'IMG' : 'FILE'}
                </span>
                {bp.name}
              </button>
            );
          })}
        </div>

        {/* Annotation Toolbar (for Images & PDF pages) */}
        {currentBp && (isImage || isPdf) && (
          <div className="bg-white border border-slate-200 rounded-xl p-2.5 flex flex-wrap items-center gap-2 shadow-sm">
            <div className="flex flex-wrap items-center gap-1">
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
                  className={`text-xs font-bold px-3 py-1.5 rounded-lg border cursor-pointer ${
                    bpTool === t.id
                      ? 'bg-[#335DFF] text-white border-[#335DFF]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {bpTool === 'pen' && (
              <div className="flex flex-wrap items-center gap-2 pl-2 border-l border-slate-200">
                <div className="flex items-center gap-1">
                  {['#EF4444', '#F97316', '#FACC15', '#10B981', '#335DFF', '#8B5CF6', '#EC4899', '#0F172A'].map((c) => (
                    <button
                      key={c}
                      onClick={() => setBpColor(c)}
                      style={{ backgroundColor: c }}
                      className={`w-5 h-5 rounded-full cursor-pointer border-2 ${
                        bpColor === c ? 'border-slate-900 scale-110' : 'border-white'
                      }`}
                    />
                  ))}
                  <label
                    title="Pick any custom color"
                    className="w-5 h-5 rounded-full border-2 border-dashed border-slate-400 flex items-center justify-center text-[11px] font-bold text-slate-600 cursor-pointer hover:border-slate-900 relative overflow-hidden"
                  >
                    +
                    <input
                      type="color"
                      value={bpColor}
                      onChange={(e) => setBpColor(e.target.value)}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                  </label>
                </div>
                <label className="flex items-center gap-1 text-[10px] font-bold text-slate-600">
                  Size {bpStrokeWidth}px
                  <input
                    type="range"
                    min={1}
                    max={14}
                    value={bpStrokeWidth}
                    onChange={(e) => setBpStrokeWidth(Number(e.target.value))}
                    className="w-16 accent-[#335DFF] cursor-pointer"
                  />
                </label>
                <label className="flex items-center gap-1 text-[10px] font-bold text-slate-600">
                  Opacity {Math.round(bpPenOpacity * 100)}%
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={bpPenOpacity}
                    onChange={(e) => setBpPenOpacity(Number(e.target.value))}
                    className="w-16 accent-[#335DFF] cursor-pointer"
                  />
                </label>
              </div>
            )}

            {bpTool === 'highlighter' && (
              <div className="flex flex-wrap items-center gap-2 pl-2 border-l border-slate-200">
                <div className="flex items-center gap-1">
                  {['#FACC15', '#FB923C', '#EF4444', '#4ADE80', '#38BDF8', '#A78BFA', '#F472B6'].map((c) => (
                    <button
                      key={c}
                      onClick={() => setBpHighlightColor(c)}
                      style={{ backgroundColor: c }}
                      className={`w-5 h-5 rounded-full cursor-pointer border-2 ${
                        bpHighlightColor === c ? 'border-slate-900 scale-110' : 'border-white'
                      }`}
                    />
                  ))}
                  <label
                    title="Pick any custom highlighter color"
                    className="w-5 h-5 rounded-full border-2 border-dashed border-slate-400 flex items-center justify-center text-[11px] font-bold text-slate-600 cursor-pointer hover:border-slate-900 relative overflow-hidden"
                  >
                    +
                    <input
                      type="color"
                      value={bpHighlightColor}
                      onChange={(e) => setBpHighlightColor(e.target.value)}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                  </label>
                </div>
                <label className="flex items-center gap-1 text-[10px] font-bold text-slate-600">
                  Size {bpHighlightWidth}px
                  <input
                    type="range"
                    min={8}
                    max={40}
                    value={bpHighlightWidth}
                    onChange={(e) => setBpHighlightWidth(Number(e.target.value))}
                    className="w-16 accent-[#335DFF] cursor-pointer"
                  />
                </label>
                <label className="flex items-center gap-1 text-[10px] font-bold text-slate-600">
                  Opacity {Math.round(bpHighlightOpacity * 100)}%
                  <input
                    type="range"
                    min={0.1}
                    max={0.85}
                    step={0.05}
                    value={bpHighlightOpacity}
                    onChange={(e) => setBpHighlightOpacity(Number(e.target.value))}
                    className="w-16 accent-[#335DFF] cursor-pointer"
                  />
                </label>
              </div>
            )}

            {bpTool === 'eraser' && (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                <label className="flex items-center gap-1 text-[10px] font-bold text-slate-600">
                  Eraser Size {bpEraserSize}px
                  <input
                    type="range"
                    min={6}
                    max={40}
                    value={bpEraserSize}
                    onChange={(e) => setBpEraserSize(Number(e.target.value))}
                    className="w-20 accent-[#335DFF] cursor-pointer"
                  />
                </label>
              </div>
            )}

            {bpTool === 'highlighter' && (
              <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
                {['#FACC15', '#4ADE80', '#F472B6', '#38BDF8'].map((c) => (
                  <button
                    key={c}
                    onClick={() => setBpHighlightColor(c)}
                    style={{ backgroundColor: c }}
                    className={`w-5 h-5 rounded-full cursor-pointer border-2 ${
                      bpHighlightColor === c ? 'border-slate-900 scale-110' : 'border-white'
                    }`}
                  />
                ))}
              </div>
            )}

            <button
              onClick={() => setBpPencilOnly((v) => !v)}
              title="Only Apple Pencil draws (ignore finger/palm)"
              className={`text-[11px] font-bold px-2.5 py-1.5 rounded-lg border cursor-pointer ${
                bpPencilOnly
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              {bpPencilOnly ? 'Pencil Only ✓' : 'Touch + Pencil'}
            </button>

            <div className="flex items-center gap-1 pl-2 border-l border-slate-200">
              <button
                onClick={() => {
                  const list = bpAnnotations[currentBpKey] || [];
                  if (list.length === 0) return;
                  const last = list[list.length - 1];
                  setBpRedoStack((prev) => ({
                    ...prev,
                    [currentBpKey]: [...(prev[currentBpKey] || []), last],
                  }));
                  setBpAnnotations((prev) => ({
                    ...prev,
                    [currentBpKey]: list.slice(0, -1),
                  }));
                }}
                className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 cursor-pointer"
              >
                Undo
              </button>
              <button
                onClick={() => {
                  const stack = bpRedoStack[currentBpKey] || [];
                  if (stack.length === 0) return;
                  const restore = stack[stack.length - 1];
                  setBpRedoStack((prev) => ({
                    ...prev,
                    [currentBpKey]: stack.slice(0, -1),
                  }));
                  setBpAnnotations((prev) => ({
                    ...prev,
                    [currentBpKey]: [...(prev[currentBpKey] || []), restore],
                  }));
                }}
                className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 cursor-pointer"
              >
                Redo
              </button>
              <button
                onClick={() => {
                  setBpRedoStack((prev) => ({ ...prev, [currentBpKey]: [] }));
                  setBpAnnotations((prev) => ({
                    ...prev,
                    [currentBpKey]: [],
                  }));
                }}
                className="text-xs font-bold px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-red-50 hover:text-red-600 cursor-pointer"
              >
                Clear Ink
              </button>
            </div>

            {isPdf && (
              <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
                <button
                  onClick={() => setBpPage((p) => Math.max(1, p - 1))}
                  disabled={bpPage <= 1}
                  className="px-2 py-1 text-xs font-bold bg-slate-100 rounded-lg disabled:opacity-40 cursor-pointer"
                >
                  ←
                </button>
                <span className="text-xs font-extrabold text-slate-800 whitespace-nowrap">
                  Page {bpPage} / {bpTotalPages}
                </span>
                <button
                  onClick={() => setBpPage((p) => Math.min(bpTotalPages, p + 1))}
                  disabled={bpPage >= bpTotalPages}
                  className="px-2 py-1 text-xs font-bold bg-slate-100 rounded-lg disabled:opacity-40 cursor-pointer"
                >
                  →
                </button>
              </div>
            )}

            <div className="ml-auto flex items-center gap-1">
              <button onClick={() => setBpZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))} className="p-1.5 bg-slate-50 border rounded-lg cursor-pointer"><ZoomOut size={14} /></button>
              <span className="text-xs font-bold px-1.5">{Math.round(bpZoom * 100)}%</span>
              <button onClick={() => setBpZoom((z) => Math.min(5, +(z + 0.25).toFixed(2)))} className="p-1.5 bg-slate-50 border rounded-lg cursor-pointer"><ZoomIn size={14} /></button>
            </div>
          </div>
        )}

        {!currentBp ? (
          <div className="bg-white border-2 border-dashed border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
            No blueprints uploaded for <b>{currentProject?.name}</b> yet.
          </div>
        ) : bpKind === 'cad' || bpKind === 'other' ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
            <h3 className="text-base font-extrabold text-slate-900">{currentBp.name}</h3>
            <p className="text-xs text-slate-500">
              AutoCAD / BIM files cannot be annotated directly in the browser. Download to open in AutoCAD or export as PDF/PNG to annotate here.
            </p>
            <a
              href={currentBp.url}
              download={currentBp.name}
              className="inline-flex items-center gap-1.5 bg-[#335DFF] text-white font-bold text-xs px-4 py-2.5 rounded-xl"
            >
              <Download size={14} /> Download {currentBp.name}
            </a>
          </div>
        ) : isPdf && pdfLoading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-sm font-bold text-slate-600">
            Rendering PDF page {bpPage}...
          </div>
        ) : !canAnnotate ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
            Could not preview this PDF page. You can still download the file above.
          </div>
        ) : (
          <div className="bg-slate-900 rounded-2xl overflow-auto border border-slate-700 p-2 max-h-[70vh]">
            <div
              ref={bpStageRef}
              className={`relative inline-block origin-top-left select-none ${
                bpTool === 'pen' || bpTool === 'highlighter' || bpTool === 'pin'
                  ? 'cursor-crosshair touch-none'
                  : 'cursor-default'
              }`}
              style={{
                transform: `scale(${bpZoom})`,
                touchAction:
                  bpTool === 'pen' || bpTool === 'highlighter' || bpTool === 'pin'
                    ? 'none'
                    : 'auto',
              }}
              onPointerDown={handleBpPointerDown}
              onPointerMove={handleBpPointerMove}
              onPointerUp={handleBpPointerUp}
              onPointerCancel={handleBpPointerUp}
              onPointerLeave={handleBpPointerUp}
              onTouchStart={handleBpTouchStart}
              onTouchMove={handleBpTouchMove}
              onTouchEnd={handleBpTouchEnd}
            >
              <img
                src={displaySrc}
                alt={currentBp.name}
                draggable={false}
                className="max-w-full rounded-lg block pointer-events-none select-none"
              />

              {/* Vector Ink Layer (Pen & Highlighter) */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none"
              >
                {currentStrokes.map((st) => {
                  const d = st.points
                    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
                    .join(' ');
                  return (
                    <path
                      key={st.id}
                      d={d}
                      fill="none"
                      stroke={st.color}
                      strokeWidth={st.width / 10}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeOpacity={st.opacity}
                      style={{ pointerEvents: bpTool === 'eraser' ? 'stroke' : 'none', cursor: bpTool === 'eraser' ? 'pointer' : 'default' }}
                      onClick={(e) => {
                        if (bpTool !== 'eraser') return;
                        e.stopPropagation();
                        setBpAnnotations((prev) => ({
                          ...prev,
                          [currentBpKey]: (prev[currentBpKey] || []).filter((x) => x.id !== st.id),
                        }));
                      }}
                    />
                  );
                })}
              </svg>

              {/* Note & Photo Pins Layer */}
              {bpPins.map((p) => {
                const taskCount = p.linkedTaskIds?.length || 0;
                const matCount = p.linkedMaterialIds?.length || 0;
                const toolCount = p.linkedToolIds?.length || 0;
                const photoCount = p.photos?.length || 0;
                const fileCount = p.files?.length || 0;
                return (
                <div
                  key={p.id}
                  style={{ left: `${p.x}%`, top: `${p.y}%` }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (bpTool === 'select') {
                      setDraggingPinId(p.id);
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (bpTool === 'eraser') {
                      setPins((prev) => prev.filter((x) => x.id !== p.id));
                      if (activePinId === p.id) setActivePinId(null);
                      return;
                    }
                    setActivePinId(p.id);
                  }}
                  className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center cursor-pointer z-10"
                >
                  <div
                    className="text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-md whitespace-nowrap flex items-center gap-1 border border-white/25"
                    style={{ backgroundColor: p.color || '#335DFF' }}
                  >
                    <span>{p.label}</span>
                    {photoCount > 0 && (
                      <span className="bg-black/25 px-1 rounded text-[9px]">{photoCount}📷</span>
                    )}
                    {fileCount > 0 && (
                      <span className="bg-black/25 px-1 rounded text-[9px]">{fileCount} PDF</span>
                    )}
                    {taskCount > 0 && (
                      <span className="bg-white/25 px-1 rounded text-[9px]">{taskCount}T</span>
                    )}
                    {matCount > 0 && (
                      <span className="bg-white/25 px-1 rounded text-[9px]">{matCount}M</span>
                    )}
                    {toolCount > 0 && (
                      <span className="bg-white/25 px-1 rounded text-[9px]">{toolCount}🔧</span>
                    )}
                  </div>
                  <MapPin
                    size={22}
                    className="drop-shadow"
                    style={{ color: p.color || '#FBBF24', fill: p.color || '#FBBF24' }}
                  />
                </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Pin Note Modal */}
        {activePin && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3">
            <div className="bg-white w-full max-w-lg max-h-[90vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
              <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: activePin.color || '#FBBF24' }}
                  />
                  <h3 className="font-bold truncate">{activePin.label || 'Pin Note'}</h3>
                </div>
                <button onClick={() => setActivePinId(null)} className="cursor-pointer"><X size={18} /></button>
              </div>

              <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
                <div className="space-y-2">
                  <label className="block font-bold text-slate-600">Pin Label</label>
                  <input
                    value={activePin.label || ''}
                    onChange={(e) =>
                      setPins((prev) =>
                        prev.map((x) => (x.id === activePin.id ? { ...x, label: e.target.value } : x))
                      )
                    }
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>

                {/* Pin Color Picker */}
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-600">Pin Color</label>
                  <div className="flex flex-wrap items-center gap-2">
                    {['#FBBF24', '#EF4444', '#F97316', '#10B981', '#335DFF', '#8B5CF6', '#EC4899', '#0F172A'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() =>
                          setPins((prev) =>
                            prev.map((x) => (x.id === activePin.id ? { ...x, color: c } : x))
                          )
                        }
                        style={{ backgroundColor: c }}
                        className={`w-6 h-6 rounded-full cursor-pointer border-2 ${
                          (activePin.color || '#FBBF24') === c ? 'border-slate-900 scale-110' : 'border-white shadow'
                        }`}
                      />
                    ))}
                    <label
                      title="Custom pin color"
                      className="w-6 h-6 rounded-full border-2 border-dashed border-slate-400 flex items-center justify-center text-xs font-bold text-slate-600 cursor-pointer relative overflow-hidden"
                    >
                      +
                      <input
                        type="color"
                        value={activePin.color || '#FBBF24'}
                        onChange={(e) =>
                          setPins((prev) =>
                            prev.map((x) => (x.id === activePin.id ? { ...x, color: e.target.value } : x))
                          )
                        }
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                    </label>
                  </div>
                </div>

                {/* Note Text */}
                <div className="space-y-1.5">
                  <label className="block font-bold text-slate-600">Annotation / Note</label>
                  <textarea
                    rows={3}
                    value={activePin.note || ''}
                    onChange={(e) =>
                      setPins((prev) =>
                        prev.map((x) => (x.id === activePin.id ? { ...x, note: e.target.value } : x))
                      )
                    }
                    placeholder="Write details about this spot on the blueprint..."
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>

                {/* Photos & PDFs */}
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <input
                      ref={bpPinPhotoRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          setPins((prev) =>
                            prev.map((x) =>
                              x.id === activePin.id
                                ? { ...x, photos: [...(x.photos || []), { id: genId('ph'), name: file.name, url: reader.result }] }
                                : x
                            )
                          );
                          showToast('Photo added to pin!');
                        };
                        reader.readAsDataURL(file);
                        e.target.value = '';
                      }}
                    />
                    <input
                      ref={bpPinCameraRef}
                      type="file"
                      accept="image/*"
                      capture="environment"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          setPins((prev) =>
                            prev.map((x) =>
                              x.id === activePin.id
                                ? { ...x, photos: [...(x.photos || []), { id: genId('ph'), name: file.name, url: reader.result }] }
                                : x
                            )
                          );
                          showToast('Photo captured!');
                        };
                        reader.readAsDataURL(file);
                        e.target.value = '';
                      }}
                    />
                    <input
                      ref={bpPinPdfRef}
                      type="file"
                      accept=".pdf,application/pdf"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          setPins((prev) =>
                            prev.map((x) =>
                              x.id === activePin.id
                                ? { ...x, files: [...(x.files || []), { id: genId('pf'), name: file.name, url: reader.result }] }
                                : x
                            )
                          );
                          showToast('PDF attached to pin!');
                        };
                        reader.readAsDataURL(file);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => bpPinPhotoRef.current?.click()}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 font-bold rounded-lg cursor-pointer"
                    >
                      + Photo Album
                    </button>
                    <button
                      type="button"
                      onClick={() => bpPinCameraRef.current?.click()}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 font-bold rounded-lg cursor-pointer"
                    >
                      + Camera
                    </button>
                    <button
                      type="button"
                      onClick={() => bpPinPdfRef.current?.click()}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 font-bold rounded-lg cursor-pointer"
                    >
                      + Add PDF
                    </button>
                  </div>

                  {(activePin.photos || []).length > 0 && (
                    <div className="grid grid-cols-3 gap-2">
                      {activePin.photos.map((ph) => (
                        <div key={ph.id} className="relative rounded-lg overflow-hidden border border-slate-200">
                          <img src={ph.url} alt={ph.name} className="w-full h-20 object-cover" />
                          <button
                            type="button"
                            onClick={() =>
                              setPins((prev) =>
                                prev.map((x) =>
                                  x.id === activePin.id
                                    ? { ...x, photos: (x.photos || []).filter((p) => p.id !== ph.id) }
                                    : x
                                )
                              )
                            }
                            className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5 cursor-pointer"
                          >
                            <X size={11} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {(activePin.files || []).length > 0 && (
                    <div className="space-y-1">
                      {activePin.files.map((pf) => (
                        <div key={pf.id} className="flex items-center justify-between bg-slate-50 border rounded-lg px-2.5 py-1.5 text-[11px]">
                          <a href={pf.url} download={pf.name} className="font-bold text-[#335DFF] truncate hover:underline">
                            {pf.name}
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              setPins((prev) =>
                                prev.map((x) =>
                                  x.id === activePin.id
                                    ? { ...x, files: (x.files || []).filter((f) => f.id !== pf.id) }
                                    : x
                                )
                              )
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

                {/* Linked Tasks, Materials & Tools */}
                <div className="border-t border-slate-100 pt-3 space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setTaskForm({
                          title: activePin.label || 'New Blueprint Task',
                          stage: categories[0] || 'Drywall',
                          area: `${currentBp?.name || 'Blueprint'} (p.${bpPage})`,
                          status: 'Ready to Start',
                          priority: 'Medium',
                          assignee: '',
                          dueDate: '',
                          notes: activePin.note || '',
                          materials: [],
                          leftoverMaterials: [],
                        });
                        setEditingTask(null);
                        setShowTaskModal(true);
                      }}
                      className="text-[11px] font-bold bg-[#335DFF] text-white px-2.5 py-1 rounded-lg cursor-pointer"
                    >
                      + New Task
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAddMatForm({
                          type: '',
                          size: '',
                          quantity: '1 pcs',
                          location: `${currentBp?.name || 'Blueprint'} — ${activePin.label || 'Pin'}`,
                          status: 'to_order',
                        });
                        setShowAddMatModal(true);
                      }}
                      className="text-[11px] font-bold bg-amber-500 text-white px-2.5 py-1 rounded-lg cursor-pointer"
                    >
                      + New Mat
                    </button>
                    <button
                      type="button"
                      onClick={() => openNewTool('shack')}
                      className="text-[11px] font-bold bg-indigo-600 text-white px-2.5 py-1 rounded-lg cursor-pointer"
                    >
                      + New Tool
                    </button>
                  </div>

                  {/* Link Existing Tasks */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-600 text-[11px]">Tasks ({(activePin.linkedTaskIds || []).length})</span>
                      <button
                        type="button"
                        onClick={() => { setActivePinId(null); setActiveTab('tasks'); }}
                        className="text-[10px] font-bold text-[#335DFF] hover:underline cursor-pointer"
                      >
                        Open Tab →
                      </button>
                    </div>
                    <select
                      value=""
                      onChange={(e) => {
                        const tid = e.target.value;
                        if (!tid || (activePin.linkedTaskIds || []).includes(tid)) return;
                        setPins((prev) =>
                          prev.map((x) =>
                            x.id === activePin.id
                              ? { ...x, linkedTaskIds: [...(x.linkedTaskIds || []), tid] }
                              : x
                          )
                        );
                        showToast('Existing task linked!');
                      }}
                      className="w-full px-2.5 py-1.5 text-[11px] bg-slate-50 border border-slate-200 rounded-lg"
                    >
                      <option value="">+ Link existing task...</option>
                      {tasks
                        .filter((t) => !(activePin.linkedTaskIds || []).includes(t.id))
                        .map((t) => (
                          <option key={t.id} value={t.id}>{t.title} [{t.status}]</option>
                        ))}
                    </select>
                    {(activePin.linkedTaskIds || []).map((tid) => {
                      const t = tasks.find((x) => x.id === tid);
                      if (!t) return null;
                      return (
                        <div key={tid} className="flex items-center justify-between bg-blue-50/60 border border-blue-100 rounded-lg px-2.5 py-1.5 text-[11px]">
                          <span className="font-bold text-slate-800 truncate">{t.title} <span className="font-normal text-slate-500">[{t.status}]</span></span>
                          <button
                            type="button"
                            onClick={() =>
                              setPins((prev) =>
                                prev.map((x) =>
                                  x.id === activePin.id
                                    ? { ...x, linkedTaskIds: (x.linkedTaskIds || []).filter((id) => id !== tid) }
                                    : x
                                )
                              )
                            }
                            className="text-slate-400 hover:text-red-600 ml-2 cursor-pointer"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Link Existing Materials */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-600 text-[11px]">Materials ({(activePin.linkedMaterialIds || []).length})</span>
                      <button
                        type="button"
                        onClick={() => { setActivePinId(null); setActiveTab('materials'); }}
                        className="text-[10px] font-bold text-[#335DFF] hover:underline cursor-pointer"
                      >
                        Open Tab →
                      </button>
                    </div>
                    <select
                      value=""
                      onChange={(e) => {
                        const mid = e.target.value;
                        if (!mid || (activePin.linkedMaterialIds || []).includes(mid)) return;
                        setPins((prev) =>
                          prev.map((x) =>
                            x.id === activePin.id
                              ? { ...x, linkedMaterialIds: [...(x.linkedMaterialIds || []), mid] }
                              : x
                          )
                        );
                        showToast('Existing material linked!');
                      }}
                      className="w-full px-2.5 py-1.5 text-[11px] bg-slate-50 border border-slate-200 rounded-lg"
                    >
                      <option value="">+ Link existing material...</option>
                      {inventory
                        .filter((m) => !(activePin.linkedMaterialIds || []).includes(m.id))
                        .map((m) => (
                          <option key={m.id} value={m.id}>{m.type} {m.size ? `(${m.size})` : ''} — {m.quantity} [{m.status}]</option>
                        ))}
                    </select>
                    {(activePin.linkedMaterialIds || []).map((mid) => {
                      const m = inventory.find((x) => x.id === mid);
                      if (!m) return null;
                      return (
                        <div key={mid} className="flex items-center justify-between bg-amber-50/60 border border-amber-100 rounded-lg px-2.5 py-1.5 text-[11px]">
                          <span className="font-bold text-slate-800 truncate">{m.type} {m.size ? `(${m.size})` : ''} — {m.quantity}</span>
                          <button
                            type="button"
                            onClick={() =>
                              setPins((prev) =>
                                prev.map((x) =>
                                  x.id === activePin.id
                                    ? { ...x, linkedMaterialIds: (x.linkedMaterialIds || []).filter((id) => id !== mid) }
                                    : x
                                )
                              )
                            }
                            className="text-slate-400 hover:text-red-600 ml-2 cursor-pointer"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* Link Existing Tools */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-600 text-[11px]">Tools ({(activePin.linkedToolIds || []).length})</span>
                      <button
                        type="button"
                        onClick={() => { setActivePinId(null); setActiveTab('tools'); }}
                        className="text-[10px] font-bold text-[#335DFF] hover:underline cursor-pointer"
                      >
                        Open Tab →
                      </button>
                    </div>
                    <select
                      value=""
                      onChange={(e) => {
                        const toolId = e.target.value;
                        if (!toolId || (activePin.linkedToolIds || []).includes(toolId)) return;
                        setPins((prev) =>
                          prev.map((x) =>
                            x.id === activePin.id
                              ? { ...x, linkedToolIds: [...(x.linkedToolIds || []), toolId] }
                              : x
                          )
                        );
                        showToast('Existing tool linked!');
                      }}
                      className="w-full px-2.5 py-1.5 text-[11px] bg-slate-50 border border-slate-200 rounded-lg"
                    >
                      <option value="">+ Link existing tool...</option>
                      {tools
                        .filter((tl) => !(activePin.linkedToolIds || []).includes(tl.id))
                        .map((tl) => (
                          <option key={tl.id} value={tl.id}>{tl.name} {tl.brand ? `(${tl.brand})` : ''} — {tl.locationType === 'employee' ? tl.assignee : 'Shack'}</option>
                        ))}
                    </select>
                    {(activePin.linkedToolIds || []).map((toolId) => {
                      const tl = tools.find((x) => x.id === toolId);
                      if (!tl) return null;
                      return (
                        <div key={toolId} className="flex items-center justify-between bg-indigo-50/60 border border-indigo-100 rounded-lg px-2.5 py-1.5 text-[11px]">
                          <span className="font-bold text-slate-800 truncate">{tl.name} <span className="font-normal text-slate-500">({tl.locationType === 'employee' ? tl.assignee : 'Shack'})</span></span>
                          <button
                            type="button"
                            onClick={() =>
                              setPins((prev) =>
                                prev.map((x) =>
                                  x.id === activePin.id
                                    ? { ...x, linkedToolIds: (x.linkedToolIds || []).filter((id) => id !== toolId) }
                                    : x
                                )
                              )
                            }
                            className="text-slate-400 hover:text-red-600 ml-2 cursor-pointer"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setPins((prev) => prev.filter((x) => x.id !== activePin.id));
                      setActivePinId(null);
                      showToast('Pin deleted');
                    }}
                    className="text-red-600 font-bold cursor-pointer"
                  >
                    Delete Pin
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePinId(null)}
                    className="px-4 py-2 bg-[#335DFF] text-white font-bold rounded-xl cursor-pointer"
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
  // RENDER: TO-DO LISTS
  // ============================================================================
  const renderTodos = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">To-Do Lists</h1>
          <p className="text-xs text-slate-500">{currentProject?.name} • Field checklists &amp; punch lists</p>
        </div>
        <div className="inline-flex bg-slate-100 p-1 rounded-lg">
          <button onClick={() => setTodoViewMode('cards')} className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer ${todoViewMode === 'cards' ? 'bg-white shadow-sm' : 'text-slate-500'}`}><LayoutGrid size={13} /> Cards</button>
          <button onClick={() => setTodoViewMode('list')} className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer ${todoViewMode === 'list' ? 'bg-white shadow-sm' : 'text-slate-500'}`}><List size={13} /> List</button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap gap-2">
        <input
          value={newTodoTitle}
          onChange={(e) => setNewTodoTitle(e.target.value)}
          placeholder="New checklist title..."
          className="flex-1 min-w-[180px] px-3 py-1.5 text-xs border rounded-lg bg-slate-50"
        />
        <select value={newTodoStage} onChange={(e) => setNewTodoStage(e.target.value)} className="text-xs px-2.5 py-1.5 border rounded-lg bg-slate-50">
          <option value="All">General</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <button
          onClick={() => setShowCatModal(true)}
          className="text-xs font-bold px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer"
          title="Add or remove categories"
        >
          + Categories
        </button>
        <button
          onClick={() => {
            if (!newTodoTitle.trim()) return;
            setTodos((prev) => [{ id: genId('td'), projectId: selectedProjectId, title: newTodoTitle.trim(), stage: newTodoStage, items: [] }, ...prev]);
            setNewTodoTitle('');
          }}
          className="bg-[#335DFF] text-white text-xs font-bold px-4 py-1.5 rounded-lg cursor-pointer"
        >
          + Create List
        </button>
      </div>

      {todos.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
          No checklists for <b>{currentProject?.name}</b> yet.
        </div>
      ) : (
        <div className={todoViewMode === 'cards' ? 'grid grid-cols-1 md:grid-cols-2 gap-3' : 'space-y-3'}>
          {todos.map((td) => (
            <div key={td.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">{td.title}</h3>
                  <span className="text-[10px] font-bold text-slate-500 uppercase">{td.stage}</span>
                </div>
                <button onClick={() => setTodos((prev) => prev.filter((x) => x.id !== td.id))} className="text-slate-400 hover:text-red-600 cursor-pointer"><Trash2 size={14} /></button>
              </div>
              <div className="space-y-1.5">
                {td.items.map((it) => (
                  <label key={it.id} className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={it.done}
                      onChange={() =>
                        setTodos((prev) =>
                          prev.map((x) =>
                            x.id === td.id
                              ? { ...x, items: x.items.map((i) => (i.id === it.id ? { ...i, done: !i.done } : i)) }
                              : x
                          )
                        )
                      }
                    />
                    <span className={it.done ? 'line-through text-slate-400' : 'text-slate-800'}>{it.text}</span>
                  </label>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={todoItemDrafts[td.id] || ''}
                  onChange={(e) => setTodoItemDrafts((p) => ({ ...p, [td.id]: e.target.value }))}
                  placeholder="Add item..."
                  className="flex-1 px-2.5 py-1 text-xs border rounded-lg bg-slate-50"
                />
                <button
                  onClick={() => {
                    const txt = (todoItemDrafts[td.id] || '').trim();
                    if (!txt) return;
                    setTodos((prev) =>
                      prev.map((x) =>
                        x.id === td.id ? { ...x, items: [...x.items, { id: genId('ti'), text: txt, done: false }] } : x
                      )
                    );
                    setTodoItemDrafts((p) => ({ ...p, [td.id]: '' }));
                  }}
                  className="px-3 py-1 bg-slate-900 text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // ============================================================================
  // RENDER: EMPLOYEES (SHARED ACROSS ALL JOB SITES)
  // ============================================================================
  const filteredEmployees = useMemo(() => {
    const q = empSearch.trim().toLowerCase();
    return employees.filter((e) => {
      if (empRoleFilter !== 'All' && e.role !== empRoleFilter) return false;
      if (
        q &&
        !`${e.name || ''} ${e.role || ''} ${e.company || ''} ${e.address || ''} ${e.experience || ''} ${e.payRate || ''}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [employees, empSearch, empRoleFilter]);

  const renderEmployees = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Employees</h1>
          <p className="text-xs text-slate-500">Shared crew roster across all job sites • Rates, pay schedule &amp; experience</p>
        </div>
        <button
          onClick={openNewEmployee}
          className="inline-flex items-center gap-1.5 bg-[#335DFF] text-white font-bold text-sm px-4 py-2.5 rounded-xl cursor-pointer"
        >
          <Plus size={18} /> Add Employee
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[160px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={empSearch}
              onChange={(e) => setEmpSearch(e.target.value)}
              placeholder="Search name, company, role, experience..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border rounded-lg"
            />
          </div>
          <select value={empRoleFilter} onChange={(e) => setEmpRoleFilter(e.target.value)} className="text-xs px-2.5 py-1.5 border rounded-lg bg-slate-50">
            <option value="All">All Roles</option>
            {EMPLOYEE_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div className="inline-flex bg-slate-100 p-1 rounded-lg">
          <button onClick={() => setEmpViewMode('cards')} className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer ${empViewMode === 'cards' ? 'bg-white shadow-sm' : 'text-slate-500'}`}><LayoutGrid size={13} /> Cards</button>
          <button onClick={() => setEmpViewMode('list')} className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer ${empViewMode === 'list' ? 'bg-white shadow-sm' : 'text-slate-500'}`}><List size={13} /> List</button>
        </div>
      </div>

      {empViewMode === 'cards' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredEmployees.map((emp) => {
            const inProg = tasks.filter((t) => t.status === 'In Progress' && normalizeKey(t.assignee) === normalizeKey(emp.name)).length;
            const done = tasks.filter((t) => t.status === 'Completed' && normalizeKey(t.assignee) === normalizeKey(emp.name)).length;
            return (
              <div key={emp.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">{emp.name}</h3>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="text-[10px] font-bold bg-blue-50 text-[#335DFF] px-2 py-0.5 rounded-full">{emp.role}</span>
                        {emp.payRate && (
                          <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full inline-flex items-center gap-0.5">
                            <DollarSign size={10} /> {emp.payRate}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => openEditEmployee(emp)} className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer"><Edit3 size={13} /></button>
                      <button onClick={() => setEmployees((prev) => prev.filter((x) => x.id !== emp.id))} className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"><Trash2 size={13} /></button>
                    </div>
                  </div>

                  <div className="space-y-1 text-[11px] text-slate-600 pt-1">
                    {emp.company && (
                      <p className="flex items-center gap-1.5">
                        <Building2 size={12} className="text-slate-400 shrink-0" />
                        <span className="truncate font-semibold text-slate-700">{emp.company}</span>
                      </p>
                    )}
                    {emp.paySchedule && (
                      <p className="flex items-center gap-1.5">
                        <Calendar size={12} className="text-slate-400 shrink-0" />
                        <span className="truncate">Pay: {emp.paySchedule}</span>
                      </p>
                    )}
                    {emp.experience && (
                      <p className="flex items-center gap-1.5">
                        <Briefcase size={12} className="text-slate-400 shrink-0" />
                        <span className="truncate">{emp.experience}</span>
                      </p>
                    )}
                    {emp.address && (
                      <p className="flex items-center gap-1.5">
                        <MapPin size={12} className="text-slate-400 shrink-0" />
                        <span className="truncate">{emp.address}</span>
                      </p>
                    )}
                    {emp.phone && (
                      <p className="flex items-center gap-1.5">
                        <Phone size={12} className="text-slate-400 shrink-0" />
                        <span>{emp.phone}</span>
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] pt-2 border-t border-slate-100">
                  <span className="text-blue-700 font-bold">{inProg} In Prog (this site)</span>
                  <span className="text-emerald-700 font-bold">{done} Done</span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto shrink-0">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Rate</th>
                <th className="px-4 py-3">Pay Schedule</th>
                <th className="px-4 py-3">Experience</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Address</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEmployees.map((emp) => (
                <tr key={emp.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-900 whitespace-nowrap">{emp.name}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{emp.role}</td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{emp.company || '—'}</td>
                  <td className="px-4 py-3 font-bold text-emerald-700 whitespace-nowrap">{emp.payRate || '—'}</td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{emp.paySchedule || '—'}</td>
                  <td className="px-4 py-3 text-slate-600">{emp.experience || '—'}</td>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{emp.phone || '—'}</td>
                  <td className="px-4 py-3 text-slate-600">{emp.address || '—'}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button onClick={() => openEditEmployee(emp)} className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer"><Edit3 size={13} /></button>
                    <button onClick={() => setEmployees((prev) => prev.filter((x) => x.id !== emp.id))} className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"><Trash2 size={13} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  // ============================================================================
  // RENDER: REPORTS
  // ============================================================================
  const renderReports = () => (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Reports</h1>
          <p className="text-xs text-slate-500">{currentProject?.name} • Material logs &amp; crew completion tracking</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() =>
              exportCSV(
                `materials-log-${(currentProject?.name || 'site').replace(/\s+/g, '-')}.csv`,
                ['Job Site', 'Date', 'Action', 'Material', 'Size', 'Location', 'Qty'],
                materialLogs.map((l) => [currentProject?.name || '', new Date(l.createdAt).toLocaleString(), l.action, l.type, l.size, l.location, l.qty])
              )
            }
            className="inline-flex items-center gap-1.5 bg-[#335DFF] text-white text-xs font-bold px-3 py-2 rounded-xl cursor-pointer"
          >
            <Download size={14} /> Export Materials CSV
          </button>
          <button
            onClick={() =>
              exportCSV(
                `crew-report-${(currentProject?.name || 'site').replace(/\s+/g, '-')}.csv`,
                ['Job Site', 'Task', 'Category', 'Location', 'Status', 'Employee'],
                tasks.map((t) => [currentProject?.name || '', t.title, t.stage, t.area, t.status, t.assignee || ''])
              )
            }
            className="inline-flex items-center gap-1.5 bg-slate-900 text-white text-xs font-bold px-3 py-2 rounded-xl cursor-pointer"
          >
            <Download size={14} /> Export Crew CSV
          </button>
        </div>
      </div>

      {/* Crew Task Report */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <h2 className="text-base font-extrabold text-slate-900">Task Completion by Employee</h2>
        {tasks.length === 0 ? (
          <p className="text-xs text-slate-500">No tasks recorded for this job site yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b text-slate-500 uppercase">
                <tr>
                  <th className="px-3 py-2">Task</th>
                  <th className="px-3 py-2">Location</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Employee</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((t) => (
                  <tr key={t.id}>
                    <td className="px-3 py-2 font-bold text-slate-900">{t.title}</td>
                    <td className="px-3 py-2 text-slate-600">{t.area}</td>
                    <td className="px-3 py-2 font-semibold">{t.status}</td>
                    <td className="px-3 py-2 text-slate-700 font-semibold">{t.assignee || 'Unassigned'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Material Movement Log */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <h2 className="text-base font-extrabold text-slate-900">Material Movements &amp; Usage Log</h2>
        {materialLogs.length === 0 ? (
          <p className="text-xs text-slate-500">No material movements logged for this job site yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b text-slate-500 uppercase">
                <tr>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Action</th>
                  <th className="px-3 py-2">Material</th>
                  <th className="px-3 py-2">Size</th>
                  <th className="px-3 py-2">Location</th>
                  <th className="px-3 py-2">Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {materialLogs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
                    <td className="px-3 py-2 font-bold">{l.action}</td>
                    <td className="px-3 py-2">{l.type}</td>
                    <td className="px-3 py-2">{l.size || '—'}</td>
                    <td className="px-3 py-2">{l.location || '—'}</td>
                    <td className="px-3 py-2 font-bold">{l.qty}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  // ============================================================================
  // NAVIGATION ITEMS
  // ============================================================================
  const navItems = [
    { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
    { id: 'tasks', label: 'Task Board', icon: KanbanSquare },
    { id: 'job_progress', label: 'Job Progress', icon: ClipboardCheck },
    { id: 'materials', label: 'Materials', icon: Package, badge: toOrderCount },
    { id: 'tools', label: 'Tools', icon: Wrench },
    { id: 'timesheet', label: 'Timesheet', icon: Receipt },
    { id: 'blueprints', label: 'Blueprints', icon: MapIcon },
    { id: 'todos', label: 'To-Do Lists', icon: CheckSquare },
    { id: 'employees', label: 'Employees', icon: Users },
    { id: 'reports', label: 'Reports', icon: FileBarChart2 },
  ];

  // ============================================================================
  // ROOT LAYOUT
  // ============================================================================
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex">
      {/* Sidebar */}
      <aside className="hidden md:flex w-60 bg-[#0F172A] text-white flex-col fixed inset-y-0 left-0 z-30 print:hidden">
        <div className="p-4 flex items-center gap-3 border-b border-slate-800">
          <VisionDrywallLogo size={34} />
          <div className="min-w-0">
            <p className="font-extrabold text-sm tracking-wide leading-tight uppercase">
              ProjMan
            </p>
            <p className="text-[10px] text-neutral-400 tracking-wider uppercase">
              Vision Drywall
            </p>
          </div>
        </div>

        {/* Job Site Switcher (Sidebar) */}
        <div className="p-3 border-b border-slate-800 space-y-2">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <Building2 size={11} /> Active Job Site
          </label>
          <select
            value={selectedProjectId}
            onChange={(e) => {
              setSelectedProjectId(e.target.value);
              setDetailTaskId(null);
            }}
            className="w-full text-xs font-bold bg-slate-800 text-white border border-slate-700 rounded-lg px-2.5 py-2 focus:outline-none"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <button
            onClick={() => setShowProjectModal(true)}
            className="w-full inline-flex items-center justify-center gap-1 text-[11px] font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg py-1.5 cursor-pointer"
          >
            <Plus size={12} /> New Job Site
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
                  active ? 'bg-[#335DFF] text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon size={18} />
                  {item.label}
                </span>
                {item.badge > 0 && (
                  <span className="text-[10px] font-extrabold bg-amber-500 text-slate-950 px-2 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800 text-[11px] text-slate-400 flex items-center gap-2">
          {MANUAL_FIREBASE_CONFIG.apiKey ? (
            <><Cloud size={14} className="text-emerald-400" /> Cloud Sync Live</>
          ) : (
            <><WifiOff size={14} className="text-amber-400" /> Local Mode</>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-60 flex flex-col max-w-full overflow-x-hidden print:ml-0">
        {/* Mobile Top Job Site Switcher */}
        <div className="md:hidden bg-[#0F172A] text-white px-3 py-2 flex items-center justify-between gap-2 sticky top-0 z-30 print:hidden">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <VisionDrywallLogo size={24} />
            <select
              value={selectedProjectId}
              onChange={(e) => {
                setSelectedProjectId(e.target.value);
                setDetailTaskId(null);
              }}
              className="flex-1 min-w-0 text-xs font-bold bg-slate-800 text-white border border-slate-700 rounded-lg px-2 py-1.5 truncate focus:outline-none"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>
          <button
            onClick={() => setShowProjectModal(true)}
            className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold bg-[#335DFF] text-white px-2.5 py-1.5 rounded-lg cursor-pointer"
          >
            <Plus size={12} /> Site
          </button>
        </div>

        <div className="p-4 sm:p-6 pb-24 md:pb-8 flex-1 print:p-0">
          {activeTab === 'dashboard' && renderDashboard()}
          {activeTab === 'tasks' && renderTasks()}
          {activeTab === 'job_progress' && renderJobProgress()}
          {activeTab === 'materials' && renderMaterials()}
          {activeTab === 'tools' && renderTools()}
          {activeTab === 'timesheet' && renderTimesheet()}
          {activeTab === 'blueprints' && renderBlueprints()}
          {activeTab === 'todos' && renderTodos()}
          {activeTab === 'employees' && renderEmployees()}
          {activeTab === 'reports' && renderReports()}
        </div>
      </main>

      {/* Mobile Bottom Nav (Scrollable) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-[#0F172A] text-white flex items-center gap-1 overflow-x-auto px-2 py-1.5 z-40 print:hidden">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`relative shrink-0 min-w-[68px] flex flex-col items-center px-2 py-1 rounded-lg transition cursor-pointer ${
                active ? 'text-[#335DFF] bg-slate-800/80' : 'text-slate-400'
              }`}
            >
              <Icon size={18} />
              <span className="text-[9px] font-bold mt-0.5 whitespace-nowrap">{item.label}</span>
              {item.badge > 0 && (
                <span className="absolute top-0.5 right-2 text-[8px] font-extrabold bg-amber-500 text-slate-950 px-1 rounded-full leading-tight">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* MODAL: NEW JOB SITE */}
      {showProjectModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold">New Job Site</h3>
              <button onClick={() => setShowProjectModal(false)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <form onSubmit={handleCreateProject} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Job Site Name *</label>
                <input
                  required
                  value={newProjectForm.name}
                  onChange={(e) => setNewProjectForm({ ...newProjectForm, name: e.target.value })}
                  placeholder="e.g. Tower B — Downtown"
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Site Address</label>
                <input
                  value={newProjectForm.address}
                  onChange={(e) => setNewProjectForm({ ...newProjectForm, address: e.target.value })}
                  placeholder="Street address, city"
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <p className="text-[11px] text-slate-500">
                Tasks, Materials, Job Progress, Blueprints, To-Do Lists &amp; Reports are separated per job site. Employees remain shared.
              </p>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowProjectModal(false)} className="px-4 py-2 font-bold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 font-bold bg-[#335DFF] text-white rounded-xl cursor-pointer">Create Site</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NEW / EDIT TASK */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <div className="bg-white w-full max-w-xl max-h-[90vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold">{editingTask ? 'Edit Task' : 'New Task'}</h3>
              <button onClick={() => setShowTaskModal(false)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveTask} className="p-5 space-y-3 overflow-y-auto">
              <input
                required
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                placeholder="Task title *"
                className="w-full px-3 py-2 text-sm border rounded-xl"
              />
              <div className="grid grid-cols-2 gap-2">
                <select value={taskForm.stage} onChange={(e) => setTaskForm({ ...taskForm, stage: e.target.value })} className="px-3 py-2 text-xs border rounded-xl bg-white">
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <select value={taskForm.status} onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })} className="px-3 py-2 text-xs border rounded-xl bg-white">
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <input
                value={taskForm.area}
                onChange={(e) => setTaskForm({ ...taskForm, area: e.target.value })}
                placeholder="Location / Room / Floor (used on Material Orders)"
                className="w-full px-3 py-2 text-xs border rounded-xl"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={taskForm.assignee}
                  onChange={(e) => setTaskForm({ ...taskForm, assignee: e.target.value })}
                  className="px-3 py-2 text-xs border rounded-xl bg-white"
                >
                  <option value="">Unassigned</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.name}>{emp.name} ({emp.role})</option>
                  ))}
                </select>
                <input
                  type="date"
                  value={taskForm.dueDate}
                  onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                  className="px-3 py-2 text-xs border rounded-xl bg-white"
                />
              </div>

              {/* Materials / Leftovers for Task */}
              {(() => {
                const isCompleted = taskForm.status === 'Completed';
                const field = isCompleted ? 'leftoverMaterials' : 'materials';
                const list = taskForm[field] || [];
                return (
                  <div
                    className={`rounded-xl border p-3 space-y-2 ${
                      isCompleted ? 'bg-emerald-50/70 border-emerald-200' : 'bg-amber-50/70 border-amber-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase text-slate-800">
                        {isCompleted ? 'Leftover Materials' : 'Required Materials → To Order'}
                      </span>
                      <span className="text-[10px] font-bold text-slate-600">{list.length} item(s)</span>
                    </div>
                    <div className="grid grid-cols-12 gap-1.5">
                      <input
                        list="task-mat-types"
                        value={taskMatInput.type}
                        onChange={(e) => setTaskMatInput((p) => ({ ...p, type: e.target.value }))}
                        placeholder="Material type"
                        className="col-span-5 px-2.5 py-1.5 text-xs bg-white border rounded-lg"
                      />
                      <datalist id="task-mat-types">
                        {knownMaterialTypes.map((t) => <option key={t} value={t} />)}
                      </datalist>
                      <input
                        value={taskMatInput.size}
                        onChange={(e) => setTaskMatInput((p) => ({ ...p, size: e.target.value }))}
                        placeholder="Size (10')"
                        className="col-span-3 px-2.5 py-1.5 text-xs bg-white border rounded-lg"
                      />
                      <input
                        value={taskMatInput.quantity}
                        onChange={(e) => setTaskMatInput((p) => ({ ...p, quantity: e.target.value }))}
                        placeholder="Qty"
                        className="col-span-3 px-2.5 py-1.5 text-xs bg-white border rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={handleAddMatToTaskForm}
                        className="col-span-1 bg-slate-900 text-white rounded-lg flex items-center justify-center cursor-pointer"
                        title="Add material"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    {list.length > 0 && (
                      <div className="space-y-1">
                        {list.map((m) => (
                          <div key={m.id} className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border text-xs">
                            <span>
                              <b>{m.type}</b> {m.size ? `(${m.size})` : ''} — {m.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setTaskForm((prev) => ({
                                  ...prev,
                                  [field]: (prev[field] || []).filter((x) => x.id !== m.id),
                                }))
                              }
                              className="text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <X size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              <textarea
                rows={2}
                value={taskForm.notes}
                onChange={(e) => setTaskForm({ ...taskForm, notes: e.target.value })}
                placeholder="Notes..."
                className="w-full px-3 py-2 text-xs border rounded-xl"
              />

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowTaskModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-[#335DFF] text-white rounded-xl cursor-pointer"
                >
                  {editingTask ? 'Save Changes' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT TOOL */}
      {showToolModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold">{editingTool ? 'Edit Tool' : 'Add Tool'}</h3>
              <button onClick={() => setShowToolModal(false)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveTool} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Tool Type / Name *</label>
                <input
                  required
                  value={toolForm.name}
                  onChange={(e) => setToolForm({ ...toolForm, name: e.target.value })}
                  placeholder="e.g. Drywall Screwgun, Impact Driver, Laser"
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Brand</label>
                  <input
                    value={toolForm.brand}
                    onChange={(e) => setToolForm({ ...toolForm, brand: e.target.value })}
                    placeholder="e.g. DeWalt, Milwaukee"
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Serial #</label>
                  <input
                    value={toolForm.serial}
                    onChange={(e) => setToolForm({ ...toolForm, serial: e.target.value })}
                    placeholder="Serial number"
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={toolForm.hasBattery}
                    onChange={(e) => setToolForm({ ...toolForm, hasBattery: e.target.checked })}
                  />
                  Includes Battery?
                </label>
                {toolForm.hasBattery && (
                  <div className="flex items-center gap-2 pt-1">
                    <label className="text-slate-600 font-semibold">How many batteries?</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={toolForm.batteryCount}
                      onChange={(e) => setToolForm({ ...toolForm, batteryCount: e.target.value })}
                      className="w-20 px-2.5 py-1 border rounded-lg bg-white font-bold"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label className="block font-bold text-slate-600">Location / Assignment</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setToolForm({ ...toolForm, locationType: 'shack', assignee: '' })}
                    className={`py-2 px-3 rounded-xl border font-bold cursor-pointer ${
                      toolForm.locationType === 'shack'
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    Send to Shack
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setToolForm({
                        ...toolForm,
                        locationType: 'employee',
                        assignee: toolForm.assignee || employees[0]?.name || '',
                      })
                    }
                    className={`py-2 px-3 rounded-xl border font-bold cursor-pointer ${
                      toolForm.locationType === 'employee'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    Assign to Employee
                  </button>
                </div>
                {toolForm.locationType === 'employee' && (
                  <select
                    required
                    value={toolForm.assignee}
                    onChange={(e) => setToolForm({ ...toolForm, assignee: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl bg-white"
                  >
                    <option value="">Select employee...</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.name}>
                        {emp.name} ({emp.role})
                      </option>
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

      {/* MODAL: NEW / EDIT TIMESHEET ENTRY */}
      {showTsModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold">{editingTs ? 'Edit Timesheet Entry' : 'New Timesheet Entry'}</h3>
              <button onClick={() => setShowTsModal(false)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveTimesheet} className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Employee *</label>
                <select
                  required
                  value={tsForm.employeeName}
                  onChange={(e) => setTsForm({ ...tsForm, employeeName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-white"
                >
                  <option value="">Select employee...</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.name}>{emp.name} ({emp.role})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Date</label>
                  <input
                    type="date"
                    value={tsForm.date}
                    onChange={(e) => setTsForm({ ...tsForm, date: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Period (optional)</label>
                  <input
                    value={tsForm.period}
                    onChange={(e) => setTsForm({ ...tsForm, period: e.target.value })}
                    placeholder="e.g. Week 52"
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Work Description</label>
                <input
                  value={tsForm.workDescription}
                  onChange={(e) => setTsForm({ ...tsForm, workDescription: e.target.value })}
                  placeholder="e.g. Boarding 5/8 Type X — 2nd Floor"
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTsForm({ ...tsForm, billingMode: 'sqft' })}
                  className={`py-2 px-3 rounded-xl border font-bold cursor-pointer ${
                    tsForm.billingMode === 'sqft'
                      ? 'bg-[#335DFF] text-white border-[#335DFF]'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  By Sq Ft
                </button>
                <button
                  type="button"
                  onClick={() => setTsForm({ ...tsForm, billingMode: 'hourly' })}
                  className={`py-2 px-3 rounded-xl border font-bold cursor-pointer ${
                    tsForm.billingMode === 'hourly'
                      ? 'bg-[#335DFF] text-white border-[#335DFF]'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  By Hour
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">
                    {tsForm.billingMode === 'sqft' ? 'Square Feet (sq ft)' : 'Hours (hrs)'}
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    value={tsForm.quantity}
                    onChange={(e) => setTsForm({ ...tsForm, quantity: e.target.value })}
                    placeholder={tsForm.billingMode === 'sqft' ? 'e.g. 1200' : 'e.g. 40'}
                    className="w-full px-3 py-2 border rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">
                    {tsForm.billingMode === 'sqft' ? 'Rate per sq ft ($)' : 'Rate per hour ($)'}
                  </label>
                  <input
                    required
                    type="number"
                    step="0.01"
                    min="0"
                    value={tsForm.rate}
                    onChange={(e) => setTsForm({ ...tsForm, rate: e.target.value })}
                    placeholder={tsForm.billingMode === 'sqft' ? 'e.g. 0.45' : 'e.g. 35'}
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
                    {receiptTs.quantity} {receiptTs.billingMode === 'sqft' ? 'sq ft' : 'hrs'} × ${Number(receiptTs.rate).toFixed(2)}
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

      {/* MODAL: ADD / EDIT EMPLOYEE */}
      {showEmpModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <div className="bg-white w-full max-w-md max-h-[92vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <h3 className="font-bold">{editingEmp ? 'Edit Employee' : 'Add Employee'}</h3>
              <button onClick={() => setShowEmpModal(false)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveEmployee} className="p-5 space-y-3 text-xs overflow-y-auto">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Full Name *</label>
                <input
                  required
                  value={empForm.name}
                  onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
                  placeholder="Employee name"
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Role / Trade</label>
                  <select
                    value={empForm.role}
                    onChange={(e) => setEmpForm({ ...empForm, role: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl bg-white"
                  >
                    {EMPLOYEE_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Phone</label>
                  <input
                    value={empForm.phone}
                    onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
                    placeholder="(905) 555-0123"
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Company Name</label>
                <input
                  value={empForm.company}
                  onChange={(e) => setEmpForm({ ...empForm, company: e.target.value })}
                  placeholder="e.g. Vision Drywall / Subcontractor LLC"
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Address</label>
                <input
                  value={empForm.address}
                  onChange={(e) => setEmpForm({ ...empForm, address: e.target.value })}
                  placeholder="Street, city, province/state"
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Pay Rate</label>
                  <input
                    value={empForm.payRate}
                    onChange={(e) => setEmpForm({ ...empForm, payRate: e.target.value })}
                    placeholder="e.g. $35/hr"
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">When to Pay (Schedule)</label>
                  <input
                    list="pay-schedules-dl"
                    value={empForm.paySchedule}
                    onChange={(e) => setEmpForm({ ...empForm, paySchedule: e.target.value })}
                    placeholder="e.g. Weekly (Friday)"
                    className="w-full px-3 py-2 border rounded-xl"
                  />
                  <datalist id="pay-schedules-dl">
                    {PAY_SCHEDULES.map((s) => <option key={s} value={s} />)}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Experience</label>
                <textarea
                  rows={2}
                  value={empForm.experience}
                  onChange={(e) => setEmpForm({ ...empForm, experience: e.target.value })}
                  placeholder="e.g. 6 years commercial framing, steel studs & layout"
                  className="w-full px-3 py-2 border rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowEmpModal(false)} className="px-4 py-2 font-bold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 font-bold bg-[#335DFF] text-white rounded-xl cursor-pointer">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: MANAGE CATEGORIES */}
      {showCatModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold">Manage Categories</h3>
              <button onClick={() => setShowCatModal(false)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="flex gap-2">
                <input
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="New category..."
                  className="flex-1 px-3 py-2 border rounded-xl"
                />
                <button
                  onClick={() => {
                    const name = newCatName.trim();
                    if (!name || categories.includes(name)) return;
                    setCategories((prev) => [...prev, name]);
                    setNewCatName('');
                  }}
                  className="px-4 py-2 bg-[#335DFF] text-white font-bold rounded-xl cursor-pointer"
                >
                  Add
                </button>
              </div>
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {categories.map((c) => (
                  <div key={c} className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-lg border">
                    <span className="font-bold text-slate-800">{c}</span>
                    {categories.length > 1 && (
                      <button
                        onClick={() => setCategories((prev) => prev.filter((x) => x !== c))}
                        className="text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD MATERIAL */}
      {showAddMatModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold">Add Material</h3>
              <button onClick={() => setShowAddMatModal(false)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <form onSubmit={handleSaveManualMaterial} className="p-5 space-y-3 text-xs">
              <input list="add-mat-types" required value={addMatForm.type} onChange={(e) => setAddMatForm({ ...addMatForm, type: e.target.value })} placeholder="Material type *" className="w-full px-3 py-2 border rounded-xl" />
              <datalist id="add-mat-types">{knownMaterialTypes.map((t) => <option key={t} value={t} />)}</datalist>
              <div className="grid grid-cols-2 gap-2">
                <input value={addMatForm.size} onChange={(e) => setAddMatForm({ ...addMatForm, size: e.target.value })} placeholder="Size (e.g. 10')" className="px-3 py-2 border rounded-xl" />
                <input required value={addMatForm.quantity} onChange={(e) => setAddMatForm({ ...addMatForm, quantity: e.target.value })} placeholder="Qty (e.g. 10 sheets)" className="px-3 py-2 border rounded-xl" />
              </div>
              <input value={addMatForm.location} onChange={(e) => setAddMatForm({ ...addMatForm, location: e.target.value })} placeholder="Location / Room / Floor" className="w-full px-3 py-2 border rounded-xl" />
              <select value={addMatForm.status} onChange={(e) => setAddMatForm({ ...addMatForm, status: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white">
                <option value="to_order">To Order</option>
                <option value="ordered">Ordered</option>
                <option value="on_site">On Jobsite</option>
                <option value="leftover">Leftover</option>
                <option value="shack">Shack</option>
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddMatModal(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-[#335DFF] text-white rounded-xl cursor-pointer"
                >
                  Save Material
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: SUPPLIER ORDER / PURCHASE ORDER (PO) */}
      {showPoModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <div className="bg-white w-full max-w-2xl max-h-[92vh] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 bg-[#0F172A] text-white flex items-center justify-between shrink-0 print:hidden">
              <div>
                <h3 className="font-extrabold text-base">Supplier Order (Purchase Order)</h3>
                <p className="text-[11px] text-slate-300">{currentProject?.name} • Items move automatically to Ordered</p>
              </div>
              <button onClick={() => setShowPoModal(false)} className="cursor-pointer"><X size={18} /></button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">PO Number</label>
                  <input value={poForm.poNumber} onChange={(e) => setPoForm({ ...poForm, poNumber: e.target.value })} className="w-full px-3 py-1.5 border rounded-lg bg-slate-50 font-bold" />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Supplier Name</label>
                  <input value={poForm.supplier} onChange={(e) => setPoForm({ ...poForm, supplier: e.target.value })} placeholder="e.g. Drywall Supply Co." className="w-full px-3 py-1.5 border rounded-lg" />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Supplier Email / Phone</label>
                  <input value={poForm.contact} onChange={(e) => setPoForm({ ...poForm, contact: e.target.value })} placeholder="orders@supplier.com" className="w-full px-3 py-1.5 border rounded-lg" />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Needed By Date</label>
                  <input type="date" value={poForm.deliveryDate} onChange={(e) => setPoForm({ ...poForm, deliveryDate: e.target.value })} className="w-full px-3 py-1.5 border rounded-lg" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-600 mb-1">Delivery Address / Jobsite</label>
                  <input value={poForm.deliveryAddress} onChange={(e) => setPoForm({ ...poForm, deliveryAddress: e.target.value })} placeholder="Street address, unloading gate / hoist info" className="w-full px-3 py-1.5 border rounded-lg" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-extrabold text-slate-900 uppercase tracking-wide text-[11px]">
                    Select Materials from To Order ({selectedPoItems.length}/{toOrderItems.length})
                  </h4>
                  {toOrderItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setPoSelectedIds(
                          poSelectedIds.length === toOrderItems.length ? [] : toOrderItems.map((m) => m.id)
                        )
                      }
                      className="text-[11px] font-bold text-[#335DFF] cursor-pointer"
                    >
                      {poSelectedIds.length === toOrderItems.length ? 'Unselect all' : 'Select all'}
                    </button>
                  )}
                </div>

                {toOrderItems.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-slate-500">
                    No materials currently in <b>To Order</b>. Add materials via New Task or + Add Material.
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-52 overflow-y-auto">
                    {toOrderItems.map((item) => {
                      const checked = poSelectedIds.includes(item.id);
                      return (
                        <label
                          key={item.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 hover:bg-slate-50 cursor-pointer"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setPoSelectedIds((prev) =>
                                  checked ? prev.filter((id) => id !== item.id) : [...prev, item.id]
                                )
                              }
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 truncate">
                                {item.type} {item.size ? `(${item.size})` : ''}
                              </p>
                              {item.location && (
                                <p className="text-[10px] text-slate-500 truncate">Location: {item.location}</p>
                              )}
                            </div>
                          </div>
                          <span className="font-extrabold text-slate-800 whitespace-nowrap">{item.quantity}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-600 mb-1">Delivery / Supplier Notes</label>
                <textarea
                  rows={2}
                  value={poForm.notes}
                  onChange={(e) => setPoForm({ ...poForm, notes: e.target.value })}
                  placeholder="Boom truck required, call superintendent 30 min prior..."
                  className="w-full px-3 py-1.5 border rounded-lg"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0 print:hidden">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const text = buildPoText();
                    if (navigator.clipboard) {
                      navigator.clipboard.writeText(text).then(() => showToast('Order text copied for Email / WhatsApp!'));
                    } else {
                      showToast('Copy not supported on this browser.', 'error');
                    }
                  }}
                  className="px-3 py-2 text-xs font-bold bg-white border border-slate-300 rounded-xl hover:bg-slate-100 cursor-pointer"
                >
                  Copy Text
                </button>
                <button
                  type="button"
                  onClick={() => {
                    exportCSV(
                      `${poForm.poNumber || 'supplier-order'}.csv`,
                      ['Job Site', 'PO Number', 'Supplier', 'Material', 'Size', 'Qty', 'Location', 'Needed By'],
                      selectedPoItems.map((m) => [
                        currentProject?.name || '',
                        poForm.poNumber,
                        poForm.supplier,
                        m.type,
                        m.size || '',
                        m.quantity,
                        m.location || '',
                        poForm.deliveryDate,
                      ])
                    );
                  }}
                  className="px-3 py-2 text-xs font-bold bg-white border border-slate-300 rounded-xl hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Download size={13} /> CSV
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-2 text-xs font-bold bg-white border border-slate-300 rounded-xl hover:bg-slate-100 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Printer size={13} /> Print / PDF
                </button>
              </div>
              <button
                type="button"
                onClick={handleConfirmPoToOrdered}
                disabled={selectedPoItems.length === 0}
                className="px-4 py-2 text-xs font-extrabold bg-[#335DFF] hover:bg-[#254CE6] disabled:opacity-50 text-white rounded-xl cursor-pointer"
              >
                Confirm &amp; Move to Ordered
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 print:hidden">
          <CheckCircle2 size={14} className="text-emerald-400" /> {toast.msg}
        </div>
      )}
    </div>
  );
}
