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
  AlertCircle,
  Printer,
  Download,
  MapPin,
  User,
  Calendar,
  List,
  LayoutGrid,
  Minus,
  Check,
  Upload,
  ZoomIn,
  ZoomOut,
  Camera,
  Tag,
  WifiOff,
  Cloud,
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
  tasks: 'vision_drywall_ipad_tasks_v2',
  todos: 'vision_drywall_ipad_todos_v2',
  pins: 'vision_drywall_ipad_pins_v2',
  blueprints: 'vision_drywall_ipad_blueprints_v2',
  categories: 'vision_drywall_ipad_categories_v2',
  employees: 'vision_drywall_ipad_employees_v2',
  inventory: 'vision_drywall_ipad_inventory_v2',
  materialLogs: 'vision_drywall_ipad_mat_logs_v2',
  jobProgress: 'vision_drywall_ipad_job_progress_v2',
};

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

const DEFAULT_JOB_PROGRESS = {
  meta: {
    project: 'Vision Drywall — Tower A',
    reportNo: 'Report #14 — Dec 17–23, 2026',
    address: '',
    preparedBy: 'Site Superintendent',
    activeFloors: 'Levels 14–18',
    tempRh: '19°C / 42% RH',
    subcontractor: 'Vision Drywall',
    hoist: '',
  },
  summary: {
    overall: '',
    milestone: '',
    risk: '',
  },
  production: {
    sheetsHung: '',
    finishingNotes: '',
    concealedCheck: 'Confirm room/wall photo naming and floor-plan pins before closing cavities.',
  },
  lookahead: {
    priority1: '',
    priority2: '',
    punchNotes: '',
  },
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

  // Persisted Data
  const [categories, setCategories] = useState(() => readLocal(STORAGE_KEYS.categories, DEFAULT_CATEGORIES));
  const [tasks, setTasks] = useState(() =>
    readLocal(STORAGE_KEYS.tasks, [
      {
        id: 't-1',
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
    ])
  );
  const [employees, setEmployees] = useState(() =>
    readLocal(STORAGE_KEYS.employees, [
      { id: 'emp-1', name: 'Carlos Mendes', role: 'Foreman', phone: '' },
      { id: 'emp-2', name: 'Marcos Silva', role: 'Framer', phone: '' },
      { id: 'emp-3', name: 'John Peter', role: 'Boardman', phone: '' },
    ])
  );
  const [inventory, setInventory] = useState(() =>
    readLocal(STORAGE_KEYS.inventory, [
      {
        id: 'inv-1',
        type: 'Drywall - 5/8 type X',
        size: "10'",
        quantity: '10 sheets',
        location: '2nd Floor - Main Corridor',
        status: 'to_order', // to_order | ordered | on_site
        taskId: 't-1',
        taskTitle: 'Hang 5/8" Type X drywall boards',
        createdAt: new Date().toISOString(),
      },
    ])
  );
  const [materialLogs, setMaterialLogs] = useState(() => readLocal(STORAGE_KEYS.materialLogs, []));
  const [todos, setTodos] = useState(() =>
    readLocal(STORAGE_KEYS.todos, [
      {
        id: 'td-1',
        title: 'Release Checklist - 2nd Floor',
        stage: 'Drywall',
        items: [
          { id: 'ti-1', text: 'Check metal backing for TV mounts', done: true },
          { id: 'ti-2', text: 'In-wall photo inspection before closing wall', done: false },
        ],
      },
    ])
  );
  const [blueprints, setBlueprints] = useState(() =>
    readLocal(STORAGE_KEYS.blueprints, [
      { id: 'bp-sample', name: '3rd Floor Plan (Sample)', url: createSampleBlueprint() },
    ])
  );
  const [pins, setPins] = useState(() => readLocal(STORAGE_KEYS.pins, []));
  const [jobProgress, setJobProgress] = useState(() => readLocal(STORAGE_KEYS.jobProgress, DEFAULT_JOB_PROGRESS));

  // Save to localStorage
  useEffect(() => writeLocal(STORAGE_KEYS.categories, categories), [categories]);
  useEffect(() => writeLocal(STORAGE_KEYS.tasks, tasks), [tasks]);
  useEffect(() => writeLocal(STORAGE_KEYS.employees, employees), [employees]);
  useEffect(() => writeLocal(STORAGE_KEYS.inventory, inventory), [inventory]);
  useEffect(() => writeLocal(STORAGE_KEYS.materialLogs, materialLogs), [materialLogs]);
  useEffect(() => writeLocal(STORAGE_KEYS.todos, todos), [todos]);
  useEffect(() => writeLocal(STORAGE_KEYS.blueprints, blueprints), [blueprints]);
  useEffect(() => writeLocal(STORAGE_KEYS.pins, pins), [pins]);
  useEffect(() => writeLocal(STORAGE_KEYS.jobProgress, jobProgress), [jobProgress]);

  // UI View States (Cards / List for all tabs)
  const [taskViewMode, setTaskViewMode] = useState('kanban'); // kanban | list
  const [matMainTab, setMatMainTab] = useState('orders'); // orders | jobsite
  const [matOrderSubTab, setMatOrderSubTab] = useState('to_order'); // to_order | ordered
  const [matViewMode, setMatViewMode] = useState('cards'); // cards | list
  const [empViewMode, setEmpViewMode] = useState('cards'); // cards | list
  const [todoViewMode, setTodoViewMode] = useState('cards'); // cards | list

  // Filters
  const [taskSearch, setTaskSearch] = useState('');
  const [filterStage, setFilterStage] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [matSearch, setMatSearch] = useState('');
  const [empSearch, setEmpSearch] = useState('');
  const [empRoleFilter, setEmpRoleFilter] = useState('All');

  // Modals
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [detailTaskId, setDetailTaskId] = useState(null);
  const [showCatModal, setShowCatModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [showAddMatModal, setShowAddMatModal] = useState(false);
  const [showEmpModal, setShowEmpModal] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);

  // Forms
  const [taskForm, setTaskForm] = useState({
    title: '',
    stage: 'Layout',
    area: '',
    status: 'Ready to Start',
    priority: 'Medium',
    assignee: '',
    dueDate: '',
    notes: '',
    materials: [],
    leftoverMaterials: [],
  });
  const [taskMatInput, setTaskMatInput] = useState({ type: '', size: '', quantity: '1 pcs' });
  const [addMatForm, setAddMatForm] = useState({
    type: '',
    size: '',
    quantity: '1 pcs',
    location: '',
    status: 'to_order',
  });
  const [empForm, setEmpForm] = useState({ name: '', role: 'Boardman', phone: '' });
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

  // Smart Material Catalog (known material types & sizes)
  const knownMaterialTypes = useMemo(() => {
    const map = new Map();
    inventory.forEach((m) => {
      if (m.type) map.set(normalizeKey(m.type), m.type.trim());
    });
    tasks.forEach((t) => {
      [...(t.materials || []), ...(t.leftoverMaterials || [])].forEach((m) => {
        if (m.type) map.set(normalizeKey(m.type), m.type.trim());
      });
    });
    return Array.from(map.values()).sort();
  }, [inventory, tasks]);

  const getKnownSizesFor = (typeStr) => {
    const key = normalizeKey(typeStr);
    const set = new Set();
    const scan = (m) => {
      if (m.size && (!key || normalizeKey(m.type) === key)) set.add(m.size.trim());
    };
    inventory.forEach(scan);
    tasks.forEach((t) => [...(t.materials || []), ...(t.leftoverMaterials || [])].forEach(scan));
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
      if (filterStatus !== 'All' && t.status !== filterStatus) return false;
      if (q && !`${t.title} ${t.area} ${t.assignee} ${t.stage}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [tasks, taskSearch, filterStage, filterStatus]);

  const toOrderCount = useMemo(
    () => inventory.filter((m) => m.status === 'to_order').length,
    [inventory]
  );

  // Grouped Inventory by Material Type for active tab/sub-tab
  const groupedInventory = useMemo(() => {
    const targetStatus = matMainTab === 'jobsite' ? 'on_site' : matOrderSubTab;
    const q = matSearch.trim().toLowerCase();
    const filtered = inventory.filter((m) => {
      if (m.status !== targetStatus) return false;
      if (q && !`${m.type} ${m.size} ${m.location} ${m.taskTitle || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
    const groups = new Map();
    filtered.forEach((item) => {
      const key = normalizeKey(item.type);
      if (!groups.has(key)) groups.set(key, { key, type: item.type, items: [] });
      groups.get(key).items.push(item);
    });
    return Array.from(groups.values()).sort((a, b) => a.type.localeCompare(b.type));
  }, [inventory, matMainTab, matOrderSubTab, matSearch]);

  const detailTask = useMemo(() => tasks.find((t) => t.id === detailTaskId) || null, [tasks, detailTaskId]);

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
        return [{ id: genId('inv'), ...newItem, createdAt: new Date().toISOString() }, ...prev];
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
      next[idx] = { ...existing, quantity: mergedQty, location: mergedLoc };
      return next;
    });
    if (!skipLog) {
      logMaterialAction(
        newItem.status === 'to_order' ? 'Added to Order' : newItem.status === 'ordered' ? 'Ordered' : 'Added to Site',
        newItem
      );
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
    if (editingTask) {
      setTasks((prev) =>
        prev.map((t) => (t.id === editingTask.id ? { ...t, ...taskForm, title: taskForm.title.trim(), area: areaVal } : t))
      );
      showToast('Task updated!');
    } else {
      const createdId = genId('task');
      const newTask = {
        id: createdId,
        ...taskForm,
        title: taskForm.title.trim(),
        area: areaVal,
        photos: [],
        createdAt: new Date().toISOString(),
      };
      setTasks((prev) => [newTask, ...prev]);
      // Automatically send new task's required materials to Orders -> To Order
      (taskForm.materials || []).forEach((m) => {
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
      showToast('Task created & materials sent to To Order!');
    }
    setShowTaskModal(false);
    setEditingTask(null);
  };

  const handleMoveInventory = (item, targetStatus) => {
    setInventory((prev) => prev.filter((m) => m.id !== item.id));
    addInventoryItem({ ...item, status: targetStatus }, true);
    logMaterialAction(
      targetStatus === 'ordered' ? 'Marked Ordered' : 'Received on Jobsite',
      item
    );
    showToast(targetStatus === 'ordered' ? 'Moved to Ordered!' : 'Received on Jobsite!');
  };

  const handleAdjustInventoryQty = (item, delta) => {
    const newQty = adjustQtyString(item.quantity, delta);
    setInventory((prev) => prev.map((m) => (m.id === item.id ? { ...m, quantity: newQty } : m)));
    if (delta < 0) {
      const { unit } = parseQtyParts(item.quantity);
      logMaterialAction('Used on Site', item, `${Math.abs(delta)} ${unit}`.trim());
    }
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

  // ============================================================================
  // RENDER: OVERVIEW
  // ============================================================================
  const renderDashboard = () => (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Overview</h1>
          <p className="text-xs text-slate-500">Vision Drywall field progress &amp; material status</p>
        </div>
        <button
          onClick={() => openNewTask()}
          className="inline-flex items-center gap-1.5 bg-[#335DFF] hover:bg-[#254CE6] text-white font-bold text-sm px-4 py-2.5 rounded-xl shadow-sm cursor-pointer"
        >
          <Plus size={18} /> New Task
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-slate-900 text-white rounded-2xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-xs text-slate-300 font-semibold">
            <span>Overall Progress</span>
            <span className="text-[#335DFF] bg-white px-2 py-0.5 rounded-full font-extrabold">{stats.pct}%</span>
          </div>
          <p className="text-3xl font-extrabold mt-2">{stats.pct}%</p>
          <div className="w-full h-2 bg-slate-700 rounded-full mt-2 overflow-hidden">
            <div className="h-full bg-[#335DFF] rounded-full transition-all" style={{ width: `${stats.pct}%` }} />
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <p className="text-xs font-semibold text-slate-500">Total Tasks</p>
          <p className="text-3xl font-extrabold text-slate-900 mt-1">{stats.total}</p>
        </div>
        <div className="bg-white border border-blue-200 rounded-2xl p-4">
          <p className="text-xs font-semibold text-blue-700">In Progress</p>
          <p className="text-3xl font-extrabold text-blue-700 mt-1">{stats.inProg}</p>
        </div>
        <div className="bg-white border border-amber-200 rounded-2xl p-4">
          <p className="text-xs font-semibold text-amber-700">To Order Items</p>
          <p className="text-3xl font-extrabold text-amber-600 mt-1">{toOrderCount}</p>
        </div>
      </div>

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
              className="text-left p-3.5 rounded-xl border border-slate-200 hover:border-[#335DFF] bg-slate-50/50 transition cursor-pointer"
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
  const renderTasks = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Task Board</h1>
          <p className="text-xs text-slate-500">Manage field tasks, materials &amp; crew assignments</p>
        </div>
        <button
          onClick={() => openNewTask()}
          className="inline-flex items-center gap-1.5 bg-[#335DFF] hover:bg-[#254CE6] text-white font-bold text-sm px-4 py-2.5 rounded-xl shadow-sm cursor-pointer"
        >
          <Plus size={18} /> New Task
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
          <div className="relative flex-1 min-w-[160px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={taskSearch}
              onChange={(e) => setTaskSearch(e.target.value)}
              placeholder="Search tasks..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
            />
          </div>
          <select
            value={filterStage}
            onChange={(e) => setFilterStage(e.target.value)}
            className="text-xs px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="text-xs px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg"
          >
            <option value="All">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button
            onClick={() => setShowCatModal(true)}
            className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
          >
            <Tag size={13} /> + Categories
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
          {STATUSES.map((st) => {
            const colTasks = filteredTasks.filter((t) => t.status === st);
            const meta = STATUS_META[st];
            return (
              <div key={st} className="bg-slate-100/80 border border-slate-200 rounded-2xl p-3 space-y-2.5 min-h-[200px]">
                <div className="flex items-center justify-between px-1">
                  <span className={`text-xs font-extrabold px-2.5 py-1 rounded-full ${meta.bg} ${meta.text}`}>
                    {st} ({colTasks.length})
                  </span>
                  <button
                    onClick={() => openNewTask(st)}
                    className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    <Plus size={16} />
                  </button>
                </div>
                {colTasks.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => setDetailTaskId(t.id)}
                    className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm hover:border-[#335DFF] cursor-pointer space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[10px] font-extrabold text-white px-2 py-0.5 rounded-full"
                        style={{ backgroundColor: getStageColor(t.stage) }}
                      >
                        {t.stage}
                      </span>
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => openEditTask(t)} className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer">
                          <Edit3 size={13} />
                        </button>
                        <button
                          onClick={() => setTasks((prev) => prev.filter((x) => x.id !== t.id))}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{t.title}</h3>
                    <div className="text-[11px] text-slate-500 flex flex-wrap gap-2">
                      <span className="inline-flex items-center gap-1"><MapPin size={12} /> {t.area}</span>
                      {t.assignee && (
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                          <User size={12} />
                          {t.status === 'Completed' ? `Done by ${t.assignee}` : t.assignee}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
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
              {filteredTasks.map((t) => (
                <tr key={t.id} onClick={() => setDetailTaskId(t.id)} className="hover:bg-slate-50 cursor-pointer">
                  <td className="px-4 py-3 font-bold text-slate-900">{t.title}</td>
                  <td className="px-4 py-3">
                    <span className="text-[10px] font-bold text-white px-2 py-0.5 rounded-full" style={{ backgroundColor: getStageColor(t.stage) }}>
                      {t.stage}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{t.area}</td>
                  <td className="px-4 py-3 font-semibold">{t.status}</td>
                  <td className="px-4 py-3 text-slate-600">{t.assignee || '—'}</td>
                  <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => openEditTask(t)} className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer"><Edit3 size={14} /></button>
                    <button onClick={() => setTasks((prev) => prev.filter((x) => x.id !== t.id))} className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"><Trash2 size={14} /></button>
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
  // RENDER: MATERIALS (ORDERS -> TO ORDER / ORDERED -> ON JOBSITE)
  // ============================================================================
  const renderMaterials = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Materials</h1>
          <p className="text-xs text-slate-500">Orders → Delivered on Jobsite → Deduct used units</p>
        </div>
        <button
          onClick={() => {
            setAddMatForm({
              type: '',
              size: '',
              quantity: '1 pcs',
              location: '',
              status: matMainTab === 'jobsite' ? 'on_site' : matOrderSubTab,
            });
            setShowAddMatModal(true);
          }}
          className="inline-flex items-center gap-1.5 bg-[#335DFF] hover:bg-[#254CE6] text-white font-bold text-sm px-4 py-2.5 rounded-xl cursor-pointer"
        >
          <Plus size={18} /> Add Material
        </button>
      </div>

      {/* Main Split Tabs: Orders | On Jobsite */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setMatMainTab('orders')}
          className={`px-4 py-2 rounded-xl text-sm font-extrabold cursor-pointer ${
            matMainTab === 'orders' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'
          }`}
        >
          Orders ({inventory.filter((m) => m.status !== 'on_site').length})
        </button>
        <button
          onClick={() => setMatMainTab('jobsite')}
          className={`px-4 py-2 rounded-xl text-sm font-extrabold cursor-pointer ${
            matMainTab === 'jobsite' ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-600'
          }`}
        >
          On Jobsite ({inventory.filter((m) => m.status === 'on_site').length})
        </button>
      </div>

      {matMainTab === 'orders' && (
        <div className="inline-flex bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setMatOrderSubTab('to_order')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              matOrderSubTab === 'to_order' ? 'bg-amber-500 text-slate-950' : 'text-slate-600'
            }`}
          >
            To Order ({inventory.filter((m) => m.status === 'to_order').length})
          </button>
          <button
            onClick={() => setMatOrderSubTab('ordered')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              matOrderSubTab === 'ordered' ? 'bg-[#335DFF] text-white' : 'text-slate-600'
            }`}
          >
            Ordered ({inventory.filter((m) => m.status === 'ordered').length})
          </button>
        </div>
      )}

      {/* Search + Cards/List toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl p-3">
        <div className="relative flex-1 min-w-[180px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={matSearch}
            onChange={(e) => setMatSearch(e.target.value)}
            placeholder="Search material, size or location..."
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
                        {item.location && (
                          <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <MapPin size={11} /> Location: {item.location}
                          </p>
                        )}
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
                      {item.status === 'to_order' && (
                        <button
                          onClick={() => handleMoveInventory(item, 'ordered')}
                          className="inline-flex items-center gap-1 text-[11px] font-bold bg-[#335DFF] text-white px-2.5 py-1 rounded-lg cursor-pointer"
                        >
                          <Check size={12} /> OK — Mark Ordered
                        </button>
                      )}
                      {item.status === 'ordered' && (
                        <button
                          onClick={() => handleMoveInventory(item, 'on_site')}
                          className="inline-flex items-center gap-1 text-[11px] font-bold bg-emerald-600 text-white px-2.5 py-1 rounded-lg cursor-pointer"
                        >
                          <Check size={12} /> OK — Arrived on Site
                        </button>
                      )}
                      {item.status === 'on_site' && (
                        <span className="text-[11px] font-bold text-emerald-700">On Jobsite (use − to deduct)</span>
                      )}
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
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {groupedInventory.flatMap((g) => g.items).map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-bold text-slate-900">{item.type}</td>
                  <td className="px-4 py-3 text-slate-600">{item.size || 'Standard'}</td>
                  <td className="px-4 py-3 text-slate-600">{item.location || '—'}</td>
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
                      <button onClick={() => handleMoveInventory(item, 'on_site')} className="text-[11px] font-bold bg-emerald-600 text-white px-2.5 py-1 rounded-lg cursor-pointer">
                        Arrived on Site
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
  // RENDER: JOB PROGRESS (HIGH-RISE DRYWALL PROGRESS REPORT)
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

  const renderJobProgress = () => (
    <div className="space-y-5">
      <div className="bg-[#163462] text-white rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-wide uppercase">
            High-Rise Drywall Progress Report
          </h1>
          <p className="text-xs text-blue-200">Floor-by-Floor Interior Partition, Boarding, Finishing &amp; Inspection Tracker</p>
        </div>
        <div className="flex items-center gap-2 print:hidden">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 bg-white text-[#163462] font-bold text-xs px-3 py-2 rounded-xl cursor-pointer"
          >
            <Printer size={14} /> Print / PDF
          </button>
          <button
            onClick={() => {
              const headers = ['Floor', ...JOB_PROGRESS_STAGES.map((s) => s.label), '%', 'Photo'];
              const rows = jobProgress.floors.map((fl) => [
                fl.name,
                ...JOB_PROGRESS_STAGES.map((s) => `${fl.cells[s.key]?.status || 'NS'} ${fl.cells[s.key]?.note || ''}`.trim()),
                `${getFloorPct(fl)}%`,
                fl.photoRef || '',
              ]);
              exportCSV('job-progress-report.csv', headers, rows);
            }}
            className="inline-flex items-center gap-1.5 bg-[#335DFF] text-white font-bold text-xs px-3 py-2 rounded-xl cursor-pointer"
          >
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* Metadata */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        {[
          ['project', 'Project / Tower'],
          ['reportNo', 'Report # / Period'],
          ['address', 'Site Address'],
          ['preparedBy', 'Prepared By / Role'],
          ['activeFloors', 'Active Floors'],
          ['tempRh', 'Ambient Temp / RH'],
          ['subcontractor', 'Subcontractor'],
          ['hoist', 'Hoist / Material'],
        ].map(([key, label]) => (
          <div key={key}>
            <label className="block font-bold text-slate-500 mb-1">{label}</label>
            <input
              value={jobProgress.meta[key] || ''}
              onChange={(e) =>
                setJobProgress((p) => ({ ...p, meta: { ...p.meta, [key]: e.target.value } }))
              }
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
      </div>

      {/* Blockers, RFIs & Backcharges */}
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
          <p className="text-xs text-slate-500">Interactive floor plans with area pins</p>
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
                const newBp = { id: genId('bp'), name: file.name, url: reader.result };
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
            className={`inline-flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-xl cursor-pointer ${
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
        <div className="ml-auto flex items-center gap-1">
          <button onClick={() => setBpZoom((z) => Math.max(0.6, +(z - 0.2).toFixed(1)))} className="p-1.5 bg-white border rounded-lg cursor-pointer"><ZoomOut size={14} /></button>
          <span className="text-xs font-bold px-2">{Math.round(bpZoom * 100)}%</span>
          <button onClick={() => setBpZoom((z) => Math.min(2, +(z + 0.2).toFixed(1)))} className="p-1.5 bg-white border rounded-lg cursor-pointer"><ZoomIn size={14} /></button>
        </div>
      </div>

      {currentBp && (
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
              setPins((prev) => [...prev, { id: genId('pin'), bpId: currentBp.id, x, y, label }]);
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
          <p className="text-xs text-slate-500">Field checklists &amp; punch lists</p>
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
          onClick={() => {
            if (!newTodoTitle.trim()) return;
            setTodos((prev) => [{ id: genId('td'), title: newTodoTitle.trim(), stage: newTodoStage, items: [] }, ...prev]);
            setNewTodoTitle('');
          }}
          className="bg-[#335DFF] text-white text-xs font-bold px-4 py-1.5 rounded-lg cursor-pointer"
        >
          + Create List
        </button>
      </div>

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
    </div>
  );

  // ============================================================================
  // RENDER: EMPLOYEES
  // ============================================================================
  const filteredEmployees = useMemo(() => {
    const q = empSearch.trim().toLowerCase();
    return employees.filter((e) => {
      if (empRoleFilter !== 'All' && e.role !== empRoleFilter) return false;
      if (q && !`${e.name} ${e.role}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [employees, empSearch, empRoleFilter]);

  const renderEmployees = () => (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Employees</h1>
          <p className="text-xs text-slate-500">Crew roster by role (Boardman, Framer, Layout, Insulator, Foreman)</p>
        </div>
        <button
          onClick={() => {
            setEditingEmp(null);
            setEmpForm({ name: '', role: 'Boardman', phone: '' });
            setShowEmpModal(true);
          }}
          className="inline-flex items-center gap-1.5 bg-[#335DFF] text-white font-bold text-sm px-4 py-2.5 rounded-xl cursor-pointer"
        >
          <Plus size={18} /> Add Employee
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl p-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <input
            value={empSearch}
            onChange={(e) => setEmpSearch(e.target.value)}
            placeholder="Search employee..."
            className="flex-1 min-w-[160px] px-3 py-1.5 text-xs bg-slate-50 border rounded-lg"
          />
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
              <div key={emp.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">{emp.name}</h3>
                    <span className="inline-block mt-1 text-[10px] font-bold bg-blue-50 text-[#335DFF] px-2 py-0.5 rounded-full">{emp.role}</span>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => { setEditingEmp(emp); setEmpForm({ name: emp.name, role: emp.role, phone: emp.phone || '' }); setShowEmpModal(true); }} className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer"><Edit3 size={13} /></button>
                    <button onClick={() => setEmployees((prev) => prev.filter((x) => x.id !== emp.id))} className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"><Trash2 size={13} /></button>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-[11px] pt-2 border-t border-slate-100">
                  <span className="text-blue-700 font-bold">{inProg} In Progress</span>
                  <span className="text-emerald-700 font-bold">{done} Completed</span>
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
                <th className="px-4 py-3">In Progress</th>
                <th className="px-4 py-3">Completed</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEmployees.map((emp) => {
                const inProg = tasks.filter((t) => t.status === 'In Progress' && normalizeKey(t.assignee) === normalizeKey(emp.name)).length;
                const done = tasks.filter((t) => t.status === 'Completed' && normalizeKey(t.assignee) === normalizeKey(emp.name)).length;
                return (
                  <tr key={emp.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-bold text-slate-900">{emp.name}</td>
                    <td className="px-4 py-3">{emp.role}</td>
                    <td className="px-4 py-3 text-blue-700 font-bold">{inProg}</td>
                    <td className="px-4 py-3 text-emerald-700 font-bold">{done}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => { setEditingEmp(emp); setEmpForm({ name: emp.name, role: emp.role, phone: emp.phone || '' }); setShowEmpModal(true); }} className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer"><Edit3 size={13} /></button>
                      <button onClick={() => setEmployees((prev) => prev.filter((x) => x.id !== emp.id))} className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"><Trash2 size={13} /></button>
                    </td>
                  </tr>
                );
              })}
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
          <p className="text-xs text-slate-500">Material logs &amp; crew completion tracking</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() =>
              exportCSV(
                'vision-drywall-materials-log.csv',
                ['Date', 'Action', 'Material', 'Size', 'Location', 'Qty'],
                materialLogs.map((l) => [new Date(l.createdAt).toLocaleString(), l.action, l.type, l.size, l.location, l.qty])
              )
            }
            className="inline-flex items-center gap-1.5 bg-[#335DFF] text-white text-xs font-bold px-3 py-2 rounded-xl cursor-pointer"
          >
            <Download size={14} /> Export Materials CSV
          </button>
          <button
            onClick={() =>
              exportCSV(
                'vision-drywall-crew-report.csv',
                ['Task', 'Category', 'Location', 'Status', 'Employee'],
                tasks.map((t) => [t.title, t.stage, t.area, t.status, t.assignee || ''])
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
      </div>

      {/* Material Movement Log */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        <h2 className="text-base font-extrabold text-slate-900">Material Movements &amp; Usage Log</h2>
        {materialLogs.length === 0 ? (
          <p className="text-xs text-slate-500">No material movements logged yet.</p>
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
      {/* Sidebar (Desktop / iPad Landscape) */}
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
      <main className="flex-1 md:ml-60 p-4 sm:p-6 pb-24 md:pb-8 max-w-full overflow-x-hidden print:ml-0 print:p-0">
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'tasks' && renderTasks()}
        {activeTab === 'job_progress' && renderJobProgress()}
        {activeTab === 'materials' && renderMaterials()}
        {activeTab === 'blueprints' && renderBlueprints()}
        {activeTab === 'todos' && renderTodos()}
        {activeTab === 'employees' && renderEmployees()}
        {activeTab === 'reports' && renderReports()}
      </main>

      {/* Mobile Bottom Nav (Scrollable - All Tabs) */}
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
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddMatModal(false)} className="px-4 py-2 font-bold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 font-bold bg-[#335DFF] text-white rounded-xl cursor-pointer">Save Material</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EMPLOYEE */}
      {showEmpModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="font-bold">{editingEmp ? 'Edit Employee' : 'Add Employee'}</h3>
              <button onClick={() => setShowEmpModal(false)} className="cursor-pointer"><X size={18} /></button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!empForm.name.trim()) return;
                if (editingEmp) {
                  setEmployees((prev) => prev.map((x) => (x.id === editingEmp.id ? { ...x, ...empForm, name: empForm.name.trim() } : x)));
                } else {
                  setEmployees((prev) => [...prev, { id: genId('emp'), ...empForm, name: empForm.name.trim() }]);
                }
                setShowEmpModal(false);
                showToast('Employee saved!');
              }}
              className="p-5 space-y-3 text-xs"
            >
              <input required value={empForm.name} onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })} placeholder="Full name *" className="w-full px-3 py-2 border rounded-xl" />
              <select value={empForm.role} onChange={(e) => setEmpForm({ ...empForm, role: e.target.value })} className="w-full px-3 py-2 border rounded-xl bg-white">
                {EMPLOYEE_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <input value={empForm.phone} onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })} placeholder="Phone (optional)" className="w-full px-3 py-2 border rounded-xl" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowEmpModal(false)} className="px-4 py-2 font-bold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 font-bold bg-[#335DFF] text-white rounded-xl cursor-pointer">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CATEGORIES */}
      {showCatModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-3">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">Manage Categories</h3>
              <button onClick={() => setShowCatModal(false)} className="cursor-pointer"><X size={16} /></button>
            </div>
            <div className="flex gap-2">
              <input value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="New category..." className="flex-1 px-3 py-1.5 text-xs border rounded-lg" />
              <button
                onClick={() => {
                  if (!newCatName.trim() || categories.includes(newCatName.trim())) return;
                  setCategories((p) => [...p, newCatName.trim()]);
                  setNewCatName('');
                }}
                className="px-3 py-1.5 bg-[#335DFF] text-white text-xs font-bold rounded-lg cursor-pointer"
              >
                Add
              </button>
            </div>
            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {categories.map((c) => (
                <div key={c} className="flex items-center justify-between px-3 py-1.5 bg-slate-50 rounded-lg text-xs">
                  <span className="font-semibold">{c}</span>
                  <button onClick={() => setCategories((p) => p.filter((x) => x !== c))} className="text-slate-400 hover:text-red-600 cursor-pointer"><Trash2 size={13} /></button>
                </div>
              ))}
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
