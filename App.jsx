// ============================================================================
// VISION DRYWALL - iPAD EDITION (Web Preview & iPad Safari / PWA Ready)
// Features:
// - Official Vision Drywall logo & brand blue (#335DFF)
// - Fixed iPad sidebar navigation & split-view Blueprints workspace
// - Dynamic Categories (add/delete stages with color picker)
// - Kanban Task Board with top "+ New Task" button
// - Materials Control Tab (To Order, On Jobsite, Leftover, Supply) auto-synced with Tasks
// - Photo upload (iPad camera/gallery), Comments, To-Do Lists & Reports
// - Firebase Cloud Sync (optional) with automatic localStorage persistence
// ============================================================================

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
} from 'firebase/firestore';
import {
  LayoutGrid,
  Layers,
  Map as MapIcon,
  CheckSquare,
  BarChart3,
  Plus,
  Search,
  MapPin,
  Package,
  ShoppingCart,
  Camera,
  MessageSquare,
  Trash2,
  Edit3,
  X,
  Upload,
  Send,
  UserCircle,
  CheckCircle2,
  Image as ImageIcon,
  Square,
  CheckSquare2,
  Wifi,
  WifiOff,
  Wrench,
} from 'lucide-react';

// ============================================================================
// OFFICIAL BRAND LOGO COMPONENT (VISION DRYWALL)
// Reference: https://www.visiondrywall.ca/join
// Clean geometric white corner mark + royal blue (#335DFF) inner square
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
// Leave apiKey empty to keep running in localStorage fallback mode.
// ============================================================================
const MANUAL_FIREBASE_CONFIG = {
apiKey: "AIzaSy...",
authDomain: "vision-drywall-81a86.firebaseapp.com",
projectId: "vision-drywall-81a86",
storageBucket: "vision-drywall-81a86.firebasestorage.app",
messagingSenderId: "871173867342",
appId: "1:871173867342:web:...",
};

let firebaseConfig = MANUAL_FIREBASE_CONFIG;
try {
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    firebaseConfig =
      typeof __firebase_config === 'string'
        ? JSON.parse(__firebase_config)
        : __firebase_config;
  }
} catch (err) {
  console.warn('Invalid Firebase config:', err);
}

const isFirebaseConfigured = Boolean(firebaseConfig && firebaseConfig.apiKey);
const firebaseApp = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;
const auth = isFirebaseConfigured ? getAuth(firebaseApp) : null;
const db = isFirebaseConfigured ? getFirestore(firebaseApp) : null;
const appId = typeof __app_id !== 'undefined' ? __app_id : 'vision-drywall-ipad';

const colPath = (name) => collection(db, 'artifacts', appId, 'public', 'data', name);
const docPath = (name, id) => doc(db, 'artifacts', appId, 'public', 'data', name, id);

// ============================================================================
// STORAGE KEYS (Fallback when Firebase is not configured)
// ============================================================================
const STORAGE_KEYS = {
  tasks: 'vision_drywall_ipad_tasks_v1',
  todos: 'vision_drywall_ipad_todos_v1',
  pins: 'vision_drywall_ipad_pins_v1',
  stages: 'vision_drywall_ipad_stages_v1',
  materials: 'vision_drywall_ipad_materials_v1',
  userName: 'vision_drywall_ipad_user_v1',
};

const readStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn('Could not save data:', err);
  }
};

// ============================================================================
// DOMAIN CONSTANTS (INTERIOR FINISH & MATERIAL CONTROL)
// ============================================================================
const DEFAULT_STAGES = [
  { id: 'layout', name: 'Layout', color: '#6366F1' },
  { id: 'metal-frame', name: 'Metal Frame', color: '#0EA5E9' },
  { id: 'insulation', name: 'Insulation', color: '#F59E0B' },
  { id: 'drywall', name: 'Drywall', color: '#64748B' },
  { id: 'fire-tape', name: 'Fire Tape', color: '#EA580C' },
  { id: 'fire-caulking', name: 'Fire Caulking', color: '#EF4444' },
];

const CATEGORY_PALETTE = [
  '#335DFF',
  '#6366F1',
  '#0EA5E9',
  '#10B981',
  '#F59E0B',
  '#EA580C',
  '#EF4444',
  '#EC4899',
  '#8B5CF6',
  '#64748B',
];

const STATUSES = ['Ready to Start', 'In Progress', 'Completed'];

const STATUS_COLORS = {
  'Ready to Start': { bg: '#FEF3C7', text: '#92400E', dot: '#F59E0B' },
  'In Progress': { bg: '#DBEAFE', text: '#1E40AF', dot: '#335DFF' },
  Completed: { bg: '#D1FAE5', text: '#065F46', dot: '#10B981' },
};

const PRIORITY_COLORS = {
  Low: { bg: '#F1F5F9', text: '#475569' },
  Medium: { bg: '#FEF3C7', text: '#B45309' },
  High: { bg: '#FEE2E2', text: '#B91C1C' },
};

const MATERIAL_CATEGORIES = ['To Order', 'On Jobsite', 'Leftover', 'Supply'];

const MATERIAL_META = {
  'To Order': {
    label: 'To Order',
    sub: 'Needs to be ordered',
    bg: '#FEF3C7',
    text: '#92400E',
    border: '#FDE68A',
    dot: '#F59E0B',
  },
  'On Jobsite': {
    label: 'On Jobsite',
    sub: 'Delivered on site',
    bg: '#DBEAFE',
    text: '#1E40AF',
    border: '#BFDBFE',
    dot: '#335DFF',
  },
  Leftover: {
    label: 'Leftover',
    sub: 'Surplus from completed tasks',
    bg: '#D1FAE5',
    text: '#065F46',
    border: '#A7F3D0',
    dot: '#10B981',
  },
  Supply: {
    label: 'Supply',
    sub: 'Consumables & hardware',
    bg: '#F1F5F9',
    text: '#334155',
    border: '#CBD5E1',
    dot: '#64748B',
  },
};

const DEFAULT_BLUEPRINT_ROOMS = [
  { id: 'room-301', label: 'ROOM 301', subtitle: '515 sq ft • Office', x: 5, y: 8, w: 28, h: 35 },
  { id: 'room-302', label: 'ROOM 302', subtitle: '560 sq ft • Conference', x: 36, y: 8, w: 28, h: 35 },
  { id: 'room-303', label: 'ROOM 303', subtitle: '515 sq ft • Executive', x: 67, y: 8, w: 28, h: 35 },
  { id: 'corridor', label: 'MAIN CORRIDOR', subtitle: '3rd Floor', x: 5, y: 47, w: 90, h: 17 },
  { id: 'mep-shaft', label: 'MEP SHAFT', subtitle: 'Firestop / Tape', x: 5, y: 68, w: 28, h: 24 },
  { id: 'open-space', label: 'OPEN SPACE', subtitle: '3rd Floor West', x: 36, y: 68, w: 59, h: 24 },
];

const INITIAL_PINS = [
  { id: 'pin-1', label: 'Room 301 Drywall', area: 'Room 301', stage: 'Drywall', x: 19, y: 25 },
  { id: 'pin-2', label: 'Room 302 Frame', area: 'Room 302', stage: 'Metal Frame', x: 50, y: 25 },
  { id: 'pin-3', label: 'MEP Fire Caulk', area: 'MEP Shaft', stage: 'Fire Caulking', x: 19, y: 80 },
];

const INITIAL_TASKS = [
  {
    id: 'task-1',
    title: 'Hang 5/8" Type X drywall boards',
    stage: 'Drywall',
    area: 'Room 301',
    status: 'Ready to Start',
    priority: 'High',
    assignee: 'John Peter',
    dueDate: '2026-12-28',
    notes: 'Side A cleared by superintendent. Double check door frames.',
    materials: [
      { id: 'm1', type: 'Drywall - 5/8 type X', size: "10'", quantity: '10 sheets', status: 'To Order' },
    ],
    leftoverMaterials: [],
    photos: [],
    comments: [
      {
        id: 'c1',
        author: 'Foreman',
        text: 'Lift is staged near Room 301 entrance.',
        createdAt: 'Today, 08:30 AM',
      },
    ],
  },
  {
    id: 'task-2',
    title: 'Install tracks and studs 3 5/8"',
    stage: 'Metal Frame',
    area: 'Room 302',
    status: 'In Progress',
    priority: 'High',
    assignee: 'Marcos Silva',
    dueDate: '2026-12-24',
    notes: '16" O.C. spacing with backing for TV mounts.',
    materials: [
      { id: 'm2', type: 'Metal Frame - 3 5/8 gauge 20', size: "8'", quantity: '20 pcs', status: 'On Jobsite' },
    ],
    leftoverMaterials: [],
    photos: [],
    comments: [],
  },
  {
    id: 'task-3',
    title: 'Layout snapping and partition lines',
    stage: 'Layout',
    area: 'Room 301',
    status: 'Completed',
    priority: 'Medium',
    assignee: 'Carlos Mendes',
    dueDate: '2026-12-20',
    notes: 'Verified with laser level against rev. 04 drawing.',
    materials: [],
    leftoverMaterials: [
      { id: 'lm1', type: 'Metal Track - 3 5/8 gauge 20', size: "10'", quantity: '2 pcs' },
    ],
    photos: [],
    comments: [],
  },
  {
    id: 'task-4',
    title: 'Fire caulking at MEP penetrations',
    stage: 'Fire Caulking',
    area: 'MEP Shaft',
    status: 'Ready to Start',
    priority: 'High',
    assignee: 'Andre Costa',
    dueDate: '2026-12-29',
    notes: 'Use UL-approved intumescent firestop sealant.',
    materials: [
      { id: 'm3', type: 'Firestop Sealant Tubes', size: '20 oz', quantity: '6 tubes', status: 'To Order' },
    ],
    leftoverMaterials: [],
    photos: [],
    comments: [],
  },
];

const INITIAL_MANUAL_MATERIALS = [
  {
    id: 'mm-1',
    type: 'Drywall Screws - Fine Thread',
    size: '1-1/4"',
    quantity: '4 boxes',
    category: 'Supply',
    location: 'Jobsite Storage',
    notes: 'Keep dry near main corridor cart.',
  },
  {
    id: 'mm-2',
    type: 'Joint Compound (All Purpose)',
    size: '28 lb bucket',
    quantity: '6 buckets',
    category: 'On Jobsite',
    location: '3rd Floor Staging',
    notes: 'Ready for taping crew.',
  },
];

const INITIAL_TODOS = [
  {
    id: 'todo-1',
    title: 'Daily Release Checklist - 3rd Floor',
    stage: 'Drywall',
    items: [
      { id: 'ti-1', text: 'Inspect electrical backing before closing wall', done: true },
      { id: 'ti-2', text: 'Stage drywall screw boxes (1-1/4" and 1-5/8")', done: false },
      { id: 'ti-3', text: 'Take in-wall progress photos in Room 301', done: false },
    ],
  },
  {
    id: 'todo-2',
    title: 'Safety & Firestop Punch List',
    stage: 'Fire Caulking',
    items: [
      { id: 'ti-4', text: 'Verify expiration dates on fire caulk tubes', done: true },
      { id: 'ti-5', text: 'Mark open ceiling penetrations in Main Corridor', done: false },
    ],
  },
];

// ============================================================================
// MAIN COMPONENT
// ============================================================================
export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard | tasks | materials | blueprints | todos | reports

  // Firebase Auth & Sync State
  const [user, setUser] = useState(null);
  const [cloudReady, setCloudReady] = useState(false);

  // Persisted State
  const [tasks, setTasks] = useState(() => readStorage(STORAGE_KEYS.tasks, INITIAL_TASKS));
  const [manualMaterials, setManualMaterials] = useState(() =>
    readStorage(STORAGE_KEYS.materials, INITIAL_MANUAL_MATERIALS)
  );
  const [todos, setTodos] = useState(() => readStorage(STORAGE_KEYS.todos, INITIAL_TODOS));
  const [pins, setPins] = useState(() => readStorage(STORAGE_KEYS.pins, INITIAL_PINS));
  const [stageItems, setStageItems] = useState(() => {
    const saved = readStorage(STORAGE_KEYS.stages, DEFAULT_STAGES);
    return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_STAGES;
  });
  const [userName] = useState(() => readStorage(STORAGE_KEYS.userName, 'Foreman'));

  // Derived stage names & color map
  const STAGES = useMemo(() => stageItems.map((s) => s.name), [stageItems]);
  const STAGE_COLORS = useMemo(() => {
    const map = {};
    stageItems.forEach((s) => {
      map[s.name] = s.color || '#64748B';
    });
    return map;
  }, [stageItems]);
  const getStageColor = (name) => STAGE_COLORS[name] || '#64748B';

  // Category Manager Modal State
  const [showCategoriesModal, setShowCategoriesModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState('#335DFF');

  // Materials Control Tab State
  const [materialFilter, setMaterialFilter] = useState('All'); // All | To Order | On Jobsite | Leftover | Supply
  const [materialSearch, setMaterialSearch] = useState('');
  const [showMaterialModal, setShowMaterialModal] = useState(false);
  const [editingMaterialId, setEditingMaterialId] = useState(null);
  const [materialForm, setMaterialForm] = useState({
    type: '',
    size: '',
    quantity: '',
    category: 'To Order',
    location: '',
    notes: '',
  });

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStage, setFilterStage] = useState('All');
  const [filterArea, setFilterArea] = useState('All');

  // Blueprint State
  const [selectedPinId, setSelectedPinId] = useState(INITIAL_PINS[0].id);
  const [blueprintImageUri, setBlueprintImageUri] = useState(null);
  const [showAddPinModal, setShowAddPinModal] = useState(false);
  const [newPinForm, setNewPinForm] = useState({ label: '', area: 'Room 301', stage: 'Drywall' });

  // Task Modals
  const [detailTaskId, setDetailTaskId] = useState(null);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [taskForm, setTaskForm] = useState({
    title: '',
    stage: 'Drywall',
    area: '',
    status: 'Ready to Start',
    priority: 'Medium',
    assignee: '',
    dueDate: '',
    notes: '',
    materials: [],
    leftoverMaterials: [],
    photos: [],
  });
  const [matInput, setMatInput] = useState({ type: '', size: '', quantity: '' });
  const [detailMatInput, setDetailMatInput] = useState({ type: '', size: '', quantity: '' });
  const [commentInput, setCommentInput] = useState('');

  // To-Do Form
  const [newTodoTitle, setNewTodoTitle] = useState('');
  const [todoItemDrafts, setTodoItemDrafts] = useState({});

  // Custom Delete Confirmation Modal & Toast
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);

  // Hidden file inputs
  const blueprintFileRef = useRef(null);
  const cameraFileRef = useRef(null);
  const galleryFileRef = useRef(null);

  // Save to localStorage whenever data changes
  useEffect(() => writeStorage(STORAGE_KEYS.tasks, tasks), [tasks]);
  useEffect(() => writeStorage(STORAGE_KEYS.materials, manualMaterials), [manualMaterials]);
  useEffect(() => writeStorage(STORAGE_KEYS.todos, todos), [todos]);
  useEffect(() => writeStorage(STORAGE_KEYS.pins, pins), [pins]);
  useEffect(() => writeStorage(STORAGE_KEYS.stages, stageItems), [stageItems]);

  // 1. Firebase Authentication
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return;
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Firebase auth error:', err);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });
    return () => unsubscribe();
  }, []);

  // 2. Real-time Firestore Sync Listeners
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !user) return;

    const unsubTasks = onSnapshot(
      colPath('vd_tasks'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.id || '').localeCompare(a.id || ''));
        if (list.length > 0) setTasks(list);
        setCloudReady(true);
      },
      (err) => console.error('Sync tasks error:', err)
    );

    const unsubMaterials = onSnapshot(
      colPath('vd_materials'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.id || '').localeCompare(a.id || ''));
        if (list.length > 0) setManualMaterials(list);
      },
      (err) => console.error('Sync materials error:', err)
    );

    const unsubTodos = onSnapshot(
      colPath('vd_todos'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        if (list.length > 0) setTodos(list);
      },
      (err) => console.error('Sync todos error:', err)
    );

    const unsubPins = onSnapshot(
      colPath('vd_pins'),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        if (list.length > 0) setPins(list);
      },
      (err) => console.error('Sync pins error:', err)
    );

    const unsubStages = onSnapshot(
      colPath('vd_stages'),
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
        if (list.length > 0) setStageItems(list);
      },
      (err) => console.error('Sync stages error:', err)
    );

    return () => {
      unsubTasks();
      unsubMaterials();
      unsubTodos();
      unsubPins();
      unsubStages();
    };
  }, [user]);

  const syncDoc = async (colName, item) => {
    if (!isFirebaseConfigured || !db || !user || !item?.id) return;
    try {
      await setDoc(docPath(colName, item.id), item);
    } catch (err) {
      console.error(`Cloud save failed (${colName}):`, err);
    }
  };

  const removeCloudDoc = async (colName, id) => {
    if (!isFirebaseConfigured || !db || !user || !id) return;
    try {
      await deleteDoc(docPath(colName, id));
    } catch (err) {
      console.error(`Cloud delete failed (${colName}):`, err);
    }
  };

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 2500);
  };

  // ============================================================================
  // DERIVED METRICS & UNIFIED MATERIALS LIST (TASKS <-> MATERIALS TAB)
  // ============================================================================
  const unifiedMaterials = useMemo(() => {
    const list = [];

    // 1. Standalone manual inventory items
    manualMaterials.forEach((m) => {
      list.push({
        id: m.id,
        source: 'manual',
        type: m.type,
        size: m.size || '',
        quantity: m.quantity || '',
        category: MATERIAL_CATEGORIES.includes(m.category) ? m.category : 'To Order',
        location: m.location || '',
        notes: m.notes || '',
      });
    });

    // 2. Auto-connected items from every Task (Required & Leftover)
    tasks.forEach((t) => {
      (t.materials || []).forEach((m) => {
        const cat =
          m.status && MATERIAL_CATEGORIES.includes(m.status) ? m.status : 'To Order';
        list.push({
          id: `${t.id}__materials__${m.id}`,
          source: 'task',
          taskId: t.id,
          taskField: 'materials',
          matId: m.id,
          taskTitle: t.title,
          taskArea: t.area,
          taskStage: t.stage,
          taskStatus: t.status,
          type: m.type,
          size: m.size || '',
          quantity: m.quantity || '',
          category: cat,
          location: t.area || '',
          notes: '',
        });
      });

      (t.leftoverMaterials || []).forEach((m) => {
        const cat =
          m.status && MATERIAL_CATEGORIES.includes(m.status) ? m.status : 'Leftover';
        list.push({
          id: `${t.id}__leftoverMaterials__${m.id}`,
          source: 'task',
          taskId: t.id,
          taskField: 'leftoverMaterials',
          matId: m.id,
          taskTitle: t.title,
          taskArea: t.area,
          taskStage: t.stage,
          taskStatus: t.status,
          type: m.type,
          size: m.size || '',
          quantity: m.quantity || '',
          category: cat,
          location: t.area || '',
          notes: '',
        });
      });
    });

    return list;
  }, [manualMaterials, tasks]);

  const materialCounts = useMemo(() => {
    const counts = { All: unifiedMaterials.length };
    MATERIAL_CATEGORIES.forEach((cat) => {
      counts[cat] = unifiedMaterials.filter((m) => m.category === cat).length;
    });
    return counts;
  }, [unifiedMaterials]);

  const filteredMaterials = useMemo(() => {
    const q = materialSearch.trim().toLowerCase();
    return unifiedMaterials.filter((m) => {
      if (materialFilter !== 'All' && m.category !== materialFilter) return false;
      if (q) {
        const hay = `${m.type} ${m.size} ${m.quantity} ${m.location} ${m.taskTitle || ''} ${m.taskStage || ''} ${m.notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [unifiedMaterials, materialFilter, materialSearch]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (filterStage !== 'All' && t.stage !== filterStage) return false;
      if (filterArea !== 'All' && t.area !== filterArea) return false;
      if (q) {
        const hay = `${t.title} ${t.area} ${t.assignee} ${t.stage}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tasks, searchQuery, filterStage, filterArea]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const ready = tasks.filter((t) => t.status === 'Ready to Start').length;
    const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
    const completed = tasks.filter((t) => t.status === 'Completed').length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

    const byStage = STAGES.map((stage) => {
      const sTasks = tasks.filter((t) => t.stage === stage);
      const sDone = sTasks.filter((t) => t.status === 'Completed').length;
      return {
        stage,
        total: sTasks.length,
        done: sDone,
        inProgress: sTasks.filter((t) => t.status === 'In Progress').length,
        ready: sTasks.filter((t) => t.status === 'Ready to Start').length,
        pct: sTasks.length > 0 ? Math.round((sDone / sTasks.length) * 100) : 0,
      };
    });

    return { total, ready, inProgress, completed, pct, byStage };
  }, [tasks, STAGES]);

  const detailTask = useMemo(
    () => tasks.find((t) => t.id === detailTaskId) || null,
    [tasks, detailTaskId]
  );

  const selectedPin = useMemo(
    () => pins.find((p) => p.id === selectedPinId) || pins[0] || null,
    [pins, selectedPinId]
  );

  const pinLinkedTasks = useMemo(() => {
    if (!selectedPin) return [];
    return tasks.filter(
      (t) => (t.area || '').toLowerCase() === (selectedPin.area || '').toLowerCase()
    );
  }, [tasks, selectedPin]);

  // ============================================================================
  // MATERIAL CONTROL ACTIONS (MANUAL + LINKED TASK SYNC)
  // ============================================================================
  const openNewMaterialModal = (defaultCategory = 'To Order') => {
    setEditingMaterialId(null);
    setMaterialForm({
      type: '',
      size: '',
      quantity: '',
      category: defaultCategory,
      location: '',
      notes: '',
    });
    setShowMaterialModal(true);
  };

  const openEditMaterialModal = (item) => {
    setEditingMaterialId(item.id);
    setMaterialForm({
      type: item.type || '',
      size: item.size || '',
      quantity: item.quantity || '',
      category: item.category || 'To Order',
      location: item.location || '',
      notes: item.notes || '',
    });
    setShowMaterialModal(true);
  };

  const handleSaveManualMaterial = () => {
    if (!materialForm.type.trim() || !materialForm.quantity.trim()) {
      showToast('Enter material name and quantity');
      return;
    }
    if (editingMaterialId) {
      const updated = {
        id: editingMaterialId,
        type: materialForm.type.trim(),
        size: materialForm.size.trim(),
        quantity: materialForm.quantity.trim(),
        category: materialForm.category,
        location: materialForm.location.trim(),
        notes: materialForm.notes.trim(),
      };
      setManualMaterials((prev) =>
        prev.map((m) => (m.id === editingMaterialId ? updated : m))
      );
      syncDoc('vd_materials', updated);
      showToast('Material updated');
    } else {
      const newItem = {
        id: `mm-${Date.now()}`,
        type: materialForm.type.trim(),
        size: materialForm.size.trim(),
        quantity: materialForm.quantity.trim(),
        category: materialForm.category,
        location: materialForm.location.trim(),
        notes: materialForm.notes.trim(),
      };
      setManualMaterials((prev) => [newItem, ...prev]);
      syncDoc('vd_materials', newItem);
      showToast('Material added');
    }
    setShowMaterialModal(false);
  };

  const handleMoveMaterialCategory = (item, newCategory) => {
    if (item.category === newCategory) return;

    if (item.source === 'manual') {
      setManualMaterials((prev) =>
        prev.map((m) => {
          if (m.id !== item.id) return m;
          const updated = { ...m, category: newCategory };
          syncDoc('vd_materials', updated);
          return updated;
        })
      );
    } else {
      // Update inside the linked task so Tasks & Materials stay 100% synced
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== item.taskId) return t;
          const updatedList = (t[item.taskField] || []).map((m) =>
            m.id === item.matId ? { ...m, status: newCategory } : m
          );
          const updatedTask = { ...t, [item.taskField]: updatedList };
          syncDoc('vd_tasks', updatedTask);
          return updatedTask;
        })
      );
    }
    showToast(`Moved to ${newCategory}`);
  };

  // ============================================================================
  // CATEGORY (STAGE) ACTIONS
  // ============================================================================
  const handleAddCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) {
      showToast('Enter a category name');
      return;
    }
    const exists = stageItems.some(
      (s) => s.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      showToast('Category already exists');
      return;
    }
    const newItem = {
      id: `stage-${Date.now()}`,
      name: trimmed,
      color: newCategoryColor,
      order: stageItems.length,
    };
    setStageItems((prev) => [...prev, newItem]);
    syncDoc('vd_stages', newItem);
    setNewCategoryName('');
    showToast(`Added "${trimmed}"`);
  };

  const handleDeleteCategory = (stageObj) => {
    if (stageItems.length <= 1) {
      showToast('Keep at least one category');
      return;
    }
    setStageItems((prev) => prev.filter((s) => s.id !== stageObj.id));
    removeCloudDoc('vd_stages', stageObj.id);
    if (filterStage === stageObj.name) setFilterStage('All');
    showToast(`Removed "${stageObj.name}"`);
  };

  // ============================================================================
  // TASK ACTIONS
  // ============================================================================
  const openNewTask = (
    defaultStatus = 'Ready to Start',
    defaultStage = STAGES[0] || 'Drywall',
    defaultArea = ''
  ) => {
    setEditingTaskId(null);
    setTaskForm({
      title: '',
      stage: defaultStage,
      area: defaultArea,
      status: defaultStatus,
      priority: 'Medium',
      assignee: userName,
      dueDate: '',
      notes: '',
      materials: [],
      leftoverMaterials: [],
      photos: [],
    });
    setMatInput({ type: '', size: '', quantity: '' });
    setShowTaskModal(true);
  };

  const handleSaveTask = () => {
    if (!taskForm.title.trim()) {
      showToast('Enter a task title first');
      return;
    }

    // Auto-include any material typed into the input box if user forgot to tap + Add
    const isLeftover = taskForm.status === 'Completed';
    const matField = isLeftover ? 'leftoverMaterials' : 'materials';
    let nextForm = { ...taskForm };
    if (matInput.type.trim()) {
      const pendingMat = {
        id: `mat-${Date.now()}`,
        type: matInput.type.trim(),
        size: matInput.size.trim(),
        quantity: matInput.quantity.trim() || '1',
        status: isLeftover ? 'Leftover' : 'To Order',
      };
      nextForm = {
        ...nextForm,
        [matField]: [...(nextForm[matField] || []), pendingMat],
      };
      setMatInput({ type: '', size: '', quantity: '' });
    }

    if (editingTaskId) {
      const existing = tasks.find((t) => t.id === editingTaskId);
      const updated = {
        ...existing,
        ...nextForm,
        title: nextForm.title.trim(),
        area: nextForm.area.trim() || 'General Area',
      };
      setTasks((prev) => prev.map((t) => (t.id === editingTaskId ? updated : t)));
      syncDoc('vd_tasks', updated);
      showToast('Task updated');
    } else {
      const newTask = {
        id: `task-${Date.now()}`,
        ...nextForm,
        title: nextForm.title.trim(),
        area: nextForm.area.trim() || 'General Area',
        comments: [],
      };
      setTasks((prev) => [newTask, ...prev]);
      syncDoc('vd_tasks', newTask);
      showToast('Task created');
    }
    setShowTaskModal(false);
  };

  const updateTaskStatus = (taskId, newStatus) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const updated = { ...t, status: newStatus };
        syncDoc('vd_tasks', updated);
        return updated;
      })
    );
    showToast(`Moved to ${newStatus}`);
  };

  const addMaterialToForm = () => {
    if (!matInput.type.trim()) {
      showToast('Enter the material type first');
      return;
    }
    const isLeftover = taskForm.status === 'Completed';
    const field = isLeftover ? 'leftoverMaterials' : 'materials';
    const item = {
      id: `mat-${Date.now()}`,
      type: matInput.type.trim(),
      size: matInput.size.trim(),
      quantity: matInput.quantity.trim() || '1',
      status: isLeftover ? 'Leftover' : 'To Order',
    };
    setTaskForm((prev) => ({ ...prev, [field]: [...(prev[field] || []), item] }));
    setMatInput({ type: '', size: '', quantity: '' });
    showToast(isLeftover ? 'Leftover material added' : 'Required material added');
  };

  const addMaterialToDetail = (task) => {
    if (!detailMatInput.type.trim()) {
      showToast('Enter the material type first');
      return;
    }
    const isLeftover = task.status === 'Completed';
    const field = isLeftover ? 'leftoverMaterials' : 'materials';
    const item = {
      id: `mat-${Date.now()}`,
      type: detailMatInput.type.trim(),
      size: detailMatInput.size.trim(),
      quantity: detailMatInput.quantity.trim() || '1',
      status: isLeftover ? 'Leftover' : 'To Order',
    };
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== task.id) return t;
        const updated = { ...t, [field]: [...(t[field] || []), item] };
        syncDoc('vd_tasks', updated);
        return updated;
      })
    );
    setDetailMatInput({ type: '', size: '', quantity: '' });
    showToast(isLeftover ? 'Leftover added to Materials' : 'Required material added to Materials');
  };

  const removeMaterialFromDetail = (taskId, field, matId) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== taskId) return t;
        const updated = { ...t, [field]: (t[field] || []).filter((m) => m.id !== matId) };
        syncDoc('vd_tasks', updated);
        return updated;
      })
    );
  };

  const handleTaskPhotoSelect = (e, taskId) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const newPhoto = { id: `ph-${Date.now()}`, uri: reader.result };
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t;
          const updated = { ...t, photos: [...(t.photos || []), newPhoto] };
          syncDoc('vd_tasks', updated);
          return updated;
        })
      );
      showToast('Photo attached');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleBlueprintUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setBlueprintImageUri(reader.result);
      showToast('Blueprint loaded');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const addCommentToDetail = () => {
    if (!detailTask) return;
    if (!commentInput.trim()) {
      showToast('Write a comment first');
      return;
    }
    const newComment = {
      id: `c-${Date.now()}`,
      author: userName,
      text: commentInput.trim(),
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== detailTask.id) return t;
        const updated = { ...t, comments: [...(t.comments || []), newComment] };
        syncDoc('vd_tasks', updated);
        return updated;
      })
    );
    setCommentInput('');
  };

  // ============================================================================
  // TO-DO ACTIONS
  // ============================================================================
  const addTodoList = () => {
    if (!newTodoTitle.trim()) {
      showToast('Enter a checklist title first');
      return;
    }
    const newList = {
      id: `todo-${Date.now()}`,
      title: newTodoTitle.trim(),
      stage: 'All',
      items: [],
    };
    setTodos((prev) => [newList, ...prev]);
    syncDoc('vd_todos', newList);
    setNewTodoTitle('');
    showToast('To-Do list created');
  };

  const toggleTodoItem = (todoId, itemId) => {
    setTodos((prev) =>
      prev.map((list) => {
        if (list.id !== todoId) return list;
        const updated = {
          ...list,
          items: list.items.map((it) =>
            it.id === itemId ? { ...it, done: !it.done } : it
          ),
        };
        syncDoc('vd_todos', updated);
        return updated;
      })
    );
  };

  const addTodoItem = (todoId) => {
    const text = (todoItemDrafts[todoId] || '').trim();
    if (!text) {
      showToast('Enter a checklist item first');
      return;
    }
    setTodos((prev) =>
      prev.map((list) => {
        if (list.id !== todoId) return list;
        const updated = {
          ...list,
          items: [...list.items, { id: `ti-${Date.now()}`, text, done: false }],
        };
        syncDoc('vd_todos', updated);
        return updated;
      })
    );
    setTodoItemDrafts((prev) => ({ ...prev, [todoId]: '' }));
  };

  // ============================================================================
  // BLUEPRINT PIN ACTIONS
  // ============================================================================
  const handleAddPin = () => {
    if (!newPinForm.area.trim()) {
      showToast('Enter a room or area name');
      return;
    }
    const roomMatch = DEFAULT_BLUEPRINT_ROOMS.find(
      (r) => r.label.toLowerCase() === newPinForm.area.trim().toLowerCase()
    );
    const created = {
      id: `pin-${Date.now()}`,
      label: newPinForm.label.trim() || newPinForm.area.trim(),
      area: newPinForm.area.trim(),
      stage: newPinForm.stage,
      x: roomMatch ? roomMatch.x + roomMatch.w / 2 : 50,
      y: roomMatch ? roomMatch.y + roomMatch.h / 2 : 50,
    };
    setPins((prev) => [...prev, created]);
    syncDoc('vd_pins', created);
    setSelectedPinId(created.id);
    setShowAddPinModal(false);
    setNewPinForm({ label: '', area: 'Room 301', stage: 'Drywall' });
    showToast('Blueprint shortcut added');
  };

  const handleConfirmDeleteAction = () => {
    if (!confirmDelete) return;
    if (confirmDelete.type === 'task') {
      setTasks((prev) => prev.filter((t) => t.id !== confirmDelete.id));
      removeCloudDoc('vd_tasks', confirmDelete.id);
      if (detailTaskId === confirmDelete.id) setDetailTaskId(null);
      showToast('Task deleted');
    } else if (confirmDelete.type === 'todo') {
      setTodos((prev) => prev.filter((td) => td.id !== confirmDelete.id));
      removeCloudDoc('vd_todos', confirmDelete.id);
      showToast('To-Do list deleted');
    } else if (confirmDelete.type === 'pin') {
      setPins((prev) => prev.filter((p) => p.id !== confirmDelete.id));
      removeCloudDoc('vd_pins', confirmDelete.id);
      showToast('Shortcut removed');
    } else if (confirmDelete.type === 'manualMaterial') {
      setManualMaterials((prev) => prev.filter((m) => m.id !== confirmDelete.id));
      removeCloudDoc('vd_materials', confirmDelete.id);
      showToast('Material removed');
    } else if (confirmDelete.type === 'taskMaterial') {
      removeMaterialFromDetail(confirmDelete.taskId, confirmDelete.taskField, confirmDelete.matId);
      showToast('Material removed from task');
    }
    setConfirmDelete(null);
  };

  // ============================================================================
  // NAVIGATION ITEMS
  // ============================================================================
  const navItems = [
    { id: 'dashboard', label: 'Overview', icon: LayoutGrid },
    { id: 'tasks', label: 'Tasks', icon: Layers },
    { id: 'materials', label: 'Materials', icon: Package },
    { id: 'blueprints', label: 'Blueprints', icon: MapIcon },
    { id: 'todos', label: 'To-Do Lists', icon: CheckSquare },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
  ];

  // ============================================================================
  // RENDER: DASHBOARD
  // ============================================================================
  const renderDashboard = () => (
    <div className="p-5 md:p-6 space-y-6 overflow-y-auto h-full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Project Overview</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Vision Drywall • Interior Finish live tracking • {stats.total} total tasks
          </p>
        </div>
        <button
          onClick={() => openNewTask()}
          className="inline-flex items-center gap-1.5 bg-[#335DFF] hover:bg-[#254CE6] text-white font-bold text-sm px-4 py-2.5 rounded-lg transition shadow-sm"
        >
          <Plus size={18} /> New Task
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-[#1C1E21] text-white rounded-xl p-4 border border-neutral-800">
          <p className="text-xs font-semibold text-neutral-400">Overall Progress</p>
          <p className="text-3xl font-extrabold mt-1.5">{stats.pct}%</p>
          <div className="h-2 bg-neutral-700 rounded-full mt-3 overflow-hidden">
            <div className="h-full bg-[#335DFF] rounded-full transition-all" style={{ width: `${stats.pct}%` }} />
          </div>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <p className="text-xs font-semibold text-slate-500">Ready to Start</p>
          <p className="text-3xl font-extrabold text-amber-600 mt-1.5">{stats.ready}</p>
          <p className="text-xs text-slate-400 mt-1">cleared</p>
        </div>
        <div className="bg-white rounded-xl p-4 border border-slate-200">
          <p className="text-xs font-semibold text-slate-500">In Progress</p>
          <p className="text-3xl font-extrabold text-[#335DFF] mt-1.5">{stats.inProgress}</p>
          <p className="text-xs text-slate-400 mt-1">active on site</p>
        </div>
        <button
          onClick={() => {
            setMaterialFilter('To Order');
            setActiveTab('materials');
          }}
          className="text-left bg-white rounded-xl p-4 border border-slate-200 hover:border-amber-400 transition"
        >
          <p className="text-xs font-semibold text-slate-500">Materials to Order</p>
          <p className="text-3xl font-extrabold text-amber-600 mt-1.5">
            {materialCounts['To Order'] || 0}
          </p>
          <p className="text-xs text-slate-400 mt-1">tap to manage</p>
        </button>
      </div>

      {/* Stage Progress */}
      <div>
        <h2 className="text-base font-extrabold text-slate-900 mb-3">Progress by Stage</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {stats.byStage.map((item, idx) => (
            <button
              key={item.stage}
              onClick={() => {
                setFilterStage(item.stage);
                setActiveTab('tasks');
              }}
              className="text-left bg-white rounded-2xl p-4 border border-slate-200 hover:border-[#335DFF]/60 hover:shadow-sm transition"
            >
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2">
                  <span
                    className="w-6 h-6 rounded-md text-white text-xs font-extrabold flex items-center justify-center"
                    style={{ backgroundColor: STAGE_COLORS[item.stage] }}
                  >
                    {idx + 1}
                  </span>
                  <span className="text-sm font-extrabold text-slate-900">{item.stage}</span>
                </div>
                <span className="text-sm font-extrabold" style={{ color: STAGE_COLORS[item.stage] }}>
                  {item.pct}%
                </span>
              </div>
              <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${item.pct}%`, backgroundColor: STAGE_COLORS[item.stage] }}
                />
              </div>
              <div className="flex justify-between text-xs text-slate-500 mt-2">
                <span>{item.done} done</span>
                <span>{item.inProgress} active</span>
                <span>{item.ready} ready</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  // ============================================================================
  // RENDER: TASKS (3-COLUMN KANBAN)
  // ============================================================================
  const renderTasks = () => (
    <div className="flex flex-col h-full p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Task Board</h1>
          <p className="text-xs text-slate-500">Tap any card to manage materials, photos & comments</p>
        </div>
        <button
          onClick={() => openNewTask()}
          className="inline-flex items-center gap-1.5 bg-[#335DFF] hover:bg-[#254CE6] text-white font-bold text-sm px-4 py-2.5 rounded-xl transition shadow-sm"
        >
          <Plus size={18} /> New Task
        </button>
      </div>

      {/* Search & Filter Chips */}
      <div className="mb-4 space-y-2.5">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search task, room, or assignee..."
            className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#335DFF]"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 items-center">
          {['All', ...STAGES].map((st) => {
            const active = filterStage === st;
            return (
              <button
                key={st}
                onClick={() => setFilterStage(st)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-300 hover:border-slate-400'
                }`}
              >
                {st}
              </button>
            );
          })}
          <button
            onClick={() => setShowCategoriesModal(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap border border-dashed border-[#335DFF] text-[#335DFF] bg-blue-50 hover:bg-[#335DFF] hover:text-white transition"
            title="Add or delete categories"
          >
            <Plus size={13} /> Categories
          </button>
          {filterArea !== 'All' && (
            <button
              onClick={() => setFilterArea('All')}
              className="px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap bg-blue-100 text-blue-900 border border-[#335DFF]"
            >
              Area: {filterArea} ✕
            </button>
          )}
        </div>
      </div>

      {/* Kanban Columns */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4 overflow-y-auto pb-4 items-start">
        {STATUSES.map((status) => {
          const colTasks = filteredTasks.filter((t) => t.status === status);
          const sc = STATUS_COLORS[status];
          return (
            <div
              key={status}
              className="bg-slate-100 border border-slate-200 rounded-2xl p-3 flex flex-col min-h-[260px]"
            >
              <div className="flex items-center justify-between mb-3 px-1">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: sc.dot }} />
                  <h3 className="text-sm font-extrabold text-slate-900">{status}</h3>
                  <span className="bg-white text-slate-700 text-xs font-extrabold px-2 py-0.5 rounded-full border border-slate-200">
                    {colTasks.length}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 flex-1">
                {colTasks.length === 0 ? (
                  <div className="border border-dashed border-slate-300 rounded-xl p-6 text-center text-xs text-slate-400">
                    No tasks
                  </div>
                ) : (
                  colTasks.map((task) => {
                    const isDone = task.status === 'Completed';
                    const matList = isDone ? task.leftoverMaterials || [] : task.materials || [];
                    const pr = PRIORITY_COLORS[task.priority] || PRIORITY_COLORS.Medium;
                    return (
                      <button
                        key={task.id}
                        onClick={() => setDetailTaskId(task.id)}
                        className="w-full text-left bg-white rounded-xl p-3.5 border border-slate-200 hover:border-[#335DFF]/60 hover:shadow-sm transition"
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span
                            className="text-[11px] font-extrabold px-2 py-0.5 rounded-md"
                            style={{
                              backgroundColor: `${getStageColor(task.stage)}18`,
                              color: getStageColor(task.stage),
                            }}
                          >
                            {task.stage}
                          </span>
                          <span
                            className="text-[10px] font-bold px-2 py-0.5 rounded-md"
                            style={{ backgroundColor: pr.bg, color: pr.text }}
                          >
                            {task.priority}
                          </span>
                        </div>

                        <p className="text-sm font-bold text-slate-900 leading-snug">{task.title}</p>
                        <p className="text-xs text-slate-500 flex items-center gap-1 mt-1.5">
                          <MapPin size={12} /> {task.area}
                        </p>

                        {matList.length > 0 && (
                          <div
                            className={`inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-md mt-2 ${
                              isDone ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            <Package size={12} />
                            {matList.length} {isDone ? 'leftover' : 'required'} item(s)
                          </div>
                        )}

                        <div className="flex items-center justify-between border-t border-slate-100 mt-3 pt-2 text-[11px] text-slate-500">
                          <span className="font-semibold">{task.assignee || 'Unassigned'}</span>
                          <div className="flex items-center gap-2.5 font-bold text-slate-600">
                            {(task.photos || []).length > 0 && (
                              <span className="inline-flex items-center gap-0.5">
                                <Camera size={12} /> {task.photos.length}
                              </span>
                            )}
                            {(task.comments || []).length > 0 && (
                              <span className="inline-flex items-center gap-0.5">
                                <MessageSquare size={12} /> {task.comments.length}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  // ============================================================================
  // RENDER: MATERIALS CONTROL TAB (TO ORDER, ON JOBSITE, LEFTOVER, SUPPLY)
  // ============================================================================
  const renderMaterials = () => (
    <div className="flex flex-col h-full p-5 md:p-6 overflow-y-auto">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Material Control</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track To Order, On Jobsite, Leftover & Supply — auto-linked to every task&apos;s required materials
          </p>
        </div>
        <button
          onClick={() => openNewMaterialModal(materialFilter === 'All' ? 'To Order' : materialFilter)}
          className="inline-flex items-center gap-1.5 bg-[#335DFF] hover:bg-[#254CE6] text-white font-bold text-sm px-4 py-2.5 rounded-xl transition shadow-sm"
        >
          <Plus size={18} /> Add Material
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {MATERIAL_CATEGORIES.map((cat) => {
          const meta = MATERIAL_META[cat];
          const active = materialFilter === cat;
          const Icon =
            cat === 'To Order'
              ? ShoppingCart
              : cat === 'Supply'
              ? Wrench
              : Package;
          return (
            <button
              key={cat}
              onClick={() => setMaterialFilter(active ? 'All' : cat)}
              className={`text-left bg-white rounded-2xl p-4 border transition ${
                active
                  ? 'border-[#335DFF] ring-2 ring-[#335DFF]/20 shadow-sm'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-extrabold text-slate-600">{meta.label}</span>
                <Icon size={15} style={{ color: meta.dot }} />
              </div>
              <p className="text-2xl font-extrabold text-slate-900">{materialCounts[cat] || 0}</p>
              <p className="text-[11px] text-slate-400 mt-0.5">{meta.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Search & Filter Chips */}
      <div className="mb-4 space-y-2.5">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={materialSearch}
            onChange={(e) => setMaterialSearch(e.target.value)}
            placeholder="Search material, size, room, or task..."
            className="w-full bg-white border border-slate-300 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#335DFF]"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {['All', ...MATERIAL_CATEGORIES].map((cat) => {
            const active = materialFilter === cat;
            return (
              <button
                key={cat}
                onClick={() => setMaterialFilter(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-300 hover:border-slate-400'
                }`}
              >
                {cat} ({materialCounts[cat] || 0})
              </button>
            );
          })}
        </div>
      </div>

      {/* Unified Materials List */}
      {filteredMaterials.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-sm text-slate-400">
          No materials found in this view. Add one with <strong>+ Add Material</strong> or add required materials inside any task.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pb-6">
          {filteredMaterials.map((item) => {
            const meta = MATERIAL_META[item.category] || MATERIAL_META['To Order'];
            return (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col gap-3 hover:border-slate-300 transition"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                      <span
                        className="text-[10px] font-extrabold px-2 py-0.5 rounded-full"
                        style={{ backgroundColor: meta.bg, color: meta.text }}
                      >
                        {item.category}
                      </span>
                      {item.source === 'task' ? (
                        <button
                          onClick={() => setDetailTaskId(item.taskId)}
                          className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-[#335DFF] border border-blue-200 hover:bg-blue-100 transition"
                          title="Open linked task"
                        >
                          <Layers size={10} />
                          Linked: {item.taskTitle}
                        </button>
                      ) : (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">
                          Manual Inventory
                        </span>
                      )}
                    </div>

                    <h3 className="text-sm font-extrabold text-slate-900 leading-snug">
                      {item.type}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-1">
                      {item.size && <span>Size: <strong className="text-slate-700">{item.size}</strong></span>}
                      <span>Qty: <strong className="text-slate-900">{item.quantity}</strong></span>
                      {item.location && (
                        <span className="inline-flex items-center gap-0.5">
                          <MapPin size={11} /> {item.location}
                        </span>
                      )}
                    </div>
                    {item.notes && (
                      <p className="text-xs text-slate-500 mt-1.5">{item.notes}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {item.source === 'manual' && (
                      <button
                        onClick={() => openEditMaterialModal(item)}
                        className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg"
                        title="Edit material"
                      >
                        <Edit3 size={15} />
                      </button>
                    )}
                    <button
                      onClick={() =>
                        item.source === 'manual'
                          ? setConfirmDelete({
                              type: 'manualMaterial',
                              id: item.id,
                              label: item.type,
                            })
                          : setConfirmDelete({
                              type: 'taskMaterial',
                              taskId: item.taskId,
                              taskField: item.taskField,
                              matId: item.matId,
                              label: `${item.type} (from ${item.taskTitle})`,
                            })
                      }
                      className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg"
                      title="Delete material"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {/* Quick Status Switcher (Syncs back to Linked Task automatically) */}
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                  {MATERIAL_CATEGORIES.map((cat) => {
                    const active = item.category === cat;
                    const cMeta = MATERIAL_META[cat];
                    return (
                      <button
                        key={cat}
                        onClick={() => handleMoveMaterialCategory(item, cat)}
                        className={`flex-1 min-w-[78px] py-1.5 px-2 rounded-lg text-[10px] font-extrabold border transition ${
                          active
                            ? 'border-transparent shadow-sm'
                            : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                        }`}
                        style={active ? { backgroundColor: cMeta.bg, color: cMeta.text } : undefined}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  // ============================================================================
  // RENDER: BLUEPRINTS (iPAD SPLIT VIEW)
  // ============================================================================
  const renderBlueprints = () => (
    <div className="flex flex-col h-full p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Interactive Blueprints</h1>
          <p className="text-xs text-slate-500">Tap any room shortcut to open or create linked tasks</p>
        </div>
        <div className="flex gap-2">
          <input
            ref={blueprintFileRef}
            type="file"
            accept="image/*"
            onChange={handleBlueprintUpload}
            className="hidden"
          />
          <button
            onClick={() => blueprintFileRef.current?.click()}
            className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-900 font-bold text-xs px-3.5 py-2.5 rounded-xl"
          >
            <Upload size={15} /> Upload Plan
          </button>
          <button
            onClick={() => setShowAddPinModal(true)}
            className="inline-flex items-center gap-1.5 bg-[#335DFF] hover:bg-[#254CE6] text-white font-bold text-xs px-3.5 py-2.5 rounded-xl transition shadow-sm"
          >
            <MapPin size={15} /> Add Shortcut
          </button>
        </div>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-0">
        {/* Floor Plan Canvas */}
        <div className="lg:col-span-2 relative bg-slate-900 rounded-2xl overflow-hidden min-h-[380px] border border-slate-800">
          {blueprintImageUri ? (
            <img
              src={blueprintImageUri}
              alt="Uploaded Blueprint"
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="absolute inset-0">
              {DEFAULT_BLUEPRINT_ROOMS.map((room) => (
                <button
                  key={room.id}
                  onClick={() => {
                    const existing = pins.find(
                      (p) => p.area.toLowerCase() === room.label.toLowerCase()
                    );
                    if (existing) {
                      setSelectedPinId(existing.id);
                    } else {
                      setNewPinForm({ label: room.label, area: room.label, stage: 'Drywall' });
                      setShowAddPinModal(true);
                    }
                  }}
                  style={{
                    left: `${room.x}%`,
                    top: `${room.y}%`,
                    width: `${room.w}%`,
                    height: `${room.h}%`,
                  }}
                  className="absolute bg-slate-800 hover:bg-slate-700/90 border-2 border-slate-400/70 rounded-lg flex flex-col items-center justify-center p-2 transition text-center"
                >
                  <span className="text-slate-100 text-xs sm:text-sm font-extrabold">{room.label}</span>
                  <span className="text-slate-400 text-[10px] mt-0.5">{room.subtitle}</span>
                </button>
              ))}
            </div>
          )}

          {/* Shortcut Pins */}
          {pins.map((pin) => {
            const active = selectedPin && selectedPin.id === pin.id;
            return (
              <button
                key={pin.id}
                onClick={() => setSelectedPinId(pin.id)}
                style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-extrabold shadow-lg transition ${
                  active
                    ? 'bg-[#335DFF] text-white scale-105 z-10 ring-2 ring-white'
                    : 'bg-slate-800 text-white hover:bg-[#335DFF]'
                }`}
              >
                <MapPin size={13} />
                {pin.label}
              </button>
            );
          })}
        </div>

        {/* Linked Tasks Inspector */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col min-h-[280px] overflow-y-auto">
          {selectedPin ? (
            <>
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">{selectedPin.area}</h2>
                  <p className="text-xs text-slate-500">
                    {selectedPin.stage} • {pinLinkedTasks.length} task(s)
                  </p>
                </div>
                <button
                  onClick={() =>
                    setConfirmDelete({ type: 'pin', id: selectedPin.id, label: selectedPin.label })
                  }
                  className="text-red-500 hover:bg-red-50 p-1.5 rounded-lg"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <button
                onClick={() => openNewTask('Ready to Start', selectedPin.stage, selectedPin.area)}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-[#335DFF] hover:bg-[#254CE6] text-white font-bold text-xs py-2.5 rounded-xl mb-3 transition shadow-sm"
              >
                <Plus size={15} /> New Task in {selectedPin.area}
              </button>

              <div className="space-y-2 flex-1">
                {pinLinkedTasks.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">
                    No tasks linked to this room yet.
                  </p>
                ) : (
                  pinLinkedTasks.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setDetailTaskId(t.id)}
                      className="w-full text-left bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl p-3 transition"
                    >
                      <p className="text-xs font-extrabold text-slate-900">{t.title}</p>
                      <div className="flex items-center justify-between mt-1.5 text-[11px]">
                        <span className="font-bold" style={{ color: getStageColor(t.stage) }}>
                          {t.stage}
                        </span>
                        <span className="text-slate-500 font-semibold">{t.status}</span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </>
          ) : (
            <p className="text-xs text-slate-400 text-center my-auto">
              Select a room or pin on the blueprint to inspect linked tasks.
            </p>
          )}
        </div>
      </div>
    </div>
  );

  // ============================================================================
  // RENDER: TO-DO LISTS
  // ============================================================================
  const renderTodos = () => (
    <div className="p-5 md:p-6 space-y-5 overflow-y-auto h-full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">To-Do Lists</h1>
          <p className="text-xs text-slate-500">Field checklists & daily punch lists</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <input
            value={newTodoTitle}
            onChange={(e) => setNewTodoTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addTodoList()}
            placeholder="New checklist title..."
            className="flex-1 sm:w-64 bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#335DFF]"
          />
          <button
            onClick={addTodoList}
            className="inline-flex items-center gap-1.5 bg-[#335DFF] hover:bg-[#254CE6] text-white font-bold text-sm px-4 py-2.5 rounded-xl whitespace-nowrap transition shadow-sm"
          >
            <Plus size={18} /> Create List
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {todos.map((list) => {
          const doneCount = list.items.filter((i) => i.done).length;
          return (
            <div
              key={list.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-slate-900 text-base">{list.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {doneCount}/{list.items.length} completed
                  </p>
                </div>
                <button
                  onClick={() =>
                    setConfirmDelete({ type: 'todo', id: list.id, label: list.title })
                  }
                  className="text-slate-400 hover:text-red-500 p-1 rounded-lg"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <div className="space-y-2">
                {list.items.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => toggleTodoItem(list.id, item.id)}
                    className="w-full text-left flex items-start gap-2.5 p-2 rounded-xl hover:bg-slate-50 transition"
                  >
                    {item.done ? (
                      <CheckSquare2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Square size={18} className="text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <span
                      className={`text-sm ${
                        item.done ? 'line-through text-slate-400' : 'text-slate-800'
                      }`}
                    >
                      {item.text}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex gap-2 pt-2 border-t border-slate-100">
                <input
                  value={todoItemDrafts[list.id] || ''}
                  onChange={(e) =>
                    setTodoItemDrafts((prev) => ({ ...prev, [list.id]: e.target.value }))
                  }
                  onKeyDown={(e) => e.key === 'Enter' && addTodoItem(list.id)}
                  placeholder="Add item..."
                  className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#335DFF]"
                />
                <button
                  onClick={() => addTodoItem(list.id)}
                  className="bg-slate-900 hover:bg-slate-800 text-white px-3 rounded-xl flex items-center justify-center"
                >
                  <Plus size={16} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  // ============================================================================
  // RENDER: REPORTS
  // ============================================================================
  const renderReports = () => (
    <div className="p-5 md:p-6 space-y-5 overflow-y-auto h-full">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Progress Reports</h1>
        <p className="text-xs text-slate-500">Vision Drywall stage summary & material overview</p>
      </div>

      <div className="bg-white rounded-2xl p-5 border border-slate-200 space-y-3">
        <h2 className="text-base font-extrabold text-slate-900 mb-2">Stage Breakdown</h2>
        {stats.byStage.map((s) => (
          <div key={s.stage} className="flex items-center gap-3 py-1.5">
            <span className="w-28 text-sm font-bold text-slate-900 shrink-0">{s.stage}</span>
            <div className="flex-1 h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{ width: `${s.pct}%`, backgroundColor: STAGE_COLORS[s.stage] }}
              />
            </div>
            <span className="w-10 text-right text-xs font-extrabold text-slate-900">{s.pct}%</span>
            <span className="w-10 text-right text-xs text-slate-500">
              {s.done}/{s.total}
            </span>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl p-5 border border-slate-200 space-y-3">
        <h2 className="text-base font-extrabold text-slate-900">Material Control Summary</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {MATERIAL_CATEGORIES.map((cat) => {
            const meta = MATERIAL_META[cat];
            return (
              <div
                key={cat}
                className="rounded-xl p-3 border"
                style={{ backgroundColor: meta.bg, borderColor: meta.border }}
              >
                <p className="text-xs font-bold" style={{ color: meta.text }}>{cat}</p>
                <p className="text-2xl font-extrabold mt-1" style={{ color: meta.text }}>
                  {materialCounts[cat] || 0}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  // ============================================================================
  // ROOT LAYOUT
  // ============================================================================
  return (
    <div className="h-screen w-screen flex flex-col md:flex-row bg-slate-50 text-slate-900 overflow-hidden font-sans">
      {/* Hidden global photo inputs for Task Details */}
      <input
        ref={cameraFileRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => detailTask && handleTaskPhotoSelect(e, detailTask.id)}
        className="hidden"
      />
      <input
        ref={galleryFileRef}
        type="file"
        accept="image/*"
        onChange={(e) => detailTask && handleTaskPhotoSelect(e, detailTask.id)}
        className="hidden"
      />

      {/* iPad Sidebar (Desktop / Tablet Landscape) */}
      <aside className="hidden md:flex w-60 bg-[#1C1E21] text-white flex-col p-4 shrink-0">
        <div className="flex items-center gap-2.5 px-1 pb-2">
          <VisionDrywallLogo size={34} />
          <div>
            <p className="font-extrabold text-sm tracking-wide leading-tight uppercase">
              Vision Drywall
            </p>
            <p className="text-[10px] text-neutral-400 tracking-wider uppercase">
              ProjMan
            </p>
          </div>
        </div>

        <nav className="mt-6 space-y-1.5 flex-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-bold transition ${
                  active
                    ? 'bg-[#335DFF] text-white shadow-sm'
                    : 'text-neutral-300 hover:bg-neutral-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon size={18} />
                  {item.label}
                </span>
                {item.id === 'materials' && (materialCounts['To Order'] || 0) > 0 && (
                  <span
                    className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full ${
                      active ? 'bg-white text-[#335DFF]' : 'bg-amber-500 text-slate-950'
                    }`}
                  >
                    {materialCounts['To Order']}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-neutral-800 space-y-2 px-1">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold">
            {isFirebaseConfigured && cloudReady ? (
              <>
                <Wifi size={13} className="text-emerald-400" />
                <span className="text-emerald-400">Cloud Sync Live</span>
              </>
            ) : (
              <>
                <WifiOff size={13} className="text-blue-400" />
                <span className="text-blue-400">Local Mode</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-neutral-300">
            <UserCircle size={20} className="text-[#335DFF]" />
            <span className="font-semibold">{userName}</span>
          </div>
          <p className="text-[10px] text-neutral-500 pt-1">
            Vision Drywall Ltd. • Toronto, ON
          </p>
        </div>
      </aside>

      {/* Mobile / Narrow Top Header */}
      <header className="md:hidden bg-[#1C1E21] text-white p-3 space-y-2.5 shrink-0">
        <div className="flex items-center gap-2">
          <VisionDrywallLogo size={24} />
          <span className="font-extrabold text-sm tracking-wide uppercase">
            Vision Drywall
          </span>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap ${
                  active ? 'bg-[#335DFF] text-white' : 'bg-neutral-800 text-neutral-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Workspace */}
      <main className="flex-1 min-h-0 overflow-hidden">
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'tasks' && renderTasks()}
        {activeTab === 'materials' && renderMaterials()}
        {activeTab === 'blueprints' && renderBlueprints()}
        {activeTab === 'todos' && renderTodos()}
        {activeTab === 'reports' && renderReports()}
      </main>

      {/* ==================================================================== */}
      {/* MODAL: ADD / EDIT MANUAL MATERIAL */}
      {/* ==================================================================== */}
      {showMaterialModal && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
              <h2 className="font-extrabold text-base">
                {editingMaterialId ? 'Edit Material' : 'Add Material'}
              </h2>
              <button
                onClick={() => setShowMaterialModal(false)}
                className="text-slate-300 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <div>
                <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                  Material Name / Type *
                </label>
                <input
                  value={materialForm.type}
                  onChange={(e) => setMaterialForm((p) => ({ ...p, type: e.target.value }))}
                  placeholder="e.g., Drywall Screws, 5/8 Type X..."
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#335DFF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                    Size
                  </label>
                  <input
                    value={materialForm.size}
                    onChange={(e) => setMaterialForm((p) => ({ ...p, size: e.target.value }))}
                    placeholder="e.g., 10', 1-1/4&quot;"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#335DFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                    Quantity *
                  </label>
                  <input
                    value={materialForm.quantity}
                    onChange={(e) => setMaterialForm((p) => ({ ...p, quantity: e.target.value }))}
                    placeholder="e.g., 10 boxes"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#335DFF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                    Control Status
                  </label>
                  <select
                    value={materialForm.category}
                    onChange={(e) => setMaterialForm((p) => ({ ...p, category: e.target.value }))}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#335DFF]"
                  >
                    {MATERIAL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                    Location
                  </label>
                  <input
                    value={materialForm.location}
                    onChange={(e) => setMaterialForm((p) => ({ ...p, location: e.target.value }))}
                    placeholder="e.g., 3rd Floor"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#335DFF]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={materialForm.notes}
                  onChange={(e) => setMaterialForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Supplier, delivery note, or storage detail..."
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#335DFF]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setShowMaterialModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveManualMaterial}
                  className="px-4 py-2 rounded-xl bg-[#335DFF] hover:bg-[#254CE6] text-white text-xs font-extrabold"
                >
                  {editingMaterialId ? 'Save Changes' : 'Add Material'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: NEW / EDIT TASK */}
      {/* ==================================================================== */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between shrink-0">
              <h2 className="font-extrabold text-base">
                {editingTaskId ? 'Edit Task' : 'New Task'}
              </h2>
              <button
                onClick={() => setShowTaskModal(false)}
                className="text-slate-300 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                  Task Title *
                </label>
                <input
                  value={taskForm.title}
                  onChange={(e) => setTaskForm((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g., Hang 5/8 Type X drywall boards"
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#335DFF]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                    Category
                  </label>
                  <select
                    value={taskForm.stage}
                    onChange={(e) => setTaskForm((prev) => ({ ...prev, stage: e.target.value }))}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#335DFF]"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                    Status
                  </label>
                  <select
                    value={taskForm.status}
                    onChange={(e) => setTaskForm((prev) => ({ ...prev, status: e.target.value }))}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#335DFF]"
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                    Priority
                  </label>
                  <select
                    value={taskForm.priority}
                    onChange={(e) => setTaskForm((prev) => ({ ...prev, priority: e.target.value }))}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#335DFF]"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                    Area / Room
                  </label>
                  <input
                    value={taskForm.area}
                    onChange={(e) => setTaskForm((prev) => ({ ...prev, area: e.target.value }))}
                    placeholder="e.g., Room 301"
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#335DFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                    Assignee
                  </label>
                  <input
                    value={taskForm.assignee}
                    onChange={(e) => setTaskForm((prev) => ({ ...prev, assignee: e.target.value }))}
                    placeholder="Crew / Name"
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#335DFF]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={taskForm.dueDate}
                    onChange={(e) => setTaskForm((prev) => ({ ...prev, dueDate: e.target.value }))}
                    className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#335DFF]"
                  />
                </div>
              </div>

              {/* Materials Input (Auto-synced to Materials tab!) */}
              {(() => {
                const isLeftover = taskForm.status === 'Completed';
                const field = isLeftover ? 'leftoverMaterials' : 'materials';
                const list = taskForm[field] || [];
                return (
                  <div
                    className={`rounded-xl border p-3.5 space-y-2.5 ${
                      isLeftover
                        ? 'bg-emerald-50/70 border-emerald-200'
                        : 'bg-blue-50/60 border-blue-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`text-xs font-extrabold uppercase ${
                          isLeftover ? 'text-emerald-800' : 'text-blue-900'
                        }`}
                      >
                        {isLeftover ? 'Leftover Materials' : 'Required Materials'} ({list.length})
                      </p>
                      <span className="text-[10px] font-bold text-slate-500">
                        Auto-syncs to Materials tab
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input
                        value={matInput.type}
                        onChange={(e) => setMatInput((p) => ({ ...p, type: e.target.value }))}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addMaterialToForm())}
                        placeholder="Type (e.g., Drywall 5/8)"
                        className="sm:col-span-5 bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                      />
                      <input
                        value={matInput.size}
                        onChange={(e) => setMatInput((p) => ({ ...p, size: e.target.value }))}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addMaterialToForm())}
                        placeholder="Size (e.g., 10')"
                        className="sm:col-span-2 bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                      />
                      <input
                        value={matInput.quantity}
                        onChange={(e) => setMatInput((p) => ({ ...p, quantity: e.target.value }))}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addMaterialToForm())}
                        placeholder="Qty (default 1)"
                        className="sm:col-span-3 bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={addMaterialToForm}
                        className="sm:col-span-2 bg-[#335DFF] hover:bg-[#254CE6] text-white font-bold text-xs rounded-lg py-2 px-2 flex items-center justify-center gap-1 transition"
                      >
                        <Plus size={14} /> Add
                      </button>
                    </div>
                    {list.length > 0 && (
                      <div className="space-y-1.5">
                        {list.map((m) => (
                          <div
                            key={m.id}
                            className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs"
                          >
                            <span>
                              <strong>{m.type}</strong> {m.size ? `• ${m.size}` : ''} • {m.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setTaskForm((prev) => ({
                                  ...prev,
                                  [field]: (prev[field] || []).filter((x) => x.id !== m.id),
                                }))
                              }
                              className="text-slate-400 hover:text-red-500"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              <div>
                <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={taskForm.notes}
                  onChange={(e) => setTaskForm((prev) => ({ ...prev, notes: e.target.value }))}
                  placeholder="Field notes, instructions, inspection reminders..."
                  className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#335DFF]"
                />
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 flex justify-end gap-2 bg-slate-50 shrink-0">
              <button
                onClick={() => setShowTaskModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 bg-white"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveTask}
                className="px-5 py-2 rounded-xl bg-[#335DFF] hover:bg-[#254CE6] text-white text-xs font-extrabold transition shadow-sm"
              >
                {editingTaskId ? 'Save Changes' : 'Create Task'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: TASK DETAILS (MATERIALS, PHOTOS & COMMENTS) */}
      {/* ==================================================================== */}
      {detailTask && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl flex flex-col">
            <div className="bg-slate-900 text-white px-5 py-4 flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span
                    className="text-[10px] font-extrabold px-2 py-0.5 rounded-full text-white"
                    style={{ backgroundColor: getStageColor(detailTask.stage) }}
                  >
                    {detailTask.stage}
                  </span>
                  <span className="text-[11px] font-bold text-slate-300">
                    {detailTask.area}
                  </span>
                </div>
                <h2 className="font-extrabold text-base leading-snug">{detailTask.title}</h2>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => {
                    setEditingTaskId(detailTask.id);
                    setTaskForm({
                      title: detailTask.title || '',
                      stage: detailTask.stage || STAGES[0] || 'Drywall',
                      area: detailTask.area || '',
                      status: detailTask.status || 'Ready to Start',
                      priority: detailTask.priority || 'Medium',
                      assignee: detailTask.assignee || '',
                      dueDate: detailTask.dueDate || '',
                      notes: detailTask.notes || '',
                      materials: detailTask.materials || [],
                      leftoverMaterials: detailTask.leftoverMaterials || [],
                      photos: detailTask.photos || [],
                    });
                    setDetailTaskId(null);
                    setShowTaskModal(true);
                  }}
                  className="p-1.5 text-slate-300 hover:text-white rounded-lg"
                  title="Edit task"
                >
                  <Edit3 size={17} />
                </button>
                <button
                  onClick={() =>
                    setConfirmDelete({
                      type: 'task',
                      id: detailTask.id,
                      label: detailTask.title,
                    })
                  }
                  className="p-1.5 text-red-400 hover:text-red-300 rounded-lg"
                  title="Delete task"
                >
                  <Trash2 size={17} />
                </button>
                <button
                  onClick={() => setDetailTaskId(null)}
                  className="p-1.5 text-slate-300 hover:text-white rounded-lg"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="p-5 space-y-5 overflow-y-auto flex-1">
              {/* Quick Status Switch */}
              <div className="flex flex-wrap gap-2">
                {STATUSES.map((st) => {
                  const active = detailTask.status === st;
                  const sc = STATUS_COLORS[st];
                  return (
                    <button
                      key={st}
                      onClick={() => updateTaskStatus(detailTask.id, st)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                        active
                          ? 'border-transparent shadow-sm'
                          : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                      }`}
                      style={active ? { backgroundColor: sc.bg, color: sc.text } : undefined}
                    >
                      {st}
                    </button>
                  );
                })}
              </div>

              {detailTask.notes && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm text-slate-700">
                  {detailTask.notes}
                </div>
              )}

              {/* Materials Section */}
              {(() => {
                const isLeftover = detailTask.status === 'Completed';
                const field = isLeftover ? 'leftoverMaterials' : 'materials';
                const list = detailTask[field] || [];
                return (
                  <div
                    className={`rounded-xl border p-4 space-y-3 ${
                      isLeftover
                        ? 'bg-emerald-50/70 border-emerald-200'
                        : 'bg-blue-50/60 border-blue-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p
                        className={`text-xs font-extrabold uppercase flex items-center gap-1.5 ${
                          isLeftover ? 'text-emerald-800' : 'text-blue-900'
                        }`}
                      >
                        <Package size={14} />
                        {isLeftover ? 'Leftover Materials' : 'Required Materials'} ({list.length})
                      </p>
                      <button
                        onClick={() => {
                          setDetailTaskId(null);
                          setMaterialFilter(isLeftover ? 'Leftover' : 'To Order');
                          setActiveTab('materials');
                        }}
                        className="text-[11px] font-bold text-[#335DFF] hover:underline"
                      >
                        Open in Materials →
                      </button>
                    </div>
                    {list.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs"
                      >
                        <span>
                          <strong>{m.type}</strong> {m.size ? `• ${m.size}` : ''} • {m.quantity}
                          {m.status && (
                            <span className="ml-2 text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                              {m.status}
                            </span>
                          )}
                        </span>
                        <button
                          onClick={() => removeMaterialFromDetail(detailTask.id, field, m.id)}
                          className="text-slate-400 hover:text-red-500"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <input
                        value={detailMatInput.type}
                        onChange={(e) => setDetailMatInput((p) => ({ ...p, type: e.target.value }))}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addMaterialToDetail(detailTask))}
                        placeholder="Type (e.g., Drywall 5/8)"
                        className="sm:col-span-5 bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                      />
                      <input
                        value={detailMatInput.size}
                        onChange={(e) => setDetailMatInput((p) => ({ ...p, size: e.target.value }))}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addMaterialToDetail(detailTask))}
                        placeholder="Size"
                        className="sm:col-span-2 bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                      />
                      <input
                        value={detailMatInput.quantity}
                        onChange={(e) => setDetailMatInput((p) => ({ ...p, quantity: e.target.value }))}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addMaterialToDetail(detailTask))}
                        placeholder="Qty (default 1)"
                        className="sm:col-span-3 bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => addMaterialToDetail(detailTask)}
                        className="sm:col-span-2 bg-[#335DFF] hover:bg-[#254CE6] text-white font-bold text-xs rounded-lg py-2 px-2 flex items-center justify-center gap-1 transition"
                      >
                        <Plus size={14} /> Add
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Photos */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-extrabold text-slate-600 uppercase">
                    Photos ({(detailTask.photos || []).length})
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => cameraFileRef.current?.click()}
                      className="inline-flex items-center gap-1 text-xs font-bold bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg"
                    >
                      <Camera size={13} /> Camera
                    </button>
                    <button
                      onClick={() => galleryFileRef.current?.click()}
                      className="inline-flex items-center gap-1 text-xs font-bold bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-lg"
                    >
                      <ImageIcon size={13} /> Gallery
                    </button>
                  </div>
                </div>
                {(detailTask.photos || []).length > 0 && (
                  <div className="grid grid-cols-3 gap-2">
                    {detailTask.photos.map((ph) => (
                      <img
                        key={ph.id}
                        src={ph.uri}
                        alt="Task"
                        className="w-full h-24 object-cover rounded-xl border border-slate-200"
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Comments */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <p className="text-xs font-extrabold text-slate-600 uppercase">
                  Comments ({(detailTask.comments || []).length})
                </p>
                <div className="space-y-2 max-h-36 overflow-y-auto">
                  {(detailTask.comments || []).map((c) => (
                    <div key={c.id} className="bg-slate-50 rounded-xl p-2.5 text-xs">
                      <div className="flex justify-between mb-0.5">
                        <strong className="text-slate-900">{c.author}</strong>
                        <span className="text-slate-400">{c.createdAt}</span>
                      </div>
                      <p className="text-slate-700">{c.text}</p>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && addCommentToDetail()}
                    placeholder="Write an update..."
                    className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs"
                  />
                  <button
                    onClick={addCommentToDetail}
                    className="bg-[#335DFF] hover:bg-[#254CE6] text-white px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1"
                  >
                    <Send size={13} /> Send
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: ADD BLUEPRINT SHORTCUT PIN */}
      {/* ==================================================================== */}
      {showAddPinModal && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl">
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
              <h2 className="font-extrabold text-base">Add Blueprint Shortcut</h2>
              <button
                onClick={() => setShowAddPinModal(false)}
                className="text-slate-300 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <div>
                <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                  Pin Label
                </label>
                <input
                  value={newPinForm.label}
                  onChange={(e) => setNewPinForm((p) => ({ ...p, label: e.target.value }))}
                  placeholder="e.g., Room 301 Drywall"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                  Room / Area *
                </label>
                <input
                  value={newPinForm.area}
                  onChange={(e) => setNewPinForm((p) => ({ ...p, area: e.target.value }))}
                  placeholder="e.g., Room 301"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold text-slate-600 uppercase mb-1">
                  Default Category
                </label>
                <select
                  value={newPinForm.stage}
                  onChange={(e) => setNewPinForm((p) => ({ ...p, stage: e.target.value }))}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
                >
                  {STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setShowAddPinModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddPin}
                  className="px-4 py-2 rounded-xl bg-[#335DFF] hover:bg-[#254CE6] text-white text-xs font-extrabold"
                >
                  Save Shortcut
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: MANAGE CATEGORIES (ADD / DELETE) */}
      {/* ==================================================================== */}
      {showCategoriesModal && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between">
              <h2 className="font-extrabold text-base">Manage Categories</h2>
              <button
                onClick={() => setShowCategoriesModal(false)}
                className="text-slate-300 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              {/* Add New Category */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-3">
                <p className="text-xs font-extrabold text-slate-600 uppercase">
                  Add New Category
                </p>
                <div className="flex gap-2">
                  <input
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddCategory()}
                    placeholder="e.g., Ceiling, Painting, Framing..."
                    className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#335DFF]"
                  />
                  <button
                    onClick={handleAddCategory}
                    className="bg-[#335DFF] hover:bg-[#254CE6] text-white font-bold text-xs px-4 rounded-xl transition"
                  >
                    Add
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_PALETTE.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setNewCategoryColor(hex)}
                      style={{ backgroundColor: hex }}
                      className={`w-6 h-6 rounded-full transition ${
                        newCategoryColor === hex
                          ? 'ring-2 ring-offset-2 ring-slate-900 scale-110'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                      title={hex}
                    />
                  ))}
                </div>
              </div>

              {/* Existing Categories List */}
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-slate-600 uppercase">
                  Active Categories ({stageItems.length})
                </p>
                {stageItems.map((st) => {
                  const taskCount = tasks.filter((t) => t.stage === st.name).length;
                  return (
                    <div
                      key={st.id}
                      className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3.5 h-3.5 rounded-full shrink-0"
                          style={{ backgroundColor: st.color }}
                        />
                        <span className="text-sm font-bold text-slate-900 truncate">
                          {st.name}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-400">
                          {taskCount} task(s)
                        </span>
                      </div>
                      <button
                        onClick={() => handleDeleteCategory(st)}
                        disabled={stageItems.length <= 1}
                        className={`p-1.5 rounded-lg transition ${
                          stageItems.length <= 1
                            ? 'text-slate-300 cursor-not-allowed'
                            : 'text-slate-400 hover:text-red-600 hover:bg-red-50'
                        }`}
                        title="Delete category"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODAL: CONFIRM DELETE */}
      {/* ==================================================================== */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-xs p-5 shadow-2xl">
            <h3 className="font-extrabold text-slate-900 text-base">Confirm Delete</h3>
            <p className="text-xs text-slate-600 my-3">
              Remove &quot;{confirmDelete.label}&quot;?
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmDelete(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDeleteAction}
                className="px-3.5 py-2 rounded-xl bg-red-600 text-white text-xs font-extrabold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 text-xs font-bold">
          <CheckCircle2 size={16} className="text-emerald-400" />
          {toastMsg}
        </div>
      )}
    </div>
  );
}
