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

  const [allPins, setAllPins] = useState(() => {
    const saved = readLocal(STORAGE_KEYS.pins, []);
    return saved.map((p) => (p.projectId ? p : { ...p, projectId: DEFAULT_PROJECT_ID }));
  });

  const [jobProgressMap, setJobProgressMap] = useState(() => {
    const savedMap = readLocal(STORAGE_KEYS.jobProgressMap, null);
    if (savedMap && typeof savedMap === 'object') return savedMap;
    const legacy = readLocal(STORAGE_KEYS.jobProgressLegacy, DEFAULT_JOB_PROGRESS);
    return { [DEFAULT_PROJECT_ID]: legacy };
  });

  // Save to localStorage
  useEffect(() => writeLocal(STORAGE_KEYS.projects, projects), [projects]);
  useEffect(() => writeLocal(STORAGE_KEYS.selectedProject, selectedProjectId), [selectedProjectId]);
  useEffect(() => writeLocal(STORAGE_KEYS.categories, categories), [categories]);
  useEffect(() => writeLocal(STORAGE_KEYS.tasks, allTasks), [allTasks]);
  useEffect(() => writeLocal(STORAGE_KEYS.employees, employees), [employees]);
  useEffect(() => writeLocal(STORAGE_KEYS.inventory, allInventory), [allInventory]);
  useEffect(() => writeLocal(STORAGE_KEYS.materialLogs, allMaterialLogs), [allMaterialLogs]);
  useEffect(() => writeLocal(STORAGE_KEYS.todos, allTodos), [allTodos]);
  useEffect(() => writeLocal(STORAGE_KEYS.blueprints, allBlueprints), [allBlueprints]);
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
  const [empSearch, setEmpSearch] = useState('');
  const [empRoleFilter, setEmpRoleFilter] = useState('All');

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

  // ============================================================================
  // PROJECT / JOB SITE HANDLERS
  // ============================================================================
  const handleCreateProject = (e) => {
    e.preventDefault();
    if (!newProjectForm.name.trim()) return;
    const newProj = {
      id: genId('proj'),
      name: newProjectForm.name.trim(),
      address: newProjectForm.address.trim(),
      createdAt: new Date().toISOString(),
    };
    setProjects((prev) => [...prev, newProj]);
    setJobProgressMap((prev) => ({
      ...prev,
      [newProj.id]: createEmptyJobProgress(newProj.name, newProj.address),
    }));
    setSelectedProjectId(newProj.id);
    setNewProjectForm({ name: '', address: '' });
    setShowProjectModal(false);
    setDetailTaskId(null);
    showToast(`Job site "${newProj.name}" created!`);
  };

  // ============================================================================
  // TASK & MATERIAL HANDLERS
  // ============================================================================
  const addInventoryItem = (newItem, skipLog = false) => {
    setInventory((prev) => {
      const idx = prev.findIndex(
        (m) =>
          m.status === newItem.status &&
          normalizeKey(m.type) === normalizeKey(newItem.type) &&
          normalizeKey(m.size) === normalizeKey(newItem.size)
      );
      if (idx === -1) {
        return [{ id: genId('inv'), projectId: selectedProjectId, ...newItem, createdAt: new Date().toISOString() }, ...prev];
      }
      const existing = prev[idx];
      const a = parseQtyParts(existing.quantity);
      const b = parseQtyParts(newItem.quantity);
      const mergedQty = formatQty(a.num + b.num, a.unit || b.unit);
      const mergedLoc =
        newItem.location && !String(existing.location || '').toLowerCase().includes(newItem.location.toLowerCase())
          ? existing.location
            ? `${existing.location}, ${newItem.location}`
            : newItem.location
          : existing.location || newItem.location || '';
      const next = [...prev];
      next[idx] = {
        ...existing,
        quantity: mergedQty,
        location: mergedLoc,
        poNumber: newItem.poNumber || existing.poNumber || '',
      };
      return next;
    });
    if (!skipLog) {
      const actionMap = {
        to_order: 'Added to Order',
        ordered: 'Ordered',
        on_site: 'Received on Jobsite',
        leftover: 'Moved to Leftover',
      };
      logMaterialAction(actionMap[newItem.status] || 'Updated', newItem);
    }
  };

  const openNewTask = (defaultStatus = 'Ready to Start') => {
    setEditingTask(null);
    setTaskForm({
      title: '',
      stage: categories[0] || 'Layout',
      area: '',
      status: defaultStatus,
      priority: 'Medium',
      assignee: '',
      dueDate: '',
      notes: '',
      materials: [],
      leftoverMaterials: [],
    });
    setTaskMatInput({ type: '', size: '', quantity: '1 pcs' });
    setShowTaskModal(true);
  };

  const openEditTask = (task) => {
    setEditingTask(task);
    setTaskForm({
      title: task.title || '',
      stage: task.stage || categories[0] || 'Layout',
      area: task.area || '',
      status: task.status || 'Ready to Start',
      priority: task.priority || 'Medium',
      assignee: task.assignee || '',
      dueDate: task.dueDate || '',
      notes: task.notes || '',
      materials: task.materials || [],
      leftoverMaterials: task.leftoverMaterials || [],
    });
    setTaskMatInput({ type: '', size: '', quantity: '1 pcs' });
    setShowTaskModal(true);
  };

  const handleAddMatToTaskForm = () => {
    if (!taskMatInput.type.trim() || !taskMatInput.quantity.trim()) return;
    const isLeftover = taskForm.status === 'Completed';
    const field = isLeftover ? 'leftoverMaterials' : 'materials';
    setTaskForm((prev) => {
      const list = prev[field] || [];
      const idx = list.findIndex(
        (m) =>
          normalizeKey(m.type) === normalizeKey(taskMatInput.type) &&
          normalizeKey(m.size) === normalizeKey(taskMatInput.size)
      );
      if (idx === -1) {
        return {
          ...prev,
          [field]: [
            ...list,
            {
              id: genId('tm'),
              type: taskMatInput.type.trim(),
              size: taskMatInput.size.trim(),
              quantity: taskMatInput.quantity.trim(),
            },
          ],
        };
      }
      const nextList = [...list];
      const a = parseQtyParts(nextList[idx].quantity);
      const b = parseQtyParts(taskMatInput.quantity);
      nextList[idx] = { ...nextList[idx], quantity: formatQty(a.num + b.num, a.unit || b.unit) };
      return { ...prev, [field]: nextList };
    });
    setTaskMatInput({ type: '', size: '', quantity: '1 pcs' });
  };

  const handleSaveTask = (e) => {
    e.preventDefault();
    if (!taskForm.title.trim()) return;
    const areaVal = taskForm.area.trim() || 'General Area';

    const pendingMaterials = [...(taskForm.materials || [])];
    const pendingLeftovers = [...(taskForm.leftoverMaterials || [])];
    if (taskMatInput.type.trim() && taskMatInput.quantity.trim()) {
      const entry = {
        id: genId('tm'),
        type: taskMatInput.type.trim(),
        size: taskMatInput.size.trim(),
        quantity: taskMatInput.quantity.trim(),
      };
      if (taskForm.status === 'Completed') {
        pendingLeftovers.push(entry);
      } else {
        pendingMaterials.push(entry);
      }
    }

    const finalForm = {
      ...taskForm,
      title: taskForm.title.trim(),
      area: areaVal,
      materials: pendingMaterials,
      leftoverMaterials: pendingLeftovers,
    };

    if (editingTask) {
      const prevMatKeys = new Set(
        (editingTask.materials || []).map((m) => `${normalizeKey(m.type)}|${normalizeKey(m.size)}|${normalizeKey(m.quantity)}`)
      );
      const prevLeftKeys = new Set(
        (editingTask.leftoverMaterials || []).map((m) => `${normalizeKey(m.type)}|${normalizeKey(m.size)}|${normalizeKey(m.quantity)}`)
      );

      setTasks((prev) => prev.map((t) => (t.id === editingTask.id ? { ...t, ...finalForm } : t)));

      pendingMaterials.forEach((m) => {
        const key = `${normalizeKey(m.type)}|${normalizeKey(m.size)}|${normalizeKey(m.quantity)}`;
        if (!prevMatKeys.has(key)) {
          addInventoryItem({
            type: m.type,
            size: m.size,
            quantity: m.quantity,
            location: areaVal,
            status: 'to_order',
            taskId: editingTask.id,
            taskTitle: finalForm.title,
          });
        }
      });
      pendingLeftovers.forEach((m) => {
        const key = `${normalizeKey(m.type)}|${normalizeKey(m.size)}|${normalizeKey(m.quantity)}`;
        if (!prevLeftKeys.has(key)) {
          addInventoryItem({
            type: m.type,
            size: m.size,
            quantity: m.quantity,
            location: areaVal,
            status: 'leftover',
            taskId: editingTask.id,
            taskTitle: finalForm.title,
          });
        }
      });
      showToast('Task updated!');
    } else {
      const createdId = genId('task');
      const newTask = {
        id: createdId,
        projectId: selectedProjectId,
        ...finalForm,
        photos: [],
        createdAt: new Date().toISOString(),
      };
      setTasks((prev) => [newTask, ...prev]);

      pendingMaterials.forEach((m) => {
        addInventoryItem({
          type: m.type,
          size: m.size,
          quantity: m.quantity,
          location: areaVal,
          status: 'to_order',
          taskId: createdId,
          taskTitle: newTask.title,
        });
      });

      pendingLeftovers.forEach((m) => {
        addInventoryItem({
          type: m.type,
          size: m.size,
          quantity: m.quantity,
          location: areaVal,
          status: 'leftover',
          taskId: createdId,
          taskTitle: newTask.title,
        });
      });

      showToast(
        pendingMaterials.length > 0
          ? 'Task created & materials sent to To Order!'
          : 'Task created!'
      );
    }
    setTaskMatInput({ type: '', size: '', quantity: '1 pcs' });
    setShowTaskModal(false);
    setEditingTask(null);
  };

  const handleMoveInventory = (item, targetStatus, extra = {}) => {
    setInventory((prev) => prev.filter((m) => m.id !== item.id));
    addInventoryItem({ ...item, status: targetStatus, ...extra }, true);
    const labelMap = {
      to_order: 'Moved to To Order',
      ordered: extra.poNumber ? `Ordered (${extra.poNumber})` : 'Marked Ordered',
      on_site: 'Received on Jobsite',
      leftover: 'Moved to Leftover',
    };
    logMaterialAction(labelMap[targetStatus] || 'Moved', { ...item, ...extra });
    showToast(labelMap[targetStatus] || 'Updated!');
  };

  const openPoModal = () => {
    const num = `PO-${new Date().getFullYear()}-${String(Math.floor(100 + Math.random() * 900))}`;
    setPoForm((prev) => ({
      ...prev,
      poNumber: prev.poNumber || num,
      deliveryAddress: prev.deliveryAddress || currentProject?.address || jobProgress.meta.address || '',
      requestedBy: prev.requestedBy || jobProgress.meta.preparedBy || 'Vision Drywall',
    }));
    setPoSelectedIds(toOrderItems.map((m) => m.id));
    setShowPoModal(true);
  };

  const selectedPoItems = useMemo(
    () => toOrderItems.filter((m) => poSelectedIds.includes(m.id)),
    [toOrderItems, poSelectedIds]
  );

  const buildPoText = () => {
    const lines = [
      `PURCHASE ORDER: ${poForm.poNumber}`,
      `Job Site: ${currentProject?.name || jobProgress.meta.project || 'Vision Drywall'}`,
      poForm.supplier ? `Supplier: ${poForm.supplier}` : null,
      poForm.contact ? `Contact: ${poForm.contact}` : null,
      poForm.deliveryAddress ? `Delivery Address: ${poForm.deliveryAddress}` : null,
      poForm.deliveryDate ? `Needed By: ${poForm.deliveryDate}` : null,
      poForm.requestedBy ? `Requested By: ${poForm.requestedBy}` : null,
      '',
      'MATERIALS:',
      ...selectedPoItems.map(
        (m, i) =>
          `${i + 1}. ${m.type}${m.size ? ` (${m.size})` : ''} — Qty: ${m.quantity}${m.location ? ` | Area: ${m.location}` : ''}`
      ),
      poForm.notes ? `\nNotes: ${poForm.notes}` : null,
    ].filter(Boolean);
    return lines.join('\n');
  };

  const handleConfirmPoToOrdered = () => {
    if (selectedPoItems.length === 0) {
      showToast('Select at least one material to order.', 'error');
      return;
    }
    selectedPoItems.forEach((item) => {
      handleMoveInventory(item, 'ordered', {
        poNumber: poForm.poNumber,
        supplier: poForm.supplier,
      });
    });
    setShowPoModal(false);
    setMatTab('ordered');
    showToast(`${selectedPoItems.length} item(s) moved to Ordered (${poForm.poNumber})!`);
  };

  const handleAdjustInventoryQty = (item, delta) => {
    const newQty = adjustQtyString(item.quantity, delta);
    setInventory((prev) => prev.map((m) => (m.id === item.id ? { ...m, quantity: newQty } : m)));
    if (delta < 0) {
      const { unit } = parseQtyParts(item.quantity);
      logMaterialAction('Used on Site', item, `${Math.abs(delta)} ${unit}`.trim());
    }
  };

  const handleUpdateInventoryLocation = (item, newLocation) => {
    setInventory((prev) => prev.map((m) => (m.id === item.id ? { ...m, location: newLocation } : m)));
  };

  const handleSaveManualMaterial = (e) => {
    e.preventDefault();
    if (!addMatForm.type.trim() || !addMatForm.quantity.trim()) return;
    addInventoryItem({
      type: addMatForm.type.trim(),
      size: addMatForm.size.trim(),
      quantity: addMatForm.quantity.trim(),
      location: addMatForm.location.trim(),
      status: addMatForm.status,
      taskTitle: 'Manual Entry',
    });
    setAddMatForm({ type: '', size: '', quantity: '1 pcs', location: '', status: 'to_order' });
    setShowAddMatModal(false);
    showToast('Material added!');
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
    const cleaned = {
      ...empForm,
      name: empForm.name.trim(),
      company: empForm.company.trim(),
      address: empForm.address.trim(),
      phone: empForm.phone.trim(),
      payRate: empForm.payRate.trim(),
      experience: empForm.experience.trim(),
    };
    if (editingEmp) {
      setEmployees((prev) =>
        prev.map((emp) => (emp.id === editingEmp.id ? { ...emp, ...cleaned } : emp))
      );
      showToast('Employee updated!');
    } else {
      setEmployees((prev) => [{ id: genId('emp'), ...cleaned }, ...prev]);
      showToast('Employee added!');
    }
    setShowEmpModal(false);
    setEditingEmp(null);
  };

  // ============================================================================
  // RENDER: DASHBOARD / OVERVIEW
  // ============================================================================
  const renderDashboard = () => (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Overview</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {currentProject?.name || 'Vision Drywall'} {currentProject?.address ? `• ${currentProject.address}` : ''}
          </p>
        </div>
        <button
          onClick={() => openNewTask()}
          className="inline-flex items-center gap-1.5 bg-[#335DFF] hover:bg-[#254CE6] text-white font-bold text-sm px-4 py-2.5 rounded-xl cursor-pointer"
        >
          <Plus size={18} /> New Task
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-slate-900 text-white rounded-2xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-300 font-semibold">
            <span>Overall Progress</span>
            <span className="text-[#335DFF] bg-white px-2 py-0.5 rounded-full font-extrabold">
              {stats.pct}%
            </span>
          </div>
          <p className="text-3xl font-extrabold mt-2">{stats.pct}%</p>
          <div className="w-full h-2 bg-slate-700 rounded-full mt-2 overflow-hidden">
            <div className="h-full bg-[#335DFF] rounded-full transition-all" style={{ width: `${stats.pct}%` }} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-semibold text-slate-500">Total Tasks</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">{stats.total}</p>
          <p className="text-[11px] text-slate-400 mt-1">{stats.ready} ready to start</p>
        </div>

        <div className="bg-white border border-blue-200 rounded-2xl p-4">
          <p className="text-xs font-semibold text-blue-700">In Progress</p>
          <p className="text-3xl font-extrabold text-blue-700 mt-2">{stats.inProg}</p>
          <p className="text-[11px] text-blue-500 mt-1">Active on site</p>
        </div>

        <div className="bg-white border border-emerald-200 rounded-2xl p-4">
          <p className="text-xs font-semibold text-emerald-700">Completed</p>
          <p className="text-3xl font-extrabold text-emerald-700 mt-2">{stats.done}</p>
          <p className="text-[11px] text-emerald-600 mt-1">{toOrderCount} material(s) to order</p>
        </div>
      </div>

      {/* Stage Cards */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <h2 className="text-base font-extrabold text-slate-900">Progress by Category</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {stats.byStage.map((s) => (
            <button
              key={s.stage}
              onClick={() => {
                setFilterStage(s.stage);
                setActiveTab('tasks');
              }}
              className="text-left p-3.5 rounded-xl border border-slate-200 hover:border-[#335DFF] bg-slate-50/60 transition cursor-pointer"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-extrabold text-slate-900">{s.stage}</span>
                <span
                  className="text-[11px] font-extrabold px-2 py-0.5 rounded-full text-white"
                  style={{ backgroundColor: getStageColor(s.stage) }}
                >
                  {s.pct}%
                </span>
              </div>
              <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${s.pct}%`, backgroundColor: getStageColor(s.stage) }}
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5">
                {s.done}/{s.total} completed
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  // ============================================================================
  // RENDER: TASK BOARD
  // ============================================================================
  const renderTaskCard = (task) => {
    const meta = STATUS_META[task.status] || STATUS_META['Ready to Start'];
    return (
      <div
        key={task.id}
        onClick={() => setDetailTaskId(task.id)}
        className="bg-white border border-slate-200 rounded-xl p-3.5 hover:border-[#335DFF] transition cursor-pointer space-y-2"
      >
        <div className="flex items-start justify-between gap-2">
          <span
            className="text-[10px] font-extrabold text-white px-2 py-0.5 rounded-full"
            style={{ backgroundColor: getStageColor(task.stage) }}
          >
            {task.stage}
          </span>
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => openEditTask(task)} className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer"><Edit3 size={13} /></button>
            <button onClick={() => setTasks((prev) => prev.filter((x) => x.id !== task.id))} className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"><Trash2 size={13} /></button>
          </div>
        </div>
        <h4 className="text-sm font-extrabold text-slate-900">{task.title}</h4>
        <p className="text-[11px] text-slate-500 flex items-center gap-1">
          <MapPin size={11} /> {task.area}
        </p>
        {task.assignee && (
          <p className="text-[11px] font-semibold text-slate-700">
            {task.status === 'Completed' ? 'Completed by:' : 'Assigned:'} {task.assignee}
          </p>
        )}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${meta.bg} ${meta.text} ${meta.border}`}>
            {meta.short}
          </span>
          <div className="flex gap-1">
            {STATUSES.map((st) => (
              <button
                key={st}
                onClick={() => setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status: st } : t)))}
                className={`text-[9px] font-bold px-1.5 py-0.5 rounded cursor-pointer ${
                  task.status === st ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
              >
                {STATUS_META[st].short}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderTasks = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Task Board</h1>
          <p className="text-xs text-slate-500">{currentProject?.name} • Send materials straight to To Order</p>
        </div>
        <button
          onClick={() => openNewTask()}
          className="inline-flex items-center gap-1.5 bg-[#335DFF] hover:bg-[#254CE6] text-white font-bold text-sm px-4 py-2.5 rounded-xl cursor-pointer"
        >
          <Plus size={18} /> New Task
        </button>
      </div>

      {/* Filters & View Toggle */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[160px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={taskSearch}
              onChange={(e) => setTaskSearch(e.target.value)}
              placeholder="Search task, area or employee..."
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
          <button
            onClick={() => setShowCatModal(true)}
            className="text-xs font-bold px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 cursor-pointer"
          >
            + Categories
          </button>
        </div>
        <div className="inline-flex bg-slate-100 p-1 rounded-lg">
          <button
            onClick={() => setTaskViewMode('kanban')}
            className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer ${
              taskViewMode === 'kanban' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'
            }`}
          >
            <LayoutGrid size={13} /> Cards
          </button>
          <button
            onClick={() => setTaskViewMode('list')}
            className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer ${
              taskViewMode === 'list' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'
            }`}
          >
            <List size={13} /> List
          </button>
        </div>
      </div>

      {taskViewMode === 'kanban' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          {STATUSES.map((status) => {
            const colTasks = filteredTasks.filter((t) => t.status === status);
            return (
              <div key={status} className="bg-slate-100 border border-slate-200 rounded-2xl p-3 space-y-3 min-h-[200px]">
                <div className="flex items-center justify-between px-1">
                  <span className="text-sm font-extrabold text-slate-900">{status} ({colTasks.length})</span>
                  <button onClick={() => openNewTask(status)} className="p-1 rounded-lg hover:bg-white cursor-pointer">
                    <Plus size={16} />
                  </button>
                </div>
                {colTasks.length === 0 ? (
                  <div className="border-2 border-dashed border-slate-300 rounded-xl p-5 text-center text-xs text-slate-400">
                    No tasks
                  </div>
                ) : (
                  <div className="space-y-2.5">{colTasks.map(renderTaskCard)}</div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto shrink-0">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Task</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTasks.map((task) => (
                <tr key={task.id} onClick={() => setDetailTaskId(task.id)} className="hover:bg-slate-50 cursor-pointer">
                  <td className="px-4 py-3 font-bold text-slate-900">{task.title}</td>
                  <td className="px-4 py-3">{task.stage}</td>
                  <td className="px-4 py-3 text-slate-600">{task.area}</td>
                  <td className="px-4 py-3 font-semibold">{task.status}</td>
                  <td className="px-4 py-3 text-slate-600">{task.assignee || '—'}</td>
                  <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => openEditTask(task)} className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer"><Edit3 size={13} /></button>
                    <button onClick={() => setTasks((prev) => prev.filter((x) => x.id !== task.id))} className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"><Trash2 size={13} /></button>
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
  // RENDER: MATERIALS (TO ORDER | ORDERED | ON JOBSITE | LEFTOVER)
  // ============================================================================
  const materialTabs = [
    { id: 'to_order', label: 'To Order', count: inventory.filter((m) => m.status === 'to_order').length, activeCls: 'bg-amber-500 text-slate-950' },
    { id: 'ordered', label: 'Ordered', count: inventory.filter((m) => m.status === 'ordered').length, activeCls: 'bg-[#335DFF] text-white' },
    { id: 'on_site', label: 'On Jobsite', count: inventory.filter((m) => m.status === 'on_site').length, activeCls: 'bg-emerald-600 text-white' },
    { id: 'leftover', label: 'Leftover', count: inventory.filter((m) => m.status === 'leftover').length, activeCls: 'bg-slate-800 text-white' },
  ];

  const renderMaterials = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Materials</h1>
          <p className="text-xs text-slate-500">{currentProject?.name} • To Order → Ordered (PO) → On Jobsite → Leftover</p>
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
              setAddMatForm({
                type: '',
                size: '',
                quantity: '1 pcs',
                location: '',
                status: matTab,
              });
              setShowAddMatModal(true);
            }}
            className="inline-flex items-center gap-1.5 bg-[#335DFF] hover:bg-[#254CE6] text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-xl cursor-pointer"
          >
            <Plus size={18} /> Add Material
          </button>
        </div>
      </div>

      {/* 4 Split Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {materialTabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setMatTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition cursor-pointer ${
              matTab === t.id ? t.activeCls : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label} ({t.count})
          </button>
        ))}
      </div>

      {/* Search + Cards/List toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl p-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={matSearch}
            onChange={(e) => setMatSearch(e.target.value)}
            placeholder="Search material, size, location or PO..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
          />
        </div>
        <div className="inline-flex bg-slate-100 p-1 rounded-lg">
          <button
            onClick={() => setMatViewMode('cards')}
            className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer ${
              matViewMode === 'cards' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'
            }`}
          >
            <LayoutGrid size={13} /> Cards
          </button>
          <button
            onClick={() => setMatViewMode('list')}
            className={`px-2.5 py-1 rounded-md text-xs font-bold flex items-center gap-1 cursor-pointer ${
              matViewMode === 'list' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'
            }`}
          >
            <List size={13} /> List
          </button>
        </div>
      </div>

      {groupedInventory.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
          No materials in this section yet.
        </div>
      ) : matViewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {groupedInventory.map((grp) => (
            <div key={grp.key} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900">{grp.type}</h3>
              <div className="space-y-2">
                {grp.items.map((item) => (
                  <div key={item.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-slate-800">
                          Size: {item.size || 'Standard'}
                        </span>
                        {item.poNumber && (
                          <span className="ml-2 text-[10px] font-bold bg-blue-100 text-[#335DFF] px-1.5 py-0.5 rounded">
                            {item.poNumber}
                          </span>
                        )}
                        <div className="flex items-center gap-1 mt-1">
                          <MapPin size={11} className="text-slate-400 shrink-0" />
                          <input
                            value={item.location || ''}
                            onChange={(e) => handleUpdateInventoryLocation(item, e.target.value)}
                            onBlur={() => {
                              if (item.location) {
                                logMaterialAction('Location Updated', item, item.quantity);
                              }
                            }}
                            placeholder="Set location..."
                            className="text-[11px] text-slate-700 bg-white/80 hover:bg-white focus:bg-white border border-transparent hover:border-slate-300 focus:border-[#335DFF] rounded px-1.5 py-0.5 w-44 sm:w-52 focus:outline-none transition"
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleAdjustInventoryQty(item, -1)}
                          className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center hover:bg-red-50 cursor-pointer"
                          title="Decrease used quantity"
                        >
                          <Minus size={13} />
                        </button>
                        <span className="text-xs font-extrabold min-w-[64px] text-center">{item.quantity}</span>
                        <button
                          onClick={() => handleAdjustInventoryQty(item, 1)}
                          className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center hover:bg-emerald-50 cursor-pointer"
                          title="Add quantity"
                        >
                          <Plus size={13} />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {item.status === 'to_order' && (
                          <button
                            onClick={() => handleMoveInventory(item, 'ordered')}
                            className="inline-flex items-center gap-1 text-[11px] font-bold bg-[#335DFF] text-white px-2.5 py-1 rounded-lg cursor-pointer"
                          >
                            <Check size={12} /> OK — Mark Ordered
                          </button>
                        )}
                        {item.status === 'ordered' && (
                          <>
                            <button
                              onClick={() => handleMoveInventory(item, 'to_order')}
                              className="inline-flex items-center gap-1 text-[11px] font-bold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 px-2 py-1 rounded-lg cursor-pointer"
                              title="Return to To Order"
                            >
                              ← To Order
                            </button>
                            <button
                              onClick={() => handleMoveInventory(item, 'on_site')}
                              className="inline-flex items-center gap-1 text-[11px] font-bold bg-emerald-600 text-white px-2.5 py-1 rounded-lg cursor-pointer"
                            >
                              <Check size={12} /> OK — Arrived on Site
                            </button>
                          </>
                        )}
                        {item.status === 'on_site' && (
                          <>
                            <button
                              onClick={() => handleMoveInventory(item, 'ordered')}
                              className="inline-flex items-center gap-1 text-[11px] font-bold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 px-2 py-1 rounded-lg cursor-pointer"
                              title="Return to Ordered"
                            >
                              ← Ordered
                            </button>
                            <button
                              onClick={() => handleMoveInventory(item, 'leftover')}
                              className="inline-flex items-center gap-1 text-[11px] font-bold bg-slate-800 text-white px-2.5 py-1 rounded-lg cursor-pointer"
                            >
                              Move to Leftover
                            </button>
                          </>
                        )}
                        {item.status === 'leftover' && (
                          <button
                            onClick={() => handleMoveInventory(item, 'on_site')}
                            className="inline-flex items-center gap-1 text-[11px] font-bold bg-emerald-600 text-white px-2.5 py-1 rounded-lg cursor-pointer"
                          >
                            ← On Jobsite
                          </button>
                        )}
                      </div>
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
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto shrink-0">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Material</th>
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">PO #</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {groupedInventory.flatMap((g) => g.items).map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-900">{item.type}</td>
                  <td className="px-4 py-3 text-slate-600">{item.size || 'Standard'}</td>
                  <td className="px-4 py-3 text-slate-600">
                    <input
                      value={item.location || ''}
                      onChange={(e) => handleUpdateInventoryLocation(item, e.target.value)}
                      onBlur={() => {
                        if (item.location) {
                          logMaterialAction('Location Updated', item, item.quantity);
                        }
                      }}
                      placeholder="Set location..."
                      className="w-36 sm:w-44 text-xs text-slate-700 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-300 focus:border-[#335DFF] rounded px-1.5 py-1 focus:outline-none transition"
                    />
                  </td>
                  <td className="px-4 py-3 text-slate-600">{item.poNumber || '—'}</td>
                  <td className="px-4 py-3">
                    <div className="inline-flex items-center gap-1.5">
                      <button onClick={() => handleAdjustInventoryQty(item, -1)} className="w-6 h-6 border rounded flex items-center justify-center bg-white cursor-pointer"><Minus size={11} /></button>
                      <span className="font-bold min-w-[54px] text-center">{item.quantity}</span>
                      <button onClick={() => handleAdjustInventoryQty(item, 1)} className="w-6 h-6 border rounded flex items-center justify-center bg-white cursor-pointer"><Plus size={11} /></button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                    {item.status === 'to_order' && (
                      <button onClick={() => handleMoveInventory(item, 'ordered')} className="text-[11px] font-bold bg-[#335DFF] text-white px-2.5 py-1 rounded-lg cursor-pointer">
                        Mark Ordered
                      </button>
                    )}
                    {item.status === 'ordered' && (
                      <>
                        <button onClick={() => handleMoveInventory(item, 'to_order')} className="text-[11px] font-bold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 px-2 py-1 rounded-lg cursor-pointer">
                          ← To Order
                        </button>
                        <button onClick={() => handleMoveInventory(item, 'on_site')} className="text-[11px] font-bold bg-emerald-600 text-white px-2.5 py-1 rounded-lg cursor-pointer">
                          Arrived on Site
                        </button>
                      </>
                    )}
                    {item.status === 'on_site' && (
                      <>
                        <button onClick={() => handleMoveInventory(item, 'ordered')} className="text-[11px] font-bold bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 px-2 py-1 rounded-lg cursor-pointer">
                          ← Ordered
                        </button>
                        <button onClick={() => handleMoveInventory(item, 'leftover')} className="text-[11px] font-bold bg-slate-800 text-white px-2.5 py-1 rounded-lg cursor-pointer">
                          To Leftover
                        </button>
                      </>
                    )}
                    {item.status === 'leftover' && (
                      <button onClick={() => handleMoveInventory(item, 'on_site')} className="text-[11px] font-bold bg-emerald-600 text-white px-2.5 py-1 rounded-lg cursor-pointer">
                        ← On Jobsite
                      </button>
                    )}
                    <button onClick={() => setInventory((prev) => prev.filter((x) => x.id !== item.id))} className="text-slate-400 hover:text-red-600 cursor-pointer">
                      <Trash2 size={13} />
                    </button>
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
            onClick={() => {
              const headers = ['Floor / Area', ...JOB_PROGRESS_STAGES.map((s) => s.label), '%', 'Photo'];
              const rows = jobProgress.floors.map((fl) => [
                fl.name,
                ...JOB_PROGRESS_STAGES.map((s) => `${fl.cells[s.key]?.status || 'NS'} ${fl.cells[s.key]?.note || ''}`.trim()),
                `${getFloorPct(fl)}%`,
                fl.photoRef || '',
              ]);
              exportCSV(`progress-report-${(currentProject?.name || 'site').replace(/\s+/g, '-')}.csv`, headers, rows);
            }}
            className="inline-flex items-center gap-1.5 bg-[#335DFF] text-white font-bold text-xs px-3 py-2 rounded-xl cursor-pointer"
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* Metadata (Building / House / Job Details & Dates) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        {[
          ['project', 'Job / Building Name', 'text'],
          ['reportNo', 'Report # / Period', 'text'],
          ['reportDate', 'Report Date', 'date'],
          ['expectedDate', 'Expected Completion Date', 'date'],
          ['preparedBy', 'Prepared By / Role', 'text'],
          ['activeFloors', 'Active Floors / Areas', 'text'],
          ['tempRh', 'Ambient Temp / RH', 'text'],
          ['hoist', 'Hoist / Material Staging', 'text'],
        ].map(([key, label, inputType]) => (
          <div key={key}>
            <label className="block font-bold text-slate-500 mb-1">{label}</label>
            <input
              type={inputType}
              value={jobProgress.meta[key] || ''}
              onChange={(e) =>
                setJobProgress((p) => ({ ...p, meta: { ...p.meta, [key]: e.target.value } }))
              }
              className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg bg-slate-50 print:bg-white print:border-slate-300"
            />
          </div>
        ))}
      </div>

      {/* Floor-by-Floor Matrix */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Floor-by-Floor Progress Matrix</h2>
            <p className="text-[11px] text-slate-500">Tap any badge (NS → IP → QC → C) to update progress automatically</p>
          </div>
          <div className="flex items-center gap-2 print:hidden">
            <input
              value={newFloorName}
              onChange={(e) => setNewFloorName(e.target.value)}
              placeholder="New floor (e.g. Level 19)"
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
            />
            <button
              onClick={() => {
                if (!newFloorName.trim()) return;
                setJobProgress((prev) => ({
                  ...prev,
                  floors: [
                    {
                      id: genId('fl'),
                      name: newFloorName.trim(),
                      photoRef: '',
                      cells: Object.fromEntries(JOB_PROGRESS_STAGES.map((s) => [s.key, { status: 'NS', note: '' }])),
                    },
                    ...prev.floors,
                  ],
                }));
                setNewFloorName('');
              }}
              className="px-3 py-1.5 text-xs font-bold bg-[#335DFF] text-white rounded-lg cursor-pointer"
            >
              + Add Floor
            </button>
          </div>
        </div>

        {jobProgress.floors.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 border-2 border-dashed border-slate-200 rounded-xl">
            No floors added for this job site yet. Use &quot;+ Add Floor&quot; above to start tracking.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="px-3 py-2.5 font-bold">Floor / Zone</th>
                  {JOB_PROGRESS_STAGES.map((s) => (
                    <th key={s.key} className="px-3 py-2.5 font-bold">{s.label}</th>
                  ))}
                  <th className="px-3 py-2.5 font-bold text-right">%</th>
                  <th className="px-3 py-2.5 font-bold">Photo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {jobProgress.floors.map((fl) => (
                  <tr key={fl.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 font-extrabold text-slate-900 whitespace-nowrap">{fl.name}</td>
                    {JOB_PROGRESS_STAGES.map((s) => {
                      const cell = fl.cells[s.key] || { status: 'NS', note: '' };
                      const meta = JP_STATUS_META[cell.status] || JP_STATUS_META.NS;
                      return (
                        <td key={s.key} className="px-3 py-2.5 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => cycleFloorCell(fl.id, s.key)}
                              className={`text-[10px] font-extrabold px-2 py-0.5 rounded border cursor-pointer ${meta.cls}`}
                            >
                              {cell.status}
                            </button>
                            <input
                              value={cell.note || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                setJobProgress((p) => ({
                                  ...p,
                                  floors: p.floors.map((f) =>
                                    f.id === fl.id
                                      ? { ...f, cells: { ...f.cells, [s.key]: { ...f.cells[s.key], note: val } } }
                                      : f
                                  ),
                                }));
                              }}
                              placeholder="note"
                              className="w-16 text-[10px] px-1 py-0.5 border border-transparent hover:border-slate-200 focus:border-slate-300 rounded bg-transparent focus:bg-white focus:outline-none"
                            />
                          </div>
                        </td>
                      );
                    })}
                    <td className="px-3 py-2.5 text-right font-extrabold text-slate-900">{getFloorPct(fl)}%</td>
                    <td className="px-3 py-2.5">
                      <input
                        value={fl.photoRef || ''}
                        onChange={(e) =>
                          setJobProgress((p) => ({
                            ...p,
                            floors: p.floors.map((f) => (f.id === fl.id ? { ...f, photoRef: e.target.value } : f)),
                          }))
                        }
                        className="w-14 text-[11px] px-1.5 py-0.5 border border-slate-200 rounded bg-slate-50"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Blockers */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <h2 className="text-base font-extrabold text-slate-900">Blockers, RFIs &amp; Backcharges</h2>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 print:hidden">
          <input value={newBlocker.floor} onChange={(e) => setNewBlocker({ ...newBlocker, floor: e.target.value })} placeholder="Floor / Suite" className="px-2.5 py-1.5 text-xs border rounded-lg" />
          <input value={newBlocker.issue} onChange={(e) => setNewBlocker({ ...newBlocker, issue: e.target.value })} placeholder="Issue / Blocker" className="sm:col-span-2 px-2.5 py-1.5 text-xs border rounded-lg" />
          <input value={newBlocker.owner} onChange={(e) => setNewBlocker({ ...newBlocker, owner: e.target.value })} placeholder="Owner" className="px-2.5 py-1.5 text-xs border rounded-lg" />
          <button
            onClick={() => {
              if (!newBlocker.issue.trim()) return;
              setJobProgress((p) => ({
                ...p,
                blockers: [
                  ...p.blockers,
                  { id: `BLK-0${p.blockers.length + 1}`, ...newBlocker },
                ],
              }));
              setNewBlocker({ floor: '', issue: '', owner: '', targetDate: '', status: 'Open' });
            }}
            className="bg-slate-900 text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer"
          >
            + Add Blocker
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-3 py-2">ID</th>
                <th className="px-3 py-2">Floor / Suite</th>
                <th className="px-3 py-2">Issue</th>
                <th className="px-3 py-2">Owner</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2 text-right print:hidden"></th>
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
                      onClick={() =>
                        setJobProgress((p) => ({ ...p, blockers: p.blockers.filter((x) => x.id !== b.id) }))
                      }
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
      </div>

      {/* Sign-Off */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <label className="font-bold text-slate-500 block mb-1">Prepared By</label>
          <input value={jobProgress.signOff.preparedBy} onChange={(e) => setJobProgress((p) => ({ ...p, signOff: { ...p.signOff, preparedBy: e.target.value } }))} className="w-full px-2.5 py-1.5 border rounded-lg bg-slate-50" />
        </div>
        <div>
          <label className="font-bold text-slate-500 block mb-1">GC Site Super</label>
          <input value={jobProgress.signOff.gcSuper} onChange={(e) => setJobProgress((p) => ({ ...p, signOff: { ...p.signOff, gcSuper: e.target.value } }))} className="w-full px-2.5 py-1.5 border rounded-lg bg-slate-50" />
        </div>
        <div>
          <label className="font-bold text-slate-500 block mb-1">Date</label>
          <input type="date" value={jobProgress.signOff.date} onChange={(e) => setJobProgress((p) => ({ ...p, signOff: { ...p.signOff, date: e.target.value } }))} className="w-full px-2.5 py-1.5 border rounded-lg bg-slate-50" />
        </div>
      </div>
    </div>
  );

  // ============================================================================
  // RENDER: BLUEPRINTS
  // ============================================================================
  const currentBp = blueprints.find((b) => b.id === selectedBpId) || blueprints[0] || null;
  const bpPins = pins.filter((p) => currentBp && p.bpId === currentBp.id);

  const renderBlueprints = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Blueprints</h1>
          <p className="text-xs text-slate-500">{currentProject?.name} • Interactive floor plans with area pins</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={bpUploadRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const reader = new FileReader();
              reader.onload = () => {
                const newBp = { id: genId('bp'), projectId: selectedProjectId, name: file.name, url: reader.result };
                setBlueprints((prev) => [newBp, ...prev]);
                setSelectedBpId(newBp.id);
                showToast('Blueprint uploaded!');
              };
              reader.readAsDataURL(file);
            }}
          />
          <button
            onClick={() => bpUploadRef.current?.click()}
            className="inline-flex items-center gap-1.5 bg-white border border-slate-300 text-xs font-bold px-3 py-2 rounded-xl cursor-pointer"
          >
            <Upload size={14} /> Upload Plan
          </button>
          <button
            onClick={() => setAddPinMode((v) => !v)}
            disabled={!currentBp}
            className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl cursor-pointer disabled:opacity-50 ${
              addPinMode ? 'bg-amber-500 text-slate-950' : 'bg-[#335DFF] text-white'
            }`}
          >
            <MapPin size={14} /> {addPinMode ? 'Tap plan to drop pin' : 'Add Pin'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {blueprints.map((bp) => (
          <button
            key={bp.id}
            onClick={() => setSelectedBpId(bp.id)}
            className={`text-xs font-bold px-3 py-1.5 rounded-lg border cursor-pointer ${
              currentBp?.id === bp.id ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            {bp.name}
          </button>
        ))}
        {currentBp && (
          <div className="ml-auto flex items-center gap-1">
            <button onClick={() => setBpZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(1)))} className="p-1.5 bg-white border rounded-lg cursor-pointer"><ZoomOut size={14} /></button>
            <span className="text-xs font-bold px-2">{Math.round(bpZoom * 100)}%</span>
            <button onClick={() => setBpZoom((z) => Math.min(2, +(z + 0.2).toFixed(1)))} className="p-1.5 bg-white border rounded-lg cursor-pointer"><ZoomIn size={14} /></button>
          </div>
        )}
      </div>

      {!currentBp ? (
        <div className="bg-white border-2 border-dashed border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
          No blueprints uploaded for <b>{currentProject?.name}</b> yet. Click <b>Upload Plan</b> above to add one.
        </div>
      ) : (
        <div className="bg-slate-900 rounded-2xl overflow-auto border border-slate-700 p-2 max-h-[65vh]">
          <div
            className="relative inline-block origin-top-left cursor-crosshair"
            style={{ transform: `scale(${bpZoom})` }}
            onClick={(e) => {
              if (!addPinMode) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * 100;
              const y = ((e.clientY - rect.top) / rect.height) * 100;
              const label = `Pin #${bpPins.length + 1}`;
              setPins((prev) => [...prev, { id: genId('pin'), projectId: selectedProjectId, bpId: currentBp.id, x, y, label }]);
              setAddPinMode(false);
              showToast('Pin added!');
            }}
          >
            <img src={currentBp.url} alt={currentBp.name} className="max-w-full rounded-lg block" />
            {bpPins.map((p) => (
              <div
                key={p.id}
                style={{ left: `${p.x}%`, top: `${p.y}%` }}
                className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center"
              >
                <span className="bg-[#335DFF] text-white text-[9px] font-bold px-1.5 py-0.5 rounded shadow">{p.label}</span>
                <MapPin size={18} className="text-amber-400 fill-amber-400" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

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
              {(taskForm.status === 'In Progress' || taskForm.status === 'Completed') && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    {taskForm.status === 'Completed' ? 'Completed by' : 'Being done by'}
                  </label>
                  <select
                    value={taskForm.assignee}
                    onChange={(e) => setTaskForm({ ...taskForm, assignee: e.target.value })}
                    className="w-full px-3 py-2 text-xs border rounded-xl bg-white"
                  >
                    <option value="">Select employee...</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.name}>{emp.name} ({emp.role})</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Smart Material Picker */}
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 space-y-2">
                <p className="text-xs font-bold text-amber-900">
                  {taskForm.status === 'Completed' ? 'Leftover Materials' : 'Required Materials (sent to To Order)'}
                </p>
                <div className="grid grid-cols-12 gap-1.5">
                  <input
                    list="mat-types-dl"
                    value={taskMatInput.type}
                    onChange={(e) => setTaskMatInput((p) => ({ ...p, type: e.target.value }))}
                    placeholder="Material type"
                    className="col-span-5 px-2.5 py-1.5 text-xs bg-white border rounded-lg"
                  />
                  <datalist id="mat-types-dl">
                    {knownMaterialTypes.map((t) => <option key={t} value={t} />)}
                  </datalist>
                  <input
                    list="mat-sizes-dl"
                    value={taskMatInput.size}
                    onChange={(e) => setTaskMatInput((p) => ({ ...p, size: e.target.value }))}
                    placeholder="Size"
                    className="col-span-3 px-2.5 py-1.5 text-xs bg-white border rounded-lg"
                  />
                  <datalist id="mat-sizes-dl">
                    {getKnownSizesFor(taskMatInput.type).map((s) => <option key={s} value={s} />)}
                  </datalist>
                  <input
                    value={taskMatInput.quantity}
                    onChange={(e) => setTaskMatInput((p) => ({ ...p, quantity: e.target.value }))}
                    placeholder="Qty"
                    className="col-span-3 px-2.5 py-1.5 text-xs bg-white border rounded-lg"
                  />
                  <button type="button" onClick={handleAddMatToTaskForm} className="col-span-1 bg-slate-900 text-white rounded-lg flex items-center justify-center cursor-pointer">
                    <Plus size={14} />
                  </button>
                </div>
                {(taskForm[taskForm.status === 'Completed' ? 'leftoverMaterials' : 'materials'] || []).map((m) => (
                  <div key={m.id} className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-lg border text-xs">
                    <span><b>{m.type}</b> {m.size ? `(${m.size})` : ''} — {m.quantity}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const field = taskForm.status === 'Completed' ? 'leftoverMaterials' : 'materials';
                        setTaskForm((prev) => ({ ...prev, [field]: prev[field].filter((x) => x.id !== m.id) }));
                      }}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}
              </div>

              <textarea
                rows={2}
                value={taskForm.notes}
                onChange={(e) => setTaskForm({ ...taskForm, notes: e.target.value })}
                placeholder="Notes..."
                className="w-full px-3 py-2 text-xs border rounded-xl"
              />

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowTaskModal(false)} className="px-4 py-2 text-xs font-bold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 text-xs font-bold bg-[#335DFF] text-white rounded-xl cursor-pointer">
                  {editingTask ? 'Save Changes' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TASK DETAILS */}
      {detailTask && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ backgroundColor: getStageColor(detailTask.stage) }}>{detailTask.stage}</span>
                <h3 className="font-bold text-base mt-1">{detailTask.title}</h3>
                <p className="text-xs text-slate-300">{detailTask.area}</p>
              </div>
              <button onClick={() => setDetailTaskId(null)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="flex flex-wrap gap-2">
                {STATUSES.map((s) => (
                  <button
                    key={s}
                    onClick={() => setTasks((prev) => prev.map((t) => (t.id === detailTask.id ? { ...t, status: s } : t)))}
                    className={`px-3 py-1.5 rounded-lg font-bold border cursor-pointer ${
                      detailTask.status === s ? 'bg-[#335DFF] text-white border-[#335DFF]' : 'bg-white border-slate-200'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              {detailTask.assignee && <p><b>Employee:</b> {detailTask.assignee}</p>}
              {detailTask.notes && <p className="bg-slate-50 p-3 rounded-xl border">{detailTask.notes}</p>}
              <div className="flex justify-end gap-2 pt-2">
                <button onClick={() => { openEditTask(detailTask); setDetailTaskId(null); }} className="px-4 py-2 bg-slate-900 text-white font-bold rounded-xl cursor-pointer">Edit Task</button>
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
