import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  LayoutDashboard,
  ShoppingCart,
  CalendarDays,
  Users,
  Receipt,
  Settings,
  Menu,
  X,
  Lock,
  Unlock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Search
} from 'lucide-react';

// ---------------- SAFE STORAGE HELPERS ----------------
const STORAGE_KEY = 'lotus_spa_management_v1';
const memoryFallback = {};

const safeGetStorage = (key) => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch (e) {
    // Fallback to memory
  }
  return memoryFallback[key] || null;
};

const safeSetStorage = (key, value) => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch (e) {
    // Fallback to memory
  }
  memoryFallback[key] = value;
};

// ---------------- ERROR BOUNDARY ----------------
class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMsg: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMsg: error && error.message ? error.message : 'เกิดข้อผิดพลาดในการแสดงผล'
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF7F2] p-6">
          <div className="max-w-md w-full bg-[#FFFDF9] rounded-3xl shadow-lg border border-[#E5D9C5] p-6 text-center space-y-4">
            <div className="text-3xl">⚠️</div>
            <h2 className="text-lg font-bold text-[#2C221E]">ระบบพบข้อผิดพลาดชั่วคราว</h2>
            <p className="text-xs text-[#6E5D53]">{this.state.errorMsg}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, errorMsg: '' })}
              className="px-4 py-2 rounded-xl bg-[#8C6D46] text-white text-sm font-semibold hover:bg-[#755936]"
            >
              รีโหลดหน้าจอ
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ---------------- SIGNATURE PAD COMPONENT ----------------
const SignaturePad = ({ value, onChange, label = 'ลงลายเซ็น' }) => {
  const canvasRef = useRef(null);
  const isDrawingRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (value) {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      };
      img.src = value;
    }
  }, [value]);

  const getCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height
    };
  };

  const startDraw = (e) => {
    isDrawingRef.current = true;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#2C221E';
  };

  const draw = (e) => {
    if (!isDrawingRef.current) return;
    if (e.cancelable) e.preventDefault();
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endDraw = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas && onChange) {
      onChange(canvas.toDataURL('image/png'));
    }
  };

  const clearPad = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (onChange) onChange('');
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-[#2C221E]">{label}</span>
        <button
          type="button"
          onClick={clearPad}
          className="text-[11px] text-rose-700 hover:underline font-medium"
        >
          ล้างลายเซ็น
        </button>
      </div>
      <canvas
        ref={canvasRef}
        width={320}
        height={90}
        onMouseDown={startDraw}
        onMouseMove={draw}
        onMouseUp={endDraw}
        onMouseLeave={endDraw}
        onTouchStart={startDraw}
        onTouchMove={draw}
        onTouchEnd={endDraw}
        className="w-full h-24 rounded-xl border border-[#DFD2BE] bg-white touch-none cursor-crosshair"
      />
    </div>
  );
};

// ---------------- INITIAL SEED DATA ----------------
const getTodayStr = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const filterByPeriod = (dateStr, mode, value) => {
  if (!mode || mode === 'all' || !value) return true;
  if (!dateStr) return false;
  if (mode === 'day') return dateStr === value;
  if (mode === 'month') return dateStr.startsWith(value);
  if (mode === 'year') return dateStr.startsWith(value);
  return true;
};

const INITIAL_SHOP_INFO = {
  name: 'Lotus Blossom Spa & Wellness',
  branch: 'สาขาเชียงราย',
  phone: '089-555-8899',
  address: '128/9 ถ.พหลโยธิน ต.เวียง อ.เมือง จ.เชียงราย 57000',
  taxId: '0575566001234',
  adminPasscode: '1234',
  googleSheetUrl: '',
  logoImage: '',
  receiptLogo: '',
  receiptHeader: 'ใบเสร็จรับเงิน / ใบกำกับภาษีอย่างย่อ\nยินดีต้อนรับสู่บริการนวดสปาและสุขภาพระดับพรีเมียม',
  receiptFooter: 'ขอบคุณที่ใช้บริการ • กรุณาตรวจสอบรายการก่อนออกจากร้าน\nหากต้องการใบกำกับภาษีเต็มรูปแบบ กรุณาแจ้งพนักงานภายในวันที่ใช้บริการ',
  taxRate: 7,
  taxType: 'inclusive'
};

const INITIAL_SERVICES = [
  { id: 'SRV-1', name: 'นวดแผนไทยต้นตำรับ (90 นาที)', category: 'นวดไทย', price: 650, duration: 90, therapistFee: 30, therapistFeeUnit: 'percent', image: '' },
  { id: 'SRV-2', name: 'นวดอโรมาออยล์ผ่อนคลาย (90 นาที)', category: 'อโรมา', price: 1200, duration: 90, therapistFee: 35, therapistFeeUnit: 'percent', image: '' },
  { id: 'SRV-3', name: 'นวดประคบสมุนไพรไทย (120 นาที)', category: 'สมุนไพร', price: 1450, duration: 120, therapistFee: 35, therapistFeeUnit: 'percent', image: '' },
  { id: 'SRV-4', name: 'สครับผิวขาวกระจ่างใส & น้ำแร่ (90 นาที)', category: 'สปาผิว', price: 1500, duration: 90, therapistFee: 300, therapistFeeUnit: 'baht', image: '' },
  { id: 'SRV-5', name: 'นวดศีรษะ คอ บ่า ไหล่ ออฟฟิศซินโดรม (60 นาที)', category: 'นวดเฉพาะจุด', price: 550, duration: 60, therapistFee: 180, therapistFeeUnit: 'baht', image: '' },
  { id: 'SRV-6', name: 'คอร์สนวดอโรมาพรีเมียม 5 ครั้ง', category: 'แพ็กเกจคอร์ส', price: 5200, duration: 90, therapistFee: 10, therapistFeeUnit: 'percent', image: '' }
];

const INITIAL_STAFF = [
  {
    id: 'STF-1',
    empCode: 'EMP-001',
    nickname: 'แพร',
    name: 'คุณแพรวา ใจดี',
    age: 29,
    idCardImage: '',
    phone: '081-234-5678',
    photoImage: '',
    role: 'Therapist อาวุโส',
    startDate: '2024-03-01',
    employmentStatus: 'กำลังปฏิบัติงาน',
    commissionRate: 35,
    salary: 15000,
    dailyRate: 500,
    hourlyRate: 80
  },
  {
    id: 'STF-2',
    empCode: 'EMP-002',
    nickname: 'กานต์',
    name: 'คุณกานดา รักสงบ',
    age: 26,
    idCardImage: '',
    phone: '082-345-6789',
    photoImage: '',
    role: 'Therapist',
    startDate: '2025-01-15',
    employmentStatus: 'กำลังปฏิบัติงาน',
    commissionRate: 30,
    salary: 12000,
    dailyRate: 450,
    hourlyRate: 70
  },
  {
    id: 'STF-3',
    empCode: 'EMP-003',
    nickname: 'ณัฐ',
    name: 'คุณณัฐชา พงษ์ไพร',
    age: 24,
    idCardImage: '',
    phone: '083-456-7890',
    photoImage: '',
    role: 'Reception & Admin',
    startDate: '2025-06-01',
    employmentStatus: 'กำลังปฏิบัติงาน',
    commissionRate: 10,
    salary: 16000,
    dailyRate: 550,
    hourlyRate: 75
  }
];

const INITIAL_ROOMS = [
  { id: 'RM-1', name: 'ห้องบัวหลวง (VIP)', beds: ['เตียง 1', 'เตียง 2'] },
  { id: 'RM-2', name: 'ห้องมะลิซ้อน', beds: ['เตียง 1', 'เตียง 2'] },
  { id: 'RM-3', name: 'ห้องจำปา', beds: ['เบาะนวดไทย 1', 'เบาะนวดไทย 2'] }
];

const INITIAL_CUSTOMERS = [
  {
    id: 'CUS-1001',
    name: 'คุณวิภาดา รัตนโชติ',
    phone: '089-111-2233',
    gender: 'หญิง',
    address: '45/2 ต.รอบเวียง อ.เมือง จ.เชียงราย',
    tier: 'Gold Member',
    note: 'ชอบนวดน้ำมันน้ำหนักปานกลาง เน้นบ่าและสะบัก',
    courses: [],
    visits: []
  },
  {
    id: 'CUS-1002',
    name: 'คุณธนากร วงศ์สุวรรณ',
    phone: '086-444-7788',
    gender: 'ชาย',
    address: '89 หมู่ 4 ต.สันทราย อ.เมือง จ.เชียงราย',
    tier: 'Silver Member',
    note: 'มีอาการปวดเอวและหลังส่วนล่าง',
    courses: [],
    visits: []
  }
];

function MainSpaApp() {
  const todayStr = getTodayStr();

  // ---------------- LOAD PERSISTED DATA ----------------
  const loadInitialState = () => {
    try {
      const raw = safeGetStorage(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return parsed;
        }
      }
    } catch (e) {
      // Ignore malformed storage
    }
    return {};
  };

  const persisted = useMemo(() => loadInitialState(), []);

  // ---------------- CORE STATE ----------------
  const [activeTab, setActiveTab] = useState('dashboard');
  const [adminDropdownOpen, setAdminDropdownOpen] = useState(true);
  const [adminSection, setAdminSection] = useState('all');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [toastMsg, setToastMsg] = useState('');

  // ---------------- UX/UI EFFECT STATE (Wave Flow) ----------------
  const [waves, setWaves] = useState([]);

  const triggerWaveFlow = (e) => {
    const id = Date.now() + Math.random();
    const x = e.clientX;
    const y = e.clientY;
    setWaves((prev) => [...prev.slice(-6), { id, x, y }]);
    setTimeout(() => {
      setWaves((prev) => prev.filter((w) => w.id !== id));
    }, 650);
  };

  const [shopInfo, setShopInfo] = useState(persisted.shopInfo || INITIAL_SHOP_INFO);
  const [services, setServices] = useState(
    Array.isArray(persisted.services) && persisted.services.length > 0
      ? persisted.services
      : INITIAL_SERVICES
  );
  const [staff, setStaff] = useState(
    Array.isArray(persisted.staff) && persisted.staff.length > 0
      ? persisted.staff
      : INITIAL_STAFF
  );
  const [rooms, setRooms] = useState(
    Array.isArray(persisted.rooms) && persisted.rooms.length > 0
      ? persisted.rooms
      : INITIAL_ROOMS
  );
  const [customers, setCustomers] = useState(
    Array.isArray(persisted.customers) ? persisted.customers : INITIAL_CUSTOMERS
  );
  const [transactions, setTransactions] = useState(
    Array.isArray(persisted.transactions)
      ? persisted.transactions
      : [
          {
            id: 'INV-20261203-01',
            date: todayStr,
            time: '13:30',
            customerId: 'CUS-1002',
            customerName: 'คุณธนากร วงศ์สุวรรณ',
            staffId: 'STF-2',
            staffName: 'คุณกานดา รักสงบ',
            serviceType: 'รายครั้ง',
            items: [{ id: 'SRV-1', name: 'นวดแผนไทยต้นตำรับ (90 นาที)', price: 650, qty: 1 }],
            discount: 0,
            total: 650,
            paymentMethod: 'เงินสด',
            note: ''
          }
        ]
  );
  const [bookings, setBookings] = useState(
    Array.isArray(persisted.bookings)
      ? persisted.bookings
      : [
          {
            id: 'BK-101',
            date: todayStr,
            time: '15:00',
            customerId: 'CUS-1001',
            customerName: 'คุณวิภาดา รัตนโชติ',
            phone: '089-111-2233',
            serviceId: 'SRV-2',
            serviceName: 'นวดอโรมาออยล์ผ่อนคลาย (90 นาที)',
            roomName: 'ห้องบัวหลวง (VIP)',
            bedName: 'เตียง 1',
            staffId: 'STF-1',
            deposit: 500,
            slipImage: '',
            slipNote: '',
            status: 'confirmed',
            note: 'ลูกค้าขอเตรียมห้องล่วงหน้า 15 นาที'
          }
        ]
  );
  const [expenses, setExpenses] = useState(
    Array.isArray(persisted.expenses)
      ? persisted.expenses
      : [
          {
            id: 'EXP-1',
            date: todayStr,
            category: 'อุปกรณ์ & น้ำมันนวด',
            title: 'น้ำมันอโรมาลาเวนเดอร์ออร์แกนิก 2 ลิตร',
            amount: 1450,
            paymentMethod: 'โอนเงิน',
            note: 'สั่งจากซัพพลายเออร์ประจำ'
          }
        ]
  );
  const [staffLeaves, setStaffLeaves] = useState(
    Array.isArray(persisted.staffLeaves)
      ? persisted.staffLeaves
      : [
          {
            id: 'LV-1',
            recordDate: todayStr,
            staffId: 'STF-2',
            staffName: 'คุณกานดา รักสงบ',
            leaveType: 'ลากิจ',
            leaveDate: todayStr,
            lateHours: 0,
            deductedAmount: 0,
            leaveDays: 1,
            note: 'ทำธุระส่วนตัวช่วงบ่าย',
            recordedBy: 'คุณณัฐชา พงษ์ไพร'
          }
        ]
  );

  // ---------------- STAFF OT STATE ----------------
  const [staffOvertimes, setStaffOvertimes] = useState(
    Array.isArray(persisted.staffOvertimes)
      ? persisted.staffOvertimes
      : [
          {
            id: 'OT-1',
            recordDate: todayStr,
            recordTime: '18:30',
            otDate: todayStr,
            staffId: 'STF-1',
            staffName: 'คุณแพรวา ใจดี',
            otHours: 2,
            hourlyRate: 80,
            totalAmount: 160,
            recordedBy: 'คุณณัฐชา พงษ์ไพร',
            note: 'อยู่ดูแลลูกค้าจองคิวช่วงเย็น'
          }
        ]
  );

  // Persist changes automatically
  useEffect(() => {
    const payload = {
      shopInfo,
      services,
      staff,
      rooms,
      customers,
      transactions,
      bookings,
      expenses,
      staffLeaves,
      staffOvertimes
    };
    safeSetStorage(STORAGE_KEY, JSON.stringify(payload));
  }, [
    shopInfo,
    services,
    staff,
    rooms,
    customers,
    transactions,
    bookings,
    expenses,
    staffLeaves,
    staffOvertimes
  ]);

  // Admin & UI helper state
  const [isAdminUnlocked, setIsAdminUnlocked] = useState(false);
  const [adminPassInput, setAdminPassInput] = useState('');
  const [adminPassError, setAdminPassError] = useState('');
  const [newAdminPasscode, setNewAdminPasscode] = useState('');
  const [adminFilterMode, setAdminFilterMode] = useState('month');
  const [adminFilterValue, setAdminFilterValue] = useState(todayStr.slice(0, 7));

  const [bestSellerMode, setBestSellerMode] = useState('month');
  const [bestSellerValue, setBestSellerValue] = useState(todayStr.slice(0, 7));

  const bestSellingPrograms = useMemo(() => {
    const filtered = transactions.filter((tx) =>
      filterByPeriod(tx.date, bestSellerMode, bestSellerValue)
    );
    const map = {};
    filtered.forEach((tx) => {
      (tx.items || []).forEach((it) => {
        const key = it.name || 'บริการอื่นๆ';
        if (!map[key]) map[key] = { name: key, count: 0, revenue: 0 };
        const q = Number(it.qty || 1);
        map[key].count += q;
        map[key].revenue += Number(it.price || 0) * q;
      });
    });
    return Object.values(map).sort((a, b) => b.revenue - a.revenue);
  }, [transactions, bestSellerMode, bestSellerValue]);

  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomBedsText, setNewRoomBedsText] = useState('เตียง 1, เตียง 2');

  const handleAddRoom = (e) => {
    e.preventDefault();
    if (!newRoomName.trim()) {
      setToastMsg('กรุณาระบุชื่อห้องบริการ');
      return;
    }
    const beds = newRoomBedsText
      .split(',')
      .map((b) => b.trim())
      .filter(Boolean);
    setRooms((prev) => [
      ...prev,
      {
        id: 'RM-' + Date.now(),
        name: newRoomName.trim(),
        beds: beds.length > 0 ? beds : ['เตียง 1']
      }
    ]);
    setNewRoomName('');
    setNewRoomBedsText('เตียง 1, เตียง 2');
    setToastMsg('เพิ่มห้องบริการและเตียงเรียบร้อยแล้ว');
  };

  // Backup / Restore / Sync helpers
  const handleExportJson = () => {
    try {
      const dataStr = JSON.stringify(
        {
          shopInfo,
          services,
          staff,
          rooms,
          customers,
          transactions,
          bookings,
          expenses,
          staffLeaves,
          staffOvertimes
        },
        null,
        2
      );
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `spa-backup-${todayStr}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setToastMsg('ดาวน์โหลดไฟล์สำรองข้อมูล (.json) เรียบร้อยแล้ว');
    } catch (e) {
      setToastMsg('ไม่สามารถส่งออกไฟล์สำรองข้อมูลได้');
    }
  };

  const handleImportJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (parsed.shopInfo) setShopInfo(parsed.shopInfo);
        if (Array.isArray(parsed.services)) setServices(parsed.services);
        if (Array.isArray(parsed.staff)) setStaff(parsed.staff);
        if (Array.isArray(parsed.rooms)) setRooms(parsed.rooms);
        if (Array.isArray(parsed.customers)) setCustomers(parsed.customers);
        if (Array.isArray(parsed.transactions)) setTransactions(parsed.transactions);
        if (Array.isArray(parsed.bookings)) setBookings(parsed.bookings);
        if (Array.isArray(parsed.expenses)) setExpenses(parsed.expenses);
        if (Array.isArray(parsed.staffLeaves)) setStaffLeaves(parsed.staffLeaves);
        if (Array.isArray(parsed.staffOvertimes)) setStaffOvertimes(parsed.staffOvertimes);
        setToastMsg('กู้คืนข้อมูลจากไฟล์สำรองเรียบร้อยแล้ว');
      } catch (err) {
        setToastMsg('ไฟล์สำรองข้อมูลไม่ถูกต้อง');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSyncGoogleSheets = async () => {
    if (!shopInfo.googleSheetUrl || !shopInfo.googleSheetUrl.trim()) {
      setToastMsg('กรุณาระบุ URL ของ Google Apps Script ก่อนซิงค์');
      return;
    }
    try {
      await fetch(shopInfo.googleSheetUrl.trim(), {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          exportedAt: new Date().toISOString(),
          shopInfo,
          services,
          staff,
          rooms,
          transactions,
          bookings,
          expenses,
          customers,
          staffLeaves,
          staffOvertimes
        })
      });
      setToastMsg('ส่งข้อมูลไปยัง Google Sheets เรียบร้อยแล้ว');
    } catch (err) {
      setToastMsg('เกิดข้อผิดพลาดในการเชื่อมต่อ Google Sheets');
    }
  };

const handlePullFromGoogleSheets = async (silent = false) => {
    const url = (shopInfo.googleSheetUrl || '').trim();
    if (!url) {
      if (!silent) setToastMsg('กรุณาระบุ URL ของ Google Apps Script ก่อนดึงข้อมูล');
      return;
    }
    try {
      const res = await fetch(url);
      const json = await res.json();
      if (json && json.status === 'ok' && json.data) {
        const d = json.data;
        if (d.shopInfo) setShopInfo(d.shopInfo);
        if (Array.isArray(d.services) && d.services.length > 0) setServices(d.services);
        if (Array.isArray(d.staff) && d.staff.length > 0) setStaff(d.staff);
        if (Array.isArray(d.rooms) && d.rooms.length > 0) setRooms(d.rooms);
        if (Array.isArray(d.customers)) setCustomers(d.customers);
        if (Array.isArray(d.transactions)) setTransactions(d.transactions);
        if (Array.isArray(d.bookings)) setBookings(d.bookings);
        if (Array.isArray(d.expenses)) setExpenses(d.expenses);
        if (Array.isArray(d.staffLeaves)) setStaffLeaves(d.staffLeaves);
        if (Array.isArray(d.staffOvertimes)) setStaffOvertimes(d.staffOvertimes);
        if (!silent) setToastMsg('ดึงข้อมูลล่าสุดจาก Google Sheets เรียบร้อยแล้ว');
      } else if (!silent) {
        setToastMsg('ยังไม่มีข้อมูลสำรองใน Google Sheets');
      }
    } catch (err) {
      if (!silent) setToastMsg('ไม่สามารถดึงข้อมูลจาก Google Sheets ได้');
    }
  };

  // ดึงข้อมูลจาก Google Sheets อัตโนมัติทุกครั้งที่เปิดแอปพลิเคชัน
  useEffect(() => {
    if ((shopInfo.googleSheetUrl || '').trim()) {
      handlePullFromGoogleSheets(true);
    }
  }, []);



  // ---------------- AUTO-SYNC GOOGLE SHEETS (DEBOUNCED) ----------------
  const autoSyncInitRef = useRef(true);
  const autoSyncTimerRef = useRef(null);
  const [autoSyncStatus, setAutoSyncStatus] = useState('idle'); // 'idle' | 'syncing' | 'synced' | 'error'
  const [lastAutoSyncAt, setLastAutoSyncAt] = useState('');

  useEffect(() => {
    const url = (shopInfo.googleSheetUrl || '').trim();
    if (!url) {
      setAutoSyncStatus('idle');
      return;
    }

    // ข้ามรอบแรกตอนเปิดหน้าเว็บ เพื่อไม่ให้ยิงซิงค์ซ้ำโดยที่ยังไม่มีการคีย์ข้อมูลใหม่
    if (autoSyncInitRef.current) {
      autoSyncInitRef.current = false;
      return;
    }

    if (autoSyncTimerRef.current) {
      clearTimeout(autoSyncTimerRef.current);
    }

    autoSyncTimerRef.current = setTimeout(async () => {
      try {
        setAutoSyncStatus('syncing');
        const exportedAt = new Date().toISOString();
        await fetch(url, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            exportedAt,
            autoSync: true,
            shopInfo,
                        services,
            staff,
            rooms,
            transactions,
            bookings,
            expenses,
            customers,
            staffLeaves,
            staffOvertimes
          })
        });
        setAutoSyncStatus('synced');
        setLastAutoSyncAt(
          new Date().toLocaleTimeString('th-TH', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          })
        );
      } catch (err) {
        setAutoSyncStatus('error');
      }
    }, 2500);

    return () => {
      if (autoSyncTimerRef.current) {
        clearTimeout(autoSyncTimerRef.current);
      }
    };
  }, [
    shopInfo.googleSheetUrl,
    shopInfo,
    services,
    staff,
    rooms,
    transactions,
    bookings,
    expenses,
    customers,
    staffLeaves,
    staffOvertimes
  ]);

  // Service & Staff Admin State + Image Helpers
  const [newServiceForm, setNewServiceForm] = useState({
    name: '',
    category: 'นวดไทย',
    price: 600,
    duration: 60,
    therapistFee: 30,
    therapistFeeUnit: 'percent',
    image: ''
  });
  const [editingServiceModal, setEditingServiceModal] = useState(null);
  const [newStaffForm, setNewStaffForm] = useState({
    empCode: '',
    nickname: '',
    name: '',
    age: '',
    idCardImage: '',
    phone: '',
    photoImage: '',
    role: 'Therapist',
    startDate: todayStr,
    employmentStatus: 'กำลังปฏิบัติงาน',
    commissionRate: 30,
    salary: '',
    dailyRate: '',
    hourlyRate: ''
  });
  const [editingStaffModal, setEditingStaffModal] = useState(null);
  const [staffProfileModal, setStaffProfileModal] = useState(null);

  const readSingleImageFile = (file, onLoaded) => {
    if (!file || typeof onLoaded !== 'function') return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveStaffAsImage = (stf) => {
    if (!stf) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 380;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFDF9';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#C6AC84';
      ctx.lineWidth = 2;
      ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

      ctx.fillStyle = '#755936';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(`ข้อมูลพนักงาน: ${stf.name || '-'}`, 28, 48);

      ctx.fillStyle = '#2C221E';
      ctx.font = '13px sans-serif';
      const lines = [
        `รหัสพนักงาน: ${stf.empCode || stf.id || '-'}`,
        `ชื่อเล่น: ${stf.nickname || '-'} | อายุ: ${stf.age ? `${stf.age} ปี` : '-'}`,
        `เบอร์โทรศัพท์: ${stf.phone || '-'}`,
        `ตำแหน่ง: ${stf.role || '-'}`,
        `เงินเดือน (Salary): ฿${Number(stf.salary || 0).toLocaleString()}`,
        `ค่าจ้างต่อวัน (Daily Rate): ฿${Number(stf.dailyRate || 0).toLocaleString()}`,
        `ค่าจ้างต่อชั่วโมง (Hourly Rate): ฿${Number(stf.hourlyRate || 0).toLocaleString()}`,
        `วันเริ่มงาน: ${stf.startDate || '-'} | สถานะ: ${stf.employmentStatus || 'กำลังปฏิบัติงาน'}`
      ];
      let y = 82;
      lines.forEach((line) => {
        ctx.fillText(line, 28, y);
        y += 28;
      });

      const link = document.createElement('a');
      link.download = `Staff-${stf.empCode || stf.id || 'profile'}.png`;
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setToastMsg(`เซฟรูปภาพข้อมูลพนักงาน ${stf.name} เรียบร้อยแล้ว`);
    } catch (err) {
      setToastMsg('ไม่สามารถเซฟรูปภาพข้อมูลพนักงานได้');
    }
  };

  // ---------------- POS STATE ----------------
  const [posCart, setPosCart] = useState([]);
  const [posCustomerId, setPosCustomerId] = useState('');
  const [posWalkInName, setPosWalkInName] = useState('');
  const [posServiceType, setPosServiceType] = useState('รายครั้ง');
  const [posStaffId, setPosStaffId] = useState(staff[0]?.id || '');
  const [posDiscount, setPosDiscount] = useState(0);
  const [posPaymentMethod, setPosPaymentMethod] = useState('เงินสด');
  const [posNote, setPosNote] = useState('');
  const [receiptModal, setReceiptModal] = useState(null);
  const [posHistoryFilterMode, setPosHistoryFilterMode] = useState('month');
  const [posHistoryFilterValue, setPosHistoryFilterValue] = useState(todayStr.slice(0, 7));
  const [expandedPosTxIds, setExpandedPosTxIds] = useState({});
  const [editingPosTxModal, setEditingPosTxModal] = useState(null);
  const [confirmCancelTxId, setConfirmCancelTxId] = useState(null);

  const filteredPosTransactions = useMemo(
    () =>
      transactions.filter((tx) =>
        filterByPeriod(tx.date, posHistoryFilterMode, posHistoryFilterValue)
      ),
    [transactions, posHistoryFilterMode, posHistoryFilterValue]
  );

  const saveReceiptAsImage = (tx) => {
    if (!tx) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 620;
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = '#C6AC84';
      ctx.lineWidth = 2;
      ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);

      ctx.fillStyle = '#755936';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(shopInfo.name || 'Lotus Blossom Spa & Wellness', canvas.width / 2, 52);

      ctx.fillStyle = '#6E5D53';
      ctx.font = '12px sans-serif';
      ctx.fillText(shopInfo.branch || '', canvas.width / 2, 74);
      ctx.fillText(`โทร: ${shopInfo.phone || '-'}`, canvas.width / 2, 92);
      if (shopInfo.receiptHeader) {
        ctx.fillText(shopInfo.receiptHeader.split('\n')[0] || '', canvas.width / 2, 110);
      }

      ctx.textAlign = 'left';
      ctx.fillStyle = '#2C221E';
      ctx.font = '13px sans-serif';
      let y = 136;
      const metaLines = [
        `เลขที่ใบเสร็จ: ${tx.id}`,
        `วันที่ / เวลา: ${tx.date} ${tx.time || ''}`,
        `ลูกค้า: ${tx.customerName || '-'}`,
        `พนักงานผู้ให้บริการ: ${tx.staffName || '-'}`,
        `ประเภท: ${tx.serviceType || 'รายครั้ง'} | ชำระ: ${tx.paymentMethod || '-'}`
      ];
      metaLines.forEach((line) => {
        ctx.fillText(line, 32, y);
        y += 22;
      });

      ctx.strokeStyle = '#DFD2BE';
      ctx.beginPath();
      ctx.moveTo(32, y + 4);
      ctx.lineTo(canvas.width - 32, y + 4);
      ctx.stroke();
      y += 28;

      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('รายการบริการ:', 32, y);
      y += 22;

      ctx.font = '13px sans-serif';
      const itemsList = Array.isArray(tx.items) ? tx.items : [];
      itemsList.forEach((it) => {
        const lineTotal = Number(it.price || 0) * Number(it.qty || 1);
        ctx.fillText(`${it.name} x${it.qty}`, 32, y);
        ctx.textAlign = 'right';
        ctx.fillText(`฿${lineTotal.toLocaleString()}`, canvas.width - 32, y);
        ctx.textAlign = 'left';
        y += 22;
      });

      y += 10;
      if (Number(tx.discount || 0) > 0) {
        ctx.fillText('ส่วนลด:', 32, y);
        ctx.textAlign = 'right';
        ctx.fillText(`-฿${Number(tx.discount).toLocaleString()}`, canvas.width - 32, y);
        ctx.textAlign = 'left';
        y += 22;
      }

      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = '#755936';
      ctx.fillText('ยอดชำระสุทธิ:', 32, y + 6);
      ctx.textAlign = 'right';
      ctx.fillText(`฿${Number(tx.total || 0).toLocaleString()}`, canvas.width - 32, y + 6);
      ctx.textAlign = 'left';

      if (shopInfo.receiptFooter) {
        ctx.fillStyle = '#6E5D53';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        const footerLines = shopInfo.receiptFooter.split('\n').slice(0, 2);
        let fy = y + 38;
        footerLines.forEach((line) => {
          ctx.fillText(line, canvas.width / 2, fy);
          fy += 16;
        });
        ctx.textAlign = 'left';
      }

      const link = document.createElement('a');
      link.download = `Receipt-${tx.id || 'bill'}.png`;
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setToastMsg(`เซฟรูปภาพใบเสร็จ ${tx.id} เรียบร้อยแล้ว`);
    } catch (err) {
      setToastMsg('ไม่สามารถเซฟรูปภาพใบเสร็จได้');
    }
  };

  const printSpecificReceipt = (tx) => {
    setReceiptModal(tx);
    setTimeout(() => {
      window.print();
    }, 250);
  };

  const addToPosCart = (srv) => {
    setPosCart((prev) => {
      const existing = prev.find((item) => item.id === srv.id);
      if (existing) {
        return prev.map((item) =>
          item.id === srv.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { ...srv, qty: 1 }];
    });
  };

  const updatePosQty = (id, delta) => {
    setPosCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const posSubtotal = posCart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const posAfterDiscount = Math.max(0, posSubtotal - (Number(posDiscount) || 0));
  const activeTaxRate = Math.max(0, Number(shopInfo.taxRate ?? 0));
  const activeTaxType = shopInfo.taxType || 'inclusive';
  const posTaxAmount =
    activeTaxRate > 0
      ? activeTaxType === 'exclusive'
        ? Number(((posAfterDiscount * activeTaxRate) / 100).toFixed(2))
        : Number(((posAfterDiscount * activeTaxRate) / (100 + activeTaxRate)).toFixed(2))
      : 0;
  const posGrandTotal =
    activeTaxType === 'exclusive'
      ? Number((posAfterDiscount + posTaxAmount).toFixed(2))
      : posAfterDiscount;

  const handleCheckoutPos = () => {
    if (posCart.length === 0) {
      setToastMsg('กรุณาเลือกรายการบริการอย่างน้อย 1 รายการ');
      return;
    }
    const selectedCus = customers.find((c) => c.id === posCustomerId);
    const selectedStaff = staff.find((s) => s.id === posStaffId);
    const nowTime = new Date().toTimeString().slice(0, 5);
    const customerName = selectedCus
      ? selectedCus.name
      : posWalkInName.trim() || 'ลูกค้าทั่วไป (Walk-in)';

    const newTx = {
      id: 'INV-' + Date.now().toString().slice(-8),
      date: todayStr,
      time: nowTime,
      customerId: selectedCus ? selectedCus.id : '',
      customerName,
      staffId: selectedStaff ? selectedStaff.id : '',
      staffName: selectedStaff ? selectedStaff.name : '-',
      serviceType: posServiceType,
      items: posCart.map((i) => ({ ...i })),
      discount: Number(posDiscount) || 0,
      taxRate: activeTaxRate,
      taxType: activeTaxType,
      taxAmount: posTaxAmount,
      total: posGrandTotal,
      paymentMethod: posPaymentMethod,
      note: posNote
    };

    setTransactions((prev) => [newTx, ...prev]);

    if (selectedCus) {
      const serviceSummary = posCart.map((i) => `${i.name} x${i.qty}`).join(', ');
      const newVisit = {
        id: 'VST-' + Date.now(),
        txId: newTx.id,
        date: todayStr,
        time: nowTime,
        serviceType: posServiceType,
        serviceName: serviceSummary,
        staffName: selectedStaff ? selectedStaff.name : '-',
        amount: posGrandTotal,
        paymentMethod: posPaymentMethod,
        pressure: 'ปานกลาง',
        symptoms: '',
        note: posNote,
        opdImages: []
      };
      setCustomers((prev) =>
        prev.map((c) =>
          c.id === selectedCus.id
            ? { ...c, visits: [newVisit, ...(c.visits || [])] }
            : c
        )
      );
    }

    setReceiptModal(newTx);
    setPosCart([]);
    setPosDiscount(0);
    setPosNote('');
    setToastMsg('ชำระเงินและออกใบเสร็จเรียบร้อยแล้ว');
  };

  // ---------------- BOOKINGS STATE & LOGIC ----------------
  const [selectedBookingDate, setSelectedBookingDate] = useState(todayStr);
  const [bookingCalendarMonth, setBookingCalendarMonth] = useState(todayStr.slice(0, 7));
  const [selectedBookingCustomerId, setSelectedBookingCustomerId] = useState('');
  const [editingBookingId, setEditingBookingId] = useState(null);
  const [bookingSlipPreviewModal, setBookingSlipPreviewModal] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    date: todayStr,
    time: '14:00',
    customerId: '',
    customerName: '',
    phone: '',
    serviceId: services[0]?.id || '',
    roomName: rooms[0]?.name || '',
    bedName: rooms[0]?.beds?.[0] || 'เตียง 1',
    staffId: staff[0]?.id || '',
    deposit: 0,
    slipImage: '',
    slipNote: '',
    status: 'confirmed',
    note: ''
  });

  const sendBookingToPos = (bk) => {
    const matchedSrv =
      services.find((s) => s.id === bk.serviceId) ||
      services.find((s) => s.name === bk.serviceName) ||
      services[0];
    if (matchedSrv) {
      setPosCart([{ ...matchedSrv, qty: 1 }]);
    } else {
      setPosCart([]);
    }
    if (bk.customerId) {
      setPosCustomerId(bk.customerId);
      setPosWalkInName('');
    } else {
      setPosCustomerId('');
      setPosWalkInName(bk.customerName || '');
    }
    if (bk.staffId) {
      setPosStaffId(bk.staffId);
    }
    setPosDiscount(Number(bk.deposit) || 0);
    setPosNote(`จากคิวจอง ${bk.id} (${bk.roomName} - ${bk.bedName})${bk.note ? ` • ${bk.note}` : ''}`);
    setActiveTab('pos');
    setToastMsg(`ส่งคิวของ ${bk.customerName} ไปยังหน้าขาย POS แล้ว`);
  };

  const handleSelectBookingCustomer = (cusId) => {
    setSelectedBookingCustomerId(cusId);
    if (!cusId) {
      setBookingForm((prev) => ({ ...prev, customerId: '' }));
      return;
    }
    const found = customers.find((c) => c.id === cusId);
    if (found) {
      setBookingForm((prev) => ({
        ...prev,
        customerId: found.id,
        customerName: found.name,
        phone: found.phone || ''
      }));
    }
  };

  const handleSaveBooking = (e) => {
    e.preventDefault();
    if (!bookingForm.customerName.trim()) {
      setToastMsg('กรุณาระบุชื่อลูกค้า');
      return;
    }

    const srv = services.find((s) => s.id === bookingForm.serviceId);
    const payload = {
      ...bookingForm,
      customerId: selectedBookingCustomerId || bookingForm.customerId || '',
      serviceName: srv ? srv.name : 'บริการสปา',
      deposit: Number(bookingForm.deposit) || 0,
      slipImage: bookingForm.slipImage || ''
    };

    if (editingBookingId) {
      setBookings((prev) =>
        prev.map((b) => (b.id === editingBookingId ? { ...b, ...payload } : b))
      );
      setToastMsg('อัปเดตข้อมูลการจองคิวเรียบร้อยแล้ว');
      setEditingBookingId(null);
    } else {
      const newBooking = {
        id: 'BK-' + Date.now(),
        ...payload
      };
      setBookings((prev) => [newBooking, ...prev]);
      setToastMsg('บันทึกการจองคิวเรียบร้อยแล้ว');
    }

    setSelectedBookingDate(bookingForm.date);
    setBookingCalendarMonth(bookingForm.date.slice(0, 7));
    setSelectedBookingCustomerId('');
    setBookingForm({
      date: bookingForm.date,
      time: '14:00',
      customerId: '',
      customerName: '',
      phone: '',
      serviceId: services[0]?.id || '',
      roomName: rooms[0]?.name || '',
      bedName: rooms[0]?.beds?.[0] || 'เตียง 1',
      staffId: staff[0]?.id || '',
      deposit: 0,
      slipImage: '',
      slipNote: '',
      status: 'confirmed',
      note: ''
    });
  };

  const handleBookingSlipFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBookingForm((prev) => ({
          ...prev,
          slipImage: reader.result
        }));
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const startEditBooking = (bk) => {
    const matchedCustomer =
      customers.find((c) => c.id === bk.customerId) ||
      customers.find((c) => c.name === bk.customerName);
    setSelectedBookingCustomerId(matchedCustomer ? matchedCustomer.id : '');
    setEditingBookingId(bk.id);
    setBookingForm({
      date: bk.date || selectedBookingDate,
      time: bk.time || '14:00',
      customerId: matchedCustomer ? matchedCustomer.id : bk.customerId || '',
      customerName: bk.customerName || '',
      phone: bk.phone || '',
      serviceId: bk.serviceId || services[0]?.id || '',
      roomName: bk.roomName || rooms[0]?.name || '',
      bedName: bk.bedName || 'เตียง 1',
      staffId: bk.staffId || staff[0]?.id || '',
      deposit: bk.deposit || 0,
      slipImage: bk.slipImage || '',
      slipNote: bk.slipNote || '',
      status: bk.status || 'confirmed',
      note: bk.note || ''
    });
    setToastMsg(`กำลังแก้ไขคิวของ ${bk.customerName}`);
  };

  const deleteBooking = (id) => {
    setBookings((prev) => prev.filter((b) => b.id !== id));
    if (editingBookingId === id) setEditingBookingId(null);
    setToastMsg('ลบรายการจองคิวเรียบร้อยแล้ว');
  };

  const calendarDays = useMemo(() => {
    const [yStr, mStr] = bookingCalendarMonth.split('-');
    const year = Number(yStr);
    const monthIdx = Number(mStr) - 1;
    const firstDayOfWeek = new Date(year, monthIdx, 1).getDay();
    const totalDaysInMonth = new Date(year, monthIdx + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= totalDaysInMonth; d++) {
      const dateStr = `${yStr}-${mStr}-${String(d).padStart(2, '0')}`;
      const count = bookings.filter((b) => b.date === dateStr).length;
      cells.push({ day: d, dateStr, count });
    }
    return cells;
  }, [bookingCalendarMonth, bookings]);

  const shiftCalendarMonth = (offset) => {
    const [yStr, mStr] = bookingCalendarMonth.split('-');
    const dt = new Date(Number(yStr), Number(mStr) - 1 + offset, 1);
    const nextY = dt.getFullYear();
    const nextM = String(dt.getMonth() + 1).padStart(2, '0');
    setBookingCalendarMonth(`${nextY}-${nextM}`);
  };

  const bookingsOnSelectedDate = useMemo(
    () =>
      bookings
        .filter((b) => b.date === selectedBookingDate)
        .sort((a, b) => (a.time || '').localeCompare(b.time || '')),
    [bookings, selectedBookingDate]
  );

  // ---------------- CRM STATE & LOGIC ----------------
  const [crmSearch, setCrmSearch] = useState('');
  const [selectedCrmCustomerId, setSelectedCrmCustomerId] = useState(
    customers[0]?.id || ''
  );
  const [expandedCourseCustomerIds, setExpandedCourseCustomerIds] = useState({});
  const [expandedVisitIds, setExpandedVisitIds] = useState({});
  const [newCustomerForm, setNewCustomerForm] = useState({
    name: '',
    phone: '',
    gender: 'หญิง',
    address: '',
    tier: 'Silver Member',
    note: ''
  });
  const [editingCustomerModal, setEditingCustomerModal] = useState(null);
  const [courseModalState, setCourseModalState] = useState(null);
  const [coursePdfPreview, setCoursePdfPreview] = useState(null);
  const [confirmDeleteCourseId, setConfirmDeleteCourseId] = useState(null);
  const [editingVisitModal, setEditingVisitModal] = useState(null);
  const [opdImageGalleryModal, setOpdImageGalleryModal] = useState(null);

  const selectedCrmCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCrmCustomerId) || customers[0] || null,
    [customers, selectedCrmCustomerId]
  );

  const combinedCustomerVisits = useMemo(() => {
    if (!selectedCrmCustomer) return [];
    const baseVisits = Array.isArray(selectedCrmCustomer.visits)
      ? selectedCrmCustomer.visits
      : [];
    const linkedTxIds = new Set(baseVisits.map((v) => v.txId).filter(Boolean));
    const extraFromPos = transactions
      .filter(
        (tx) =>
          (tx.customerId === selectedCrmCustomer.id ||
            tx.customerName === selectedCrmCustomer.name) &&
          !linkedTxIds.has(tx.id)
      )
      .map((tx) => ({
        id: 'POS-VST-' + tx.id,
        txId: tx.id,
        date: tx.date,
        time: tx.time || '12:00',
        serviceType: tx.serviceType || 'รายครั้ง',
        serviceName: (tx.items || []).map((i) => `${i.name} x${i.qty}`).join(', '),
        staffName: tx.staffName || '-',
        amount: tx.total || 0,
        paymentMethod: tx.paymentMethod || 'เงินสด',
        pressure: 'ปานกลาง',
        symptoms: '',
        note: tx.note || '',
        opdImages: []
      }));
    return [...baseVisits, ...extraFromPos].sort((a, b) =>
      `${b.date} ${b.time || ''}`.localeCompare(`${a.date} ${a.time || ''}`)
    );
  }, [selectedCrmCustomer, transactions]);

  const handleAddCustomer = (e) => {
    e.preventDefault();
    if (!newCustomerForm.name.trim()) {
      setToastMsg('กรุณากรอกชื่อลูกค้า');
      return;
    }
    const created = {
      id: 'CUS-' + Date.now().toString().slice(-5),
      ...newCustomerForm,
      courses: [],
      visits: []
    };
    setCustomers((prev) => [created, ...prev]);
    setSelectedCrmCustomerId(created.id);
    setNewCustomerForm({
      name: '',
      phone: '',
      gender: 'หญิง',
      address: '',
      tier: 'Silver Member',
      note: ''
    });
    setToastMsg('เพิ่มข้อมูลลูกค้าประจำเรียบร้อยแล้ว');
  };

  const handleSaveEditedCustomer = (e) => {
    e.preventDefault();
    if (!editingCustomerModal) return;
    setCustomers((prev) =>
      prev.map((c) => (c.id === editingCustomerModal.id ? { ...c, ...editingCustomerModal } : c))
    );
    setEditingCustomerModal(null);
    setToastMsg('บันทึกการแก้ไขข้อมูลลูกค้าเรียบร้อยแล้ว');
  };

  const openCourseModal = (customerId, course = null) => {
    if (course) {
      setCourseModalState({
        customerId,
        isEdit: true,
        data: { ...course, opdImages: Array.isArray(course.opdImages) ? course.opdImages : [] }
      });
    } else {
      const nowStamp = new Date().toLocaleString('th-TH', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
      setCourseModalState({
        customerId,
        isEdit: false,
        data: {
          id: 'CRS-' + Date.now(),
          courseName: '',
          price: 0,
          paymentMethod: 'โอนเงิน',
          totalSessions: 5,
          usedSessions: 0,
          lastUsedDate: todayStr,
          expiryDate: '',
          opdImages: [],
          recordedBy: staff[0]?.name || '',
          staffSignature: '',
          createdAt: nowStamp
        }
      });
    }
  };

  const handleSaveCourse = (e) => {
    e.preventDefault();
    if (!courseModalState) return;
    const { customerId, isEdit, data } = courseModalState;
    if (!data.courseName.trim()) {
      setToastMsg('กรุณาระบุชื่อรายการคอร์ส');
      return;
    }

    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id !== customerId) return c;
        const currentCourses = Array.isArray(c.courses) ? c.courses : [];
        const updatedCourses = isEdit
          ? currentCourses.map((crs) => (crs.id === data.id ? data : crs))
          : [data, ...currentCourses];
        return { ...c, courses: updatedCourses };
      })
    );
    setExpandedCourseCustomerIds((prev) => ({ ...prev, [customerId]: true }));
    setCourseModalState(null);
    setToastMsg(isEdit ? 'อัปเดตรายการซื้อคอร์สแล้ว' : 'เพิ่มรายการซื้อคอร์สเรียบร้อยแล้ว');
  };

  const handleUseOneCourseSession = (customerId, courseId) => {
    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id !== customerId) return c;
        const updatedCourses = (c.courses || []).map((crs) => {
          if (crs.id !== courseId) return crs;
          const total = Number(crs.totalSessions) || 0;
          const used = Number(crs.usedSessions) || 0;
          if (used >= total) return crs;
          return {
            ...crs,
            usedSessions: used + 1,
            lastUsedDate: todayStr
          };
        });
        const targetCourse = (c.courses || []).find((crs) => crs.id === courseId);
        const newVisit = targetCourse
          ? [
              {
                id: 'VST-' + Date.now(),
                date: todayStr,
                time: new Date().toTimeString().slice(0, 5),
                serviceType: 'รายคอร์ส',
                serviceName: `${targetCourse.courseName} (ตัดใช้ครั้งที่ ${
                  Math.min(Number(targetCourse.totalSessions), Number(targetCourse.usedSessions) + 1)
                }/${targetCourse.totalSessions})`,
                staffName: targetCourse.recordedBy || staff[0]?.name || '-',
                amount: 0,
                paymentMethod: 'ตัดคอร์ส',
                pressure: 'ปานกลาง',
                symptoms: '',
                note: 'ตัดใช้คอร์สจากฐานข้อมูลลูกค้า',
                opdImages: []
              },
              ...(c.visits || [])
            ]
          : c.visits || [];
        return { ...c, courses: updatedCourses, visits: newVisit };
      })
    );
    setToastMsg('ตัดจำนวนครั้งใช้คอร์ส 1 ครั้งเรียบร้อยแล้ว');
  };

  const handleDeleteCourse = (customerId, courseId) => {
    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id !== customerId) return c;
        return {
          ...c,
          courses: (c.courses || []).filter((crs) => crs.id !== courseId)
        };
      })
    );
    setConfirmDeleteCourseId(null);
    setToastMsg('ลบรายการซื้อคอร์สเรียบร้อยแล้ว');
  };

  const handleSaveEditedVisit = (e) => {
    e.preventDefault();
    if (!editingVisitModal || !selectedCrmCustomer) return;
    const updatedVisit = editingVisitModal;

    setCustomers((prev) =>
      prev.map((c) => {
        if (c.id !== selectedCrmCustomer.id) return c;
        const existingVisits = Array.isArray(c.visits) ? c.visits : [];
        const exists = existingVisits.some((v) => v.id === updatedVisit.id);
        const nextVisits = exists
          ? existingVisits.map((v) => (v.id === updatedVisit.id ? updatedVisit : v))
          : [updatedVisit, ...existingVisits];
        return { ...c, visits: nextVisits };
      })
    );
    setEditingVisitModal(null);
    setToastMsg('บันทึกการแก้ไขประวัติการเข้ารับบริการและรูปภาพ OPD แล้ว');
  };

  const handleMultiImageUpload = (files, callback) => {
    if (!files || files.length === 0) return;
    const readers = Array.from(files).map(
      (file) =>
        new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(file);
        })
    );
    Promise.all(readers).then((results) => {
      const valid = results.filter(Boolean);
      if (valid.length > 0) callback(valid);
    });
  };

  // ---------------- EXPENSES STATE ----------------
  const [expenseFilterMode, setExpenseFilterMode] = useState('month');
  const [expenseFilterValue, setExpenseFilterValue] = useState(todayStr.slice(0, 7));
  const [editingExpenseModal, setEditingExpenseModal] = useState(null);
  const [expenseImagePreviewModal, setExpenseImagePreviewModal] = useState(null);
  const [expenseForm, setExpenseForm] = useState({
    date: todayStr,
    category: 'อุปกรณ์ & น้ำมันนวด',
    title: '',
    amount: '',
    paymentMethod: 'เงินสด',
    note: '',
    image: ''
  });

  const handleAddExpense = (e) => {
    e.preventDefault();
    if (!expenseForm.title.trim() || !Number(expenseForm.amount)) {
      setToastMsg('กรุณากรอกรายการและจำนวนเงินรายจ่าย');
      return;
    }
    const created = {
      id: 'EXP-' + Date.now(),
      ...expenseForm,
      amount: Number(expenseForm.amount),
      image: expenseForm.image || ''
    };
    setExpenses((prev) => [created, ...prev]);
    setExpenseForm({
      date: todayStr,
      category: 'อุปกรณ์ & น้ำมันนวด',
      title: '',
      amount: '',
      paymentMethod: 'เงินสด',
      note: '',
      image: ''
    });
    setToastMsg('บันทึกรายจ่ายร้านเรียบร้อยแล้ว');
  };

  const filteredExpenses = useMemo(
    () =>
      expenses.filter((ex) =>
        filterByPeriod(ex.date, expenseFilterMode, expenseFilterValue)
      ),
    [expenses, expenseFilterMode, expenseFilterValue]
  );

  const adminFilteredTransactions = useMemo(
    () =>
      transactions.filter((tx) =>
        filterByPeriod(tx.date, adminFilterMode, adminFilterValue)
      ),
    [transactions, adminFilterMode, adminFilterValue]
  );

  const adminFilteredExpenses = useMemo(
    () =>
      expenses.filter((ex) =>
        filterByPeriod(ex.date, adminFilterMode, adminFilterValue)
      ),
    [expenses, adminFilterMode, adminFilterValue]
  );

  // ---------------- THERAPIST COMMISSION REPORT STATE & CALCULATION ----------------
  const [staffFeeFilterMode, setStaffFeeFilterMode] = useState('month');
  const [staffFeeFilterValue, setStaffFeeFilterValue] = useState(todayStr.slice(0, 7));
  const [expandedStaffReportIds, setExpandedStaffReportIds] = useState({});

  // ---------------- STAFF LEAVES STATE & SUMMARY ----------------
  const LEAVE_TYPES = [
    'วันหยุดประจำสัปดาห์',
    'ลากิจ',
    'ลาป่วย',
    'ลาพักร้อน',
    'มาสาย',
    'ขาดงาน'
  ];

  // คำนวณจำนวนเงินที่หักอัตโนมัติตามฐานค่าจ้างรายวัน / รายชั่วโมงของพนักงานแต่ละคน
  const calculateAutoLeaveDeduction = (staffId, leaveType, leaveDays, lateHours) => {
    const targetStaff = staff.find((s) => s.id === staffId) || staff[0];
    if (!targetStaff) return 0;

    // อัตราค่าจ้างต่อวัน (หากไม่ได้กรอก dailyRate ให้คำนวณจาก salary / 30)
    const dailyRate =
      Number(targetStaff.dailyRate) > 0
        ? Number(targetStaff.dailyRate)
        : Number(targetStaff.salary) > 0
        ? Number((Number(targetStaff.salary) / 30).toFixed(2))
        : 0;

    // อัตราค่าจ้างต่อชั่วโมง (หากไม่ได้กรอก hourlyRate ให้คำนวณจาก dailyRate / 8)
    const hourlyRate =
      Number(targetStaff.hourlyRate) > 0
        ? Number(targetStaff.hourlyRate)
        : dailyRate > 0
        ? Number((dailyRate / 8).toFixed(2))
        : 0;

    if (leaveType === 'มาสาย') {
      const hrs = Math.max(0, Number(lateHours) || 0);
      return Math.round(hrs * hourlyRate * 100) / 100;
    }

    if (['ลากิจ', 'ลาป่วย', 'ขาดงาน'].includes(leaveType)) {
      const days = Math.max(0, Number(leaveDays) || 0);
      return Math.round(days * dailyRate * 100) / 100;
    }

    // วันหยุดประจำสัปดาห์ / ลาพักร้อน ไม่หักเงินอัตโนมัติ
    return 0;
  };

  const [leaveFilterMode, setLeaveFilterMode] = useState('month');
  const [leaveFilterValue, setLeaveFilterValue] = useState(todayStr.slice(0, 7));
  const [leaveCalendarMonth, setLeaveCalendarMonth] = useState(todayStr.slice(0, 7));
  const [selectedLeaveCalDate, setSelectedLeaveCalDate] = useState(todayStr);
  const [editingLeaveModal, setEditingLeaveModal] = useState(null);
  const [leavePdfPreviewModal, setLeavePdfPreviewModal] = useState(false);
  const [leaveForm, setLeaveForm] = useState({
    recordDate: todayStr,
    staffId: staff[0]?.id || '',
    leaveType: 'วันหยุดประจำสัปดาห์',
    leaveDate: todayStr,
    lateHours: 0,
    deductedAmount: 0,
    leaveDays: 1,
    note: '',
    recordedBy: staff[2]?.name || staff[0]?.name || 'Admin'
  });

  const leaveCalendarDays = useMemo(() => {
    const [yStr, mStr] = leaveCalendarMonth.split('-');
    const year = Number(yStr);
    const monthIdx = Number(mStr) - 1;
    const firstDayOfWeek = new Date(year, monthIdx, 1).getDay();
    const totalDaysInMonth = new Date(year, monthIdx + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= totalDaysInMonth; d++) {
      const dateStr = `${yStr}-${mStr}-${String(d).padStart(2, '0')}`;
      const matched = staffLeaves.filter((lv) => (lv.leaveDate || lv.recordDate) === dateStr);
      cells.push({ day: d, dateStr, records: matched });
    }
    return cells;
  }, [leaveCalendarMonth, staffLeaves]);

  const shiftLeaveCalendarMonth = (offset) => {
    const [yStr, mStr] = leaveCalendarMonth.split('-');
    const dt = new Date(Number(yStr), Number(mStr) - 1 + offset, 1);
    const nextY = dt.getFullYear();
    const nextM = String(dt.getMonth() + 1).padStart(2, '0');
    setLeaveCalendarMonth(`${nextY}-${nextM}`);
  };

  const handleSaveStaffLeavesAsImage = (recordsToExport) => {
    try {
      const list = Array.isArray(recordsToExport) ? recordsToExport : [];
      const rowHeight = 28;
      const headerHeight = 110;
      const footerHeight = 45;
      const canvas = document.createElement('canvas');
      canvas.width = 760;
      canvas.height = Math.max(260, headerHeight + list.length * rowHeight + footerHeight);
      const ctx = canvas.getContext('2d');

      ctx.fillStyle = '#FFFDF9';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#C6AC84';
      ctx.lineWidth = 2;
      ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

      ctx.fillStyle = '#755936';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(
        `${shopInfo.name || 'Lotus Blossom Spa'} — รายการบันทึกวันหยุดพนักงาน`,
        26,
        44
      );

      ctx.fillStyle = '#6E5D53';
      ctx.font = '12px sans-serif';
      const filterDesc =
        leaveFilterMode === 'all'
          ? 'ช่วงเวลา: ทั้งหมด'
          : `ช่วงเวลา (${leaveFilterMode}): ${leaveFilterValue}`;
      ctx.fillText(`${filterDesc} • จำนวน ${list.length} รายการ`, 26, 66);

      ctx.fillStyle = '#F5EDE0';
      ctx.fillRect(24, 80, canvas.width - 48, 26);
      ctx.fillStyle = '#4A3720';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('วันที่หยุด', 32, 97);
      ctx.fillText('ชื่อพนักงาน', 125, 97);
      ctx.fillText('ประเภท', 290, 97);
      ctx.fillText('วัน/ชม.', 435, 97);
      ctx.fillText('หักเงิน', 520, 97);
      ctx.fillText('ผู้ลงข้อมูล', 615, 97);

      ctx.font = '12px sans-serif';
      ctx.fillStyle = '#2C221E';
      let y = 124;
      if (list.length === 0) {
        ctx.fillText('ไม่มีรายการบันทึกวันหยุดพนักงานในช่วงเวลาที่เลือก', 32, y);
      } else {
        list.forEach((lv) => {
          const dayOrLate =
            lv.leaveType === 'มาสาย'
              ? `${Number(lv.lateHours || 0)} ชม.`
              : `${Number(lv.leaveDays || 0)} วัน`;
          const deductedStr =
            Number(lv.deductedAmount || 0) > 0
              ? `฿${Number(lv.deductedAmount).toLocaleString()}`
              : '-';

          ctx.fillText(String(lv.leaveDate || '-'), 32, y);
          ctx.fillText(String(lv.staffName || '-').slice(0, 22), 125, y);
          ctx.fillText(String(lv.leaveType || '-').slice(0, 18), 290, y);
          ctx.fillText(dayOrLate, 435, y);
          ctx.fillText(deductedStr, 520, y);
          ctx.fillText(String(lv.recordedBy || '-').slice(0, 16), 615, y);

          ctx.strokeStyle = '#EFE6D8';
          ctx.beginPath();
          ctx.moveTo(24, y + 8);
          ctx.lineTo(canvas.width - 24, y + 8);
          ctx.stroke();
          y += rowHeight;
        });
      }

      const link = document.createElement('a');
      link.download = `Staff-Leaves-${leaveFilterValue || todayStr}.png`;
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setToastMsg('เซฟไฟล์ภาพรายการบันทึกวันหยุดพนักงานเรียบร้อยแล้ว');
    } catch (err) {
      setToastMsg('ไม่สามารถเซฟไฟล์ภาพรายการวันหยุดได้');
    }
  };

  const filteredStaffLeaves = useMemo(
    () =>
      staffLeaves.filter((lv) =>
        filterByPeriod(lv.leaveDate || lv.recordDate, leaveFilterMode, leaveFilterValue)
      ),
    [staffLeaves, leaveFilterMode, leaveFilterValue]
  );

  const selectedLeaveStaff = useMemo(
    () => staff.find((s) => s.id === leaveForm.staffId) || staff[0] || null,
    [staff, leaveForm.staffId]
  );

  const staffLeaveDashboardSummary = useMemo(() => {
    const byTypeTotals = {};
    LEAVE_TYPES.forEach((t) => {
      byTypeTotals[t] = 0;
    });

    filteredStaffLeaves.forEach((lv) => {
      const t = lv.leaveType || 'อื่นๆ';
      if (t === 'มาสาย') {
        byTypeTotals[t] = (byTypeTotals[t] || 0) + 1;
      } else {
        byTypeTotals[t] = (byTypeTotals[t] || 0) + (Number(lv.leaveDays) || 1);
      }
    });

    const perStaffRows = staff.map((stf) => {
      const records = filteredStaffLeaves.filter((lv) => lv.staffId === stf.id);
      const typeCounts = {};
      LEAVE_TYPES.forEach((t) => {
        typeCounts[t] = 0;
      });

      let totalDays = 0;
      let totalLateHours = 0;
      let totalDeducted = 0;

      records.forEach((lv) => {
        const t = lv.leaveType || 'อื่นๆ';
        if (t === 'มาสาย') {
          typeCounts[t] = (typeCounts[t] || 0) + 1;
          totalLateHours += Number(lv.lateHours) || 0;
        } else {
          const days = Number(lv.leaveDays) || 0;
          typeCounts[t] = (typeCounts[t] || 0) + days;
          totalDays += days;
        }
        totalDeducted += Number(lv.deductedAmount) || 0;
      });

      return {
        staff: stf,
        typeCounts,
        totalDays,
        totalLateHours,
        totalDeducted
      };
    });

    const grandTotalDays = perStaffRows.reduce((s, r) => s + r.totalDays, 0);
    const grandTotalLateHours = perStaffRows.reduce((s, r) => s + r.totalLateHours, 0);
    const grandTotalDeducted = perStaffRows.reduce((s, r) => s + r.totalDeducted, 0);

    return {
      byTypeTotals,
      perStaffRows,
      grandTotalDays,
      grandTotalLateHours,
      grandTotalDeducted
    };
  }, [staff, filteredStaffLeaves]);

  const handleAddStaffLeave = (e) => {
    e.preventDefault();
    const targetStaff = staff.find((s) => s.id === leaveForm.staffId) || staff[0];
    if (!targetStaff) {
      setToastMsg('กรุณาเลือกพนักงาน');
      return;
    }
    const created = {
      id: 'LV-' + Date.now(),
      recordDate: leaveForm.recordDate || todayStr,
      staffId: targetStaff.id,
      staffName: targetStaff.name,
      leaveType: leaveForm.leaveType,
      leaveDate: leaveForm.leaveDate || todayStr,
      lateHours: Number(leaveForm.lateHours) || 0,
      deductedAmount: Number(leaveForm.deductedAmount) || 0,
      leaveDays: Number(leaveForm.leaveDays) || 0,
      note: leaveForm.note.trim(),
      recordedBy: leaveForm.recordedBy.trim() || 'Admin'
    };
    setStaffLeaves((prev) => [created, ...prev]);
    setLeaveForm((prev) => {
      const resetDays = prev.leaveType === 'มาสาย' ? 0 : 1;
      const resetLateHours = prev.leaveType === 'มาสาย' ? 1 : 0;
      const autoAmount = calculateAutoLeaveDeduction(
        targetStaff.id,
        prev.leaveType,
        resetDays,
        resetLateHours
      );
      return {
        ...prev,
        recordDate: todayStr,
        leaveDate: todayStr,
        lateHours: resetLateHours,
        deductedAmount: autoAmount,
        leaveDays: resetDays,
        note: ''
      };
    });
    setToastMsg('บันทึกวันหยุด / เวลาทำงานพนักงานเรียบร้อยแล้ว');
  };

  // ---------------- STAFF OT HELPERS & SUMMARY ----------------
  const getCurrentTimeStr = () => new Date().toTimeString().slice(0, 5);

  const getStaffHourlyRate = (staffId) => {
    const targetStaff = staff.find((s) => s.id === staffId) || staff[0];
    if (!targetStaff) return 0;
    if (Number(targetStaff.hourlyRate) > 0) return Number(targetStaff.hourlyRate);
    const dailyRate =
      Number(targetStaff.dailyRate) > 0
        ? Number(targetStaff.dailyRate)
        : Number(targetStaff.salary) > 0
        ? Number(targetStaff.salary) / 30
        : 0;
    return dailyRate > 0 ? Number((dailyRate / 8).toFixed(2)) : 0;
  };

  const calculateAutoOtAmount = (staffId, otHours) => {
    const rate = getStaffHourlyRate(staffId);
    const hrs = Math.max(0, Number(otHours) || 0);
    return Math.round(hrs * rate * 100) / 100;
  };

  const [otFilterMode, setOtFilterMode] = useState('month');
  const [otFilterValue, setOtFilterValue] = useState(todayStr.slice(0, 7));
  const [editingOtModal, setEditingOtModal] = useState(null);
  const [otForm, setOtForm] = useState({
    recordDate: todayStr,
    recordTime: getCurrentTimeStr(),
    otDate: todayStr,
    staffId: staff[0]?.id || '',
    otHours: 1,
    hourlyRate: getStaffHourlyRate(staff[0]?.id || ''),
    totalAmount: calculateAutoOtAmount(staff[0]?.id || '', 1),
    recordedBy: staff[2]?.name || staff[0]?.name || 'Admin',
    note: ''
  });

  const filteredStaffOvertimes = useMemo(
    () =>
      staffOvertimes.filter((ot) =>
        filterByPeriod(ot.otDate || ot.recordDate, otFilterMode, otFilterValue)
      ),
    [staffOvertimes, otFilterMode, otFilterValue]
  );

  const staffOtDashboardSummary = useMemo(() => {
    const perStaffRows = staff.map((stf) => {
      const records = filteredStaffOvertimes.filter((ot) => ot.staffId === stf.id);
      const totalHours = records.reduce((s, r) => s + (Number(r.otHours) || 0), 0);
      const totalAmount = records.reduce((s, r) => s + (Number(r.totalAmount) || 0), 0);
      return {
        staff: stf,
        hourlyRate: getStaffHourlyRate(stf.id),
        count: records.length,
        totalHours,
        totalAmount
      };
    });

    const grandTotalHours = perStaffRows.reduce((s, r) => s + r.totalHours, 0);
    const grandTotalAmount = perStaffRows.reduce((s, r) => s + r.totalAmount, 0);

    return {
      perStaffRows,
      grandTotalHours,
      grandTotalAmount
    };
  }, [staff, filteredStaffOvertimes]);

  const handleAddStaffOt = (e) => {
    e.preventDefault();
    const targetStaff = staff.find((s) => s.id === otForm.staffId) || staff[0];
    if (!targetStaff) {
      setToastMsg('กรุณาเลือกพนักงาน');
      return;
    }
    const nowDate = getTodayStr();
    const nowTime = getCurrentTimeStr();
    const rate = getStaffHourlyRate(targetStaff.id);
    const hrs = Math.max(0, Number(otForm.otHours) || 0);
    const computedAmount =
      Number(otForm.totalAmount) > 0
        ? Number(otForm.totalAmount)
        : Math.round(hrs * rate * 100) / 100;

    const created = {
      id: 'OT-' + Date.now(),
      recordDate: nowDate,
      recordTime: nowTime,
      otDate: otForm.otDate || nowDate,
      staffId: targetStaff.id,
      staffName: targetStaff.name,
      otHours: hrs,
      hourlyRate: rate,
      totalAmount: computedAmount,
      recordedBy: otForm.recordedBy.trim() || 'Admin',
      note: (otForm.note || '').trim()
    };

    setStaffOvertimes((prev) => [created, ...prev]);
    setOtForm((prev) => ({
      ...prev,
      recordDate: nowDate,
      recordTime: getCurrentTimeStr(),
      otDate: nowDate,
      otHours: 1,
      hourlyRate: getStaffHourlyRate(prev.staffId),
      totalAmount: calculateAutoOtAmount(prev.staffId, 1),
      note: ''
    }));
    setToastMsg('บันทึกการทำโอทีพนักงานเรียบร้อยแล้ว');
  };

  const staffCommissionReport = useMemo(() => {
    const filtered = transactions.filter((tx) =>
      filterByPeriod(tx.date, staffFeeFilterMode, staffFeeFilterValue)
    );

    const rows = staff.map((stf) => {
      const matchedTxs = filtered.filter((tx) => tx.staffId === stf.id);
      let totalSales = 0;
      let totalFee = 0;
      let totalSessions = 0;
      const details = [];

      matchedTxs.forEach((tx) => {
        (tx.items || []).forEach((it) => {
          const qty = Number(it.qty || 1);
          const itemTotal = Number(it.price || 0) * qty;
          totalSales += itemTotal;
          totalSessions += qty;

          const srvRef = services.find((s) => s.id === it.id);
          const unit = srvRef?.therapistFeeUnit || 'percent';
          const rate =
            srvRef && srvRef.therapistFee !== undefined
              ? Number(srvRef.therapistFee)
              : Number(stf.commissionRate || 0);
          const earnedFee = unit === 'baht' ? rate * qty : (itemTotal * rate) / 100;
          totalFee += earnedFee;

          details.push({
            date: tx.date,
            time: tx.time,
            txId: tx.id,
            serviceName: it.name,
            qty,
            customerName: tx.customerName,
            earnedFee: Math.round(earnedFee * 100) / 100
          });
        });
      });

      return {
        staff: stf,
        billCount: matchedTxs.length,
        totalSessions,
        totalSales,
        totalFee: Math.round(totalFee * 100) / 100,
        details
      };
    });

    const grandTotalFee = rows.reduce((sum, r) => sum + r.totalFee, 0);
    const grandTotalSales = rows.reduce((sum, r) => sum + r.totalSales, 0);

    return { rows, grandTotalFee, grandTotalSales };
  }, [transactions, staff, services, staffFeeFilterMode, staffFeeFilterValue]);

  // ---------------- DASHBOARD KPIs ----------------
  const todaySales = transactions
    .filter((t) => t.date === todayStr)
    .reduce((sum, t) => sum + Number(t.total || 0), 0);
  const todayExpensesTotal = expenses
    .filter((e) => e.date === todayStr)
    .reduce((sum, e) => sum + Number(e.amount || 0), 0);
  const todayBookingsCount = bookings.filter((b) => b.date === todayStr).length;

  const navItems = [
    { id: 'dashboard', label: 'ภาพรวมร้าน (Dashboard)', icon: LayoutDashboard },
    { id: 'pos', label: 'ขายหน้าร้าน (POS)', icon: ShoppingCart },
    { id: 'bookings', label: 'จองบริการ', icon: CalendarDays },
    { id: 'crm', label: 'ลูกค้าประจำ (CRM)', icon: Users },
    { id: 'expenses', label: 'บัญชีรายจ่ายร้าน', icon: Receipt }
  ];

  const adminSubMenus = [
    { id: 'all', label: 'แสดงทั้งหมด (ทุกหมวด)' },
    { id: 'commission', label: 'รายงานสรุปค่ามือของพนักงานแต่ละคน (รายวัน / รายเดือน / รายปี)' },
    { id: 'overtime', label: 'บันทึกการทำโอทีพนักงาน' },
    { id: 'leaves', label: 'บันทึกวันหยุดพนักงาน & แดชบอร์ดสรุปวันหยุด' },
    { id: 'shop', label: 'ข้อมูลร้าน รหัสผ่านหลังบ้าน & การสำรองข้อมูล' },
    { id: 'receipt', label: 'ตั้งค่าใบเสร็จ (โลโก้ / ส่วนหัว / ส่วนท้ายกระดาษ)' },
    { id: 'services', label: 'จัดการรายการบริการ & คอร์ส' },
    { id: 'rooms', label: `จัดการห้องบริการ & เตียงนวด (${rooms.length} ห้อง)` },
    { id: 'staff', label: 'จัดการรายชื่อพนักงาน' }
  ];

  const openAdminSection = (sectionKey) => {
    setActiveTab('admin');
    setAdminSection(sectionKey);
    setAdminDropdownOpen(true);
  };

  return (
    <div
      onPointerDown={triggerWaveFlow}
      className="liquid-canvas min-h-screen text-[#2C221E] flex flex-col md:flex-row font-sans relative overflow-x-hidden"
    >
      {/* Liquid Glass + Elastic + Wave Flow Styles (ไม่กระทบ logic การทำงานเดิม) */}
      <style>{`
        .liquid-canvas {
          background:
            radial-gradient(circle at 12% 18%, rgba(235, 214, 178, 0.55) 0%, transparent 45%),
            radial-gradient(circle at 88% 12%, rgba(214, 185, 138, 0.42) 0%, transparent 42%),
            radial-gradient(circle at 80% 85%, rgba(230, 208, 170, 0.48) 0%, transparent 45%),
            #F7F1E5;
        }
        /* Liquid Glass Cards & Panels */
        .liquid-canvas .bg-\\[\\#FFFDF9\\] {
          background-color: rgba(255, 253, 249, 0.72) !important;
          backdrop-filter: blur(16px) saturate(135%);
          -webkit-backdrop-filter: blur(16px) saturate(135%);
          box-shadow: 0 10px 30px rgba(92, 70, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.85);
          border-color: rgba(223, 210, 190, 0.65) !important;
          transition: transform 0.42s cubic-bezier(0.34, 1.56, 0.64, 1),
                      box-shadow 0.35s cubic-bezier(0.34, 1.56, 0.64, 1),
                      background-color 0.25s ease;
        }
        .liquid-canvas .bg-\\[\\#FFFDF9\\]:hover {
          background-color: rgba(255, 253, 249, 0.84) !important;
          box-shadow: 0 14px 36px rgba(92, 70, 42, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.95);
        }
        /* Glassy Sidebar */
        .liquid-canvas aside {
          background: rgba(42, 32, 27, 0.84) !important;
          backdrop-filter: blur(20px) saturate(140%);
          -webkit-backdrop-filter: blur(20px) saturate(140%);
          box-shadow: 6px 0 32px rgba(42, 32, 27, 0.18);
          transition: width 0.42s cubic-bezier(0.34, 1.56, 0.64, 1),
                      background-color 0.3s ease !important;
        }
        /* Elastic Buttons */
        .liquid-canvas button {
          transition: transform 0.36s cubic-bezier(0.34, 1.56, 0.64, 1),
                      box-shadow 0.28s ease,
                      background-color 0.22s ease,
                      opacity 0.2s ease !important;
        }
        .liquid-canvas button:hover:not(:disabled) {
          transform: translateY(-2px) scale(1.02);
        }
        .liquid-canvas button:active:not(:disabled) {
          transform: translateY(0px) scale(0.95);
        }
        /* Wave Flow Ripple Animation */
        @keyframes waveFlowExpand {
          0% {
            transform: translate(-50%, -50%) scale(0.2);
            opacity: 0.72;
          }
          100% {
            transform: translate(-50%, -50%) scale(3.2);
            opacity: 0;
          }
        }
        .wave-flow-ring {
          position: fixed;
          width: 44px;
          height: 44px;
          border-radius: 9999px;
          pointer-events: none;
          z-index: 60;
          border: 2px solid rgba(212, 180, 117, 0.75);
          background: radial-gradient(circle, rgba(246, 226, 184, 0.45) 0%, rgba(212, 180, 117, 0) 70%);
          animation: waveFlowExpand 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        /* Mobile & iPad Responsive Enhancements */
        .liquid-canvas {
          -webkit-tap-highlight-color: transparent;
          touch-action: manipulation;
        }
        .liquid-canvas .overflow-x-auto {
          -webkit-overflow-scrolling: touch;
        }
        @media (max-width: 767px) {
          .liquid-canvas input,
          .liquid-canvas select,
          .liquid-canvas textarea {
            font-size: 16px !important; /* ป้องกัน Safari iOS ซูมหน้าจออัตโนมัติ */
          }
          .liquid-canvas button {
            min-height: 38px;
          }
        }
        .safe-bottom-bar {
          padding-bottom: max(0.5rem, env(safe-area-inset-bottom));
        }
      `}</style>

      {/* Wave Flow Ripples */}
      {waves.map((w) => (
        <span
          key={w.id}
          className="wave-flow-ring"
          style={{ left: w.x, top: w.y }}
        />
      ))}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#2A201B] text-[#FAF7F2] border border-[#C6AC84] px-4 py-2.5 rounded-2xl shadow-xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#D4B475]" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* LEFT SIDEBAR NAVIGATION (Desktop & iPad/Tablet) */}
      <aside
        className={`${
          sidebarOpen ? 'w-full md:w-64 lg:w-72' : 'w-full md:w-20'
        } bg-[#2A201B] text-[#F7F2E8] flex flex-col transition-all duration-200 shrink-0 border-r border-[#46362D]`}
      >
        <div className="p-3.5 md:p-4 flex items-center justify-between border-b border-[#46362D]">
          <div className="flex items-center gap-2.5 overflow-hidden">
            {shopInfo.logoImage ? (
              <img
                src={shopInfo.logoImage}
                alt="โลโก้ร้าน"
                className="w-9 h-9 rounded-xl object-contain bg-[#FFFDF9] p-0.5 shrink-0"
              />
            ) : (
              <span className="text-2xl shrink-0">🪷</span>
            )}
            {sidebarOpen && (
              <div className="truncate">
                <div className="font-bold text-sm text-[#FFFDF9] truncate">{shopInfo.name}</div>
                <div className="text-[11px] text-[#D4B475] truncate">{shopInfo.branch}</div>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="p-2 rounded-xl hover:bg-[#3B2D26] text-[#E6D7BE]"
            title="ย่อ/ขยายเมนู"
          >
            {sidebarOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>

        <nav className="hidden md:flex p-2.5 flex-col gap-1.5 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-semibold transition whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-[#9A784D] to-[#7C5E38] text-white shadow-sm'
                    : 'text-[#E6D7BE] hover:bg-[#3B2D26]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0 text-[#E5C68B]" />
                {sidebarOpen && <span>{item.label}</span>}
              </button>
            );
          })}

          {/* Dropdown Menu for จัดการระบบหลังบ้าน */}
          <div className="pt-1 md:border-t md:border-[#46362D] md:mt-1 space-y-1">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('admin');
                  setAdminDropdownOpen((prev) => !prev);
                }}
                className={`flex-1 flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-semibold transition whitespace-nowrap ${
                  activeTab === 'admin'
                    ? 'bg-gradient-to-r from-[#9A784D] to-[#7C5E38] text-white shadow-sm'
                    : 'text-[#E6D7BE] hover:bg-[#3B2D26]'
                }`}
              >
                <Settings className="w-4 h-4 shrink-0 text-[#E5C68B]" />
                {sidebarOpen && <span className="flex-1 text-left">จัดการระบบหลังบ้าน</span>}
                {sidebarOpen && !isAdminUnlocked && (
                  <Lock className="w-3.5 h-3.5 text-[#E5C68B]" />
                )}
                {sidebarOpen &&
                  (adminDropdownOpen ? (
                    <ChevronUp className="w-3.5 h-3.5 text-[#E5C68B]" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5 text-[#E5C68B]" />
                  ))}
              </button>
            </div>

            {sidebarOpen && adminDropdownOpen && (
              <div className="pl-4 pr-1 py-1 space-y-1 bg-[#221915]/70 rounded-2xl border border-[#3B2D26]">
                {adminSubMenus.map((sub) => {
                  const isSubActive = activeTab === 'admin' && adminSection === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => openAdminSection(sub.id)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-[11px] font-medium transition leading-snug ${
                        isSubActive
                          ? 'bg-[#8C6D46]/35 text-[#F6E2B8] border border-[#B59461]/50 font-semibold'
                          : 'text-[#D8C7AE] hover:bg-[#3B2D26] hover:text-white'
                      }`}
                    >
                      • {sub.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        {sidebarOpen && (
          <div className="mt-auto p-4 border-t border-[#46362D] text-[11px] text-[#CBB89B] hidden md:block">
            <div>วันที่: {todayStr}</div>
            <div className="mt-1 text-[#D4B475]">บันทึกอัตโนมัติในเครื่องพร้อมใช้งาน</div>
          </div>
        )}
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 p-3 sm:p-4 md:p-6 pb-24 md:pb-6 overflow-y-auto space-y-5 md:space-y-6">
        {/* 1. DASHBOARD VIEW */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-[#2C221E]">
                  ภาพรวมการดำเนินงานวันนี้ ({todayStr})
                </h1>
                <p className="text-xs text-[#6E5D53]">
                  สรุปยอดขายหน้าร้าน คิวจองบริการ โปรแกรมขายดี และสถานะฐานข้อมูลลูกค้า
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('pos')}
                  className="px-4 py-2 rounded-2xl bg-[#8C6D46] text-white text-xs font-semibold hover:bg-[#755936] shadow-sm"
                >
                  + เปิดบิลขายหน้าร้าน
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('bookings')}
                  className="px-4 py-2 rounded-2xl bg-[#FFFDF9] border border-[#DFD2BE] text-[#2C221E] text-xs font-semibold hover:bg-[#F4ECE0]"
                >
                  + จองคิวใหม่
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm">
                <div className="text-xs text-[#7A685C] font-medium">ยอดขายวันนี้</div>
                <div className="text-2xl font-bold text-[#755936] mt-1">
                  ฿{todaySales.toLocaleString()}
                </div>
                <div className="text-[11px] text-[#9A887B] mt-1">
                  จาก {transactions.filter((t) => t.date === todayStr).length} บิล
                </div>
              </div>

              <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm">
                <div className="text-xs text-[#7A685C] font-medium">คิวจองบริการวันนี้</div>
                <div className="text-2xl font-bold text-[#5C462A] mt-1">
                  {todayBookingsCount} คิว
                </div>
                <div className="text-[11px] text-[#9A887B] mt-1">
                  จองทั้งหมดในระบบ {bookings.length} คิว
                </div>
              </div>

              <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm">
                <div className="text-xs text-[#7A685C] font-medium">ลูกค้าสมาชิก CRM</div>
                <div className="text-2xl font-bold text-[#8C6D46] mt-1">
                  {customers.length} ท่าน
                </div>
                <div className="text-[11px] text-[#9A887B] mt-1">
                  พร้อมประวัติ OPD & คอร์ส
                </div>
              </div>
            </div>

            {/* Best Selling Programs Section (Daily / Monthly / Yearly) */}
            <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE6D8] pb-3">
                <div>
                  <h2 className="text-base font-bold text-[#2C221E]">
                    🏆 โปรแกรมขายดี (Best Selling Programs)
                  </h2>
                  <p className="text-xs text-[#7A685C]">
                    จัดอันดับบริการและคอร์สที่มียอดขายสูงสุด แยกดูได้ตามรายวัน รายเดือน และรายปี
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <select
                    value={bestSellerMode}
                    onChange={(e) => {
                      const mode = e.target.value;
                      setBestSellerMode(mode);
                      if (mode === 'day') setBestSellerValue(todayStr);
                      if (mode === 'month') setBestSellerValue(todayStr.slice(0, 7));
                      if (mode === 'year') setBestSellerValue(todayStr.slice(0, 4));
                    }}
                    className="p-2 rounded-xl border border-[#DFD2BE] bg-white font-semibold text-[#2C221E]"
                  >
                    <option value="day">รายวัน</option>
                    <option value="month">รายเดือน</option>
                    <option value="year">รายปี</option>
                    <option value="all">ทั้งหมด</option>
                  </select>

                  {bestSellerMode === 'day' && (
                    <input
                      type="date"
                      value={bestSellerValue}
                      onChange={(e) => setBestSellerValue(e.target.value)}
                      className="p-2 rounded-xl border border-[#DFD2BE] bg-white"
                    />
                  )}
                  {bestSellerMode === 'month' && (
                    <input
                      type="month"
                      value={bestSellerValue}
                      onChange={(e) => setBestSellerValue(e.target.value)}
                      className="p-2 rounded-xl border border-[#DFD2BE] bg-white"
                    />
                  )}
                  {bestSellerMode === 'year' && (
                    <input
                      type="number"
                      min="2020"
                      max="2099"
                      value={bestSellerValue}
                      onChange={(e) => setBestSellerValue(e.target.value)}
                      className="p-2 rounded-xl border border-[#DFD2BE] bg-white w-24"
                    />
                  )}
                </div>
              </div>

              {bestSellingPrograms.length === 0 ? (
                <p className="text-xs text-[#8A796D] text-center py-6">
                  ยังไม่มีข้อมูลการขายโปรแกรมในช่วงเวลาที่เลือก
                </p>
              ) : (
                <div className="space-y-3">
                  {bestSellingPrograms.slice(0, 6).map((prog, index) => {
                    const maxRevenue = bestSellingPrograms[0]?.revenue || 1;
                    const pct = Math.max(8, Math.round((prog.revenue / maxRevenue) * 100));
                    return (
                      <div
                        key={prog.name}
                        className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#ECE1D0] space-y-2 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[11px] ${
                                index === 0
                                  ? 'bg-[#8C6D46] text-white'
                                  : index === 1
                                  ? 'bg-[#C6AC84] text-[#2C221E]'
                                  : 'bg-[#E9DEC9] text-[#4A3A31]'
                              }`}
                            >
                              {index + 1}
                            </span>
                            <span className="font-bold text-[#2C221E] text-sm">{prog.name}</span>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="text-[#6E5D53] font-semibold">
                              ขายแล้ว {prog.count} ครั้ง
                            </span>
                            <span className="font-extrabold text-sm text-[#755936]">
                              ฿{Number(prog.revenue || 0).toLocaleString()}
                            </span>
                          </div>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[#EAE0D2] overflow-hidden">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full rounded-full bg-gradient-to-r from-[#B59461] to-[#755936]"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-3">
                <h2 className="text-sm font-bold text-[#2C221E]">📅 คิวจองบริการวันนี้</h2>
                {bookings.filter((b) => b.date === todayStr).length === 0 ? (
                  <p className="text-xs text-[#8A796D] py-4 text-center">ยังไม่มีคิวจองวันนี้</p>
                ) : (
                  <div className="space-y-2">
                    {bookings
                      .filter((b) => b.date === todayStr)
                      .map((bk) => (
                        <div
                          key={bk.id}
                          className="p-3 rounded-2xl bg-[#FAF7F2] border border-[#ECE1D0] flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <div className="font-bold text-[#2C221E]">
                              {bk.time} น. • {bk.customerName}
                            </div>
                            <div className="text-[#6E5D53]">
                              {bk.serviceName} ({bk.roomName} - {bk.bedName})
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => sendBookingToPos(bk)}
                            className="px-3 py-1.5 rounded-xl bg-[#8C6D46] text-white font-semibold hover:bg-[#755936] shrink-0"
                          >
                            คิดเงิน POS
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-3">
                <h2 className="text-sm font-bold text-[#2C221E]">🧾 บิลขายหน้าร้านล่าสุด</h2>
                <div className="space-y-2">
                  {transactions.slice(0, 5).map((tx) => (
                    <div
                      key={tx.id}
                      className="p-3 rounded-2xl bg-[#FAF7F2] border border-[#ECE1D0] flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-bold text-[#2C221E]">
                          {tx.id} • {tx.customerName}
                        </div>
                        <div className="text-[#7A685C]">
                          {tx.date} {tx.time} • {tx.paymentMethod} ({tx.serviceType || 'รายครั้ง'})
                        </div>
                      </div>
                      <div className="font-bold text-[#755936]">
                        ฿{Number(tx.total || 0).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 2. POS VIEW */}
        {activeTab === 'pos' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-4">
                  <h1 className="text-lg font-bold text-[#2C221E]">
                    🛍️ ขายหน้าร้าน (POS) — เลือกบริการและแพ็กเกจ
                  </h1>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {services.map((srv) => (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() => addToPosCart(srv)}
                        className="text-left p-4 rounded-2xl border border-[#E6D9C5] bg-[#FAF7F2]/60 hover:border-[#8C6D46] hover:bg-[#F5EDE0] transition flex flex-col justify-between gap-2"
                      >
                        <div className="flex items-start gap-3">
                          {srv.image && (
                            <img
                              src={srv.image}
                              alt={srv.name}
                              className="w-12 h-12 rounded-xl object-cover border border-[#DFD2BE] shrink-0"
                            />
                          )}
                          <div>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EFE5D5] text-[#5C462A]">
                              {srv.category} • {srv.duration} นาที
                            </span>
                            <div className="font-bold text-sm text-[#2C221E] mt-1">{srv.name}</div>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-[#EAE0D2]">
                          <span className="font-bold text-[#755936] text-sm">
                            ฿{Number(srv.price).toLocaleString()}
                          </span>
                          <span className="text-xs font-semibold text-[#8C6D46]">+ เพิ่มลงบิล</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-4 h-fit">
                <h2 className="text-base font-bold text-[#2C221E] border-b border-[#EFE6D8] pb-2">
                  🧾 สรุปรายการชำระเงิน
                </h2>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block font-semibold mb-1">
                      ลูกค้าสมาชิก (เชื่อมฐานข้อมูล CRM)
                    </label>
                    <select
                      value={posCustomerId}
                      onChange={(e) => setPosCustomerId(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                    >
                      <option value="">-- ลูกค้าทั่วไป (Walk-in) --</option>
                      {customers.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.phone})
                        </option>
                      ))}
                    </select>
                  </div>

                  {!posCustomerId && (
                    <div>
                      <label className="block font-semibold mb-1">ชื่อลูกค้า Walk-in</label>
                      <input
                        type="text"
                        value={posWalkInName}
                        onChange={(e) => setPosWalkInName(e.target.value)}
                        placeholder="ระบุชื่อลูกค้า (ถ้ามี)"
                        className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold mb-1">ประเภทบริการ</label>
                      <select
                        value={posServiceType}
                        onChange={(e) => setPosServiceType(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                      >
                        <option value="รายครั้ง">รายครั้ง</option>
                        <option value="รายคอร์ส">รายคอร์ส</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">พนักงานผู้ให้บริการ</label>
                      <select
                        value={posStaffId}
                        onChange={(e) => setPosStaffId(e.target.value)}
                        className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                      >
                        {staff.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="border-t border-b border-[#EFE6D8] py-3 space-y-2">
                    {posCart.length === 0 ? (
                      <p className="text-center text-[#8A796D] py-4">ยังไม่ได้เลือกรายการบริการ</p>
                    ) : (
                      posCart.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 bg-[#FAF7F2] p-2.5 rounded-xl border border-[#ECE1D0]"
                        >
                          <div className="flex-1">
                            <div className="font-semibold text-[#2C221E]">{item.name}</div>
                            <div className="text-[#7A685C]">
                              ฿{item.price.toLocaleString()} x {item.qty}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => updatePosQty(item.id, -1)}
                              className="w-6 h-6 rounded-lg bg-[#E6D9C5] text-[#2C221E] font-bold"
                            >
                              -
                            </button>
                            <span className="w-5 text-center font-bold">{item.qty}</span>
                            <button
                              type="button"
                              onClick={() => updatePosQty(item.id, 1)}
                              className="w-6 h-6 rounded-lg bg-[#8C6D46] text-white font-bold"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-semibold mb-1">ส่วนลด / มัดจำ (บาท)</label>
                      <input
                        type="number"
                        min="0"
                        value={posDiscount}
                        onChange={(e) => setPosDiscount(e.target.value)}
                        className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">ช่องทางชำระเงิน</label>
                      <select
                        value={posPaymentMethod}
                        onChange={(e) => setPosPaymentMethod(e.target.value)}
                        className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                      >
                        <option value="เงินสด">เงินสด</option>
                        <option value="โอนเงิน">โอนเงิน / QR</option>
                        <option value="บัตรเครดิต">บัตรเครดิต</option>
                        <option value="ตัดคอร์ส">ตัดคอร์ส</option>
                      </select>
                    </div>
                  </div>

                  <div className="bg-[#F5EDE0] border border-[#E2D3BC] p-3 rounded-2xl space-y-1">
                    {activeTaxRate > 0 && (
                      <div className="flex items-center justify-between text-[11px] text-[#5C4C42]">
                        <span>
                          ภาษีมูลค่าเพิ่ม {activeTaxRate}% (
                          {activeTaxType === 'exclusive' ? 'บวกเพิ่มในราคา' : 'รวมอยู่ในราคา'})
                        </span>
                        <span>฿{posTaxAmount.toLocaleString()}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#2C221E]">ยอดชำระสุทธิ</span>
                      <span className="text-xl font-extrabold text-[#755936]">
                        ฿{posGrandTotal.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCheckoutPos}
                    className="w-full py-3 rounded-2xl bg-[#8C6D46] text-white font-bold text-sm hover:bg-[#755936] shadow-sm"
                  >
                    ✅ ยืนยันชำระเงิน & ออกใบเสร็จ
                  </button>
                </div>
              </div>
            </div>

            {/* POS TRANSACTION HISTORY */}
            <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE6D8] pb-3">
                <div>
                  <h2 className="text-base font-bold text-[#2C221E]">
                    📜 ประวัติการทำรายการขายหน้าร้านทั้งหมด ({filteredPosTransactions.length} รายการ)
                  </h2>
                  <p className="text-xs text-[#7A685C]">
                    เลือกดูย้อนหลังตาม วัน / เดือน / ปี และกดเปิดดูรายละเอียด พิมพ์ หรือเซฟรูปภาพใบเสร็จได้ทันที
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-bold text-[#2C221E]">ช่วงเวลา:</span>
                  <select
                    value={posHistoryFilterMode}
                    onChange={(e) => {
                      const mode = e.target.value;
                      setPosHistoryFilterMode(mode);
                      if (mode === 'day') setPosHistoryFilterValue(todayStr);
                      if (mode === 'month') setPosHistoryFilterValue(todayStr.slice(0, 7));
                      if (mode === 'year') setPosHistoryFilterValue(todayStr.slice(0, 4));
                    }}
                    className="p-2 rounded-xl border border-[#DFD2BE] bg-white font-semibold"
                  >
                    <option value="day">รายวัน</option>
                    <option value="month">รายเดือน</option>
                    <option value="year">รายปี</option>
                    <option value="all">ทั้งหมด</option>
                  </select>

                  {posHistoryFilterMode === 'day' && (
                    <input
                      type="date"
                      value={posHistoryFilterValue}
                      onChange={(e) => setPosHistoryFilterValue(e.target.value)}
                      className="p-2 rounded-xl border border-[#DFD2BE] bg-white"
                    />
                  )}
                  {posHistoryFilterMode === 'month' && (
                    <input
                      type="month"
                      value={posHistoryFilterValue}
                      onChange={(e) => setPosHistoryFilterValue(e.target.value)}
                      className="p-2 rounded-xl border border-[#DFD2BE] bg-white"
                    />
                  )}
                  {posHistoryFilterMode === 'year' && (
                    <input
                      type="number"
                      min="2020"
                      max="2099"
                      value={posHistoryFilterValue}
                      onChange={(e) => setPosHistoryFilterValue(e.target.value)}
                      className="p-2 rounded-xl border border-[#DFD2BE] bg-white w-24"
                    />
                  )}

                  <div className="px-3 py-2 rounded-xl bg-[#F5EDE0] border border-[#E2D3BC] font-bold text-[#755936]">
                    ยอดรวมช่วงที่เลือก: ฿
                    {filteredPosTransactions
                      .reduce((sum, tx) => sum + Number(tx.total || 0), 0)
                      .toLocaleString()}
                  </div>
                </div>
              </div>

              {filteredPosTransactions.length === 0 ? (
                <p className="text-xs text-[#8A796D] text-center py-6">
                  ไม่พบรายการขายหน้าร้านในช่วงเวลาที่เลือก
                </p>
              ) : (
                <div className="space-y-2.5">
                  {filteredPosTransactions.map((tx) => {
                    const isExpanded = !!expandedPosTxIds[tx.id];
                    const itemsList = Array.isArray(tx.items) ? tx.items : [];
                    return (
                      <div
                        key={tx.id}
                        className="rounded-2xl border border-[#ECE1D0] bg-[#FAF7F2] overflow-hidden text-xs"
                      >
                        <div
                          onClick={() =>
                            setExpandedPosTxIds((prev) => ({
                              ...prev,
                              [tx.id]: !prev[tx.id]
                            }))
                          }
                          className="p-3.5 flex flex-wrap items-center justify-between gap-2 cursor-pointer hover:bg-[#F3ECE0] transition"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-lg bg-[#2A201B] text-[#F7F2E8] font-bold">
                              {tx.id}
                            </span>
                            <span className="font-semibold text-[#5C4C42]">
                              {tx.date} {tx.time ? `(${tx.time} น.)` : ''}
                            </span>
                            <span className="font-bold text-[#2C221E]">{tx.customerName}</span>
                            <span className="px-2 py-0.5 rounded-full bg-[#EFE5D5] text-[#5C462A] font-semibold">
                              {tx.serviceType || 'รายครั้ง'}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-[#E6D9C5] text-[#2C221E] font-semibold">
                              {tx.paymentMethod}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-sm text-[#755936]">
                              ฿{Number(tx.total || 0).toLocaleString()}
                            </span>
                            <button
                              type="button"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-[#DFD2BE] font-semibold text-[#2C221E]"
                            >
                              {isExpanded ? '▲ ซ่อนรายละเอียด' : '▼ ดูรายละเอียด'}
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="p-4 bg-[#FFFDF9] border-t border-[#ECE1D0] space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[#4A3B32] bg-[#FAF7F2] p-3 rounded-xl">
                              <div>
                                <span className="font-semibold">พนักงานผู้ให้บริการ:</span>{' '}
                                {tx.staffName || '-'}
                              </div>
                              <div>
                                <span className="font-semibold">ช่องทางชำระเงิน:</span>{' '}
                                {tx.paymentMethod || '-'}
                              </div>
                              <div>
                                <span className="font-semibold">ส่วนลด/มัดจำ:</span> ฿
                                {Number(tx.discount || 0).toLocaleString()}
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <div className="font-bold text-[#2C221E]">รายการบริการในบิล:</div>
                              <div className="divide-y divide-[#EFE6D8] border border-[#ECE1D0] rounded-xl overflow-hidden">
                                {itemsList.map((it, idx) => (
                                  <div
                                    key={idx}
                                    className="px-3 py-2 flex items-center justify-between bg-white"
                                  >
                                    <span>
                                      {it.name} <span className="text-[#7A685C]">x{it.qty}</span>
                                    </span>
                                    <span className="font-semibold text-[#2C221E]">
                                      ฿{(Number(it.price || 0) * Number(it.qty || 1)).toLocaleString()}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {tx.note && (
                              <div className="text-[#6E5D53]">
                                <span className="font-semibold">หมายเหตุ:</span> {tx.note}
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#EFE6D8]">
                              <button
                                type="button"
                                onClick={() => setReceiptModal(tx)}
                                className="px-3 py-1.5 rounded-xl bg-[#FAF7F2] text-[#2C221E] border border-[#DFD2BE] font-semibold hover:bg-[#F3ECE0]"
                              >
                                👁️ พรีวิวใบเสร็จ
                              </button>
                              <button
                                type="button"
                                onClick={() => printSpecificReceipt(tx)}
                                className="px-3 py-1.5 rounded-xl bg-[#8C6D46] text-white font-semibold hover:bg-[#755936]"
                              >
                                🖨️ พิมพ์ / ปริ้นใบเสร็จ
                              </button>
                              <button
                                type="button"
                                onClick={() => saveReceiptAsImage(tx)}
                                className="px-3 py-1.5 rounded-xl bg-[#5C462A] text-white font-semibold hover:bg-[#493720]"
                              >
                                🖼️ เซฟรูปภาพใบเสร็จ
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingPosTxModal({
                                    ...tx,
                                    items: (tx.items || []).map((it) => ({ ...it }))
                                  })
                                }
                                className="px-3 py-1.5 rounded-xl bg-[#F5EDE0] text-[#5C462A] border border-[#DFD2BE] font-semibold hover:bg-[#EADDCB]"
                              >
                                ✏️ แก้ไขบิล
                              </button>
                              {confirmCancelTxId === tx.id ? (
                                <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-xl">
                                  <span className="text-[11px] font-semibold text-rose-800">
                                    ยืนยันยกเลิกบิล?
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setTransactions((prev) =>
                                        prev.filter((item) => item.id !== tx.id)
                                      );
                                      setConfirmCancelTxId(null);
                                      setToastMsg(`ยกเลิกบิล ${tx.id} เรียบร้อยแล้ว`);
                                    }}
                                    className="px-2 py-0.5 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700"
                                  >
                                    ยืนยัน
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmCancelTxId(null)}
                                    className="px-2 py-0.5 rounded-lg bg-white text-[#5C462A] border border-[#DFD2BE] font-semibold"
                                  >
                                    ไม่ยกเลิก
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelTxId(tx.id)}
                                  className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-semibold hover:bg-rose-100"
                                >
                                  🗑️ ยกเลิกบิล
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. BOOKINGS VIEW */}
        {activeTab === 'bookings' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-4 h-fit">
              <div className="flex items-center justify-between border-b border-[#EFE6D8] pb-2">
                <h1 className="text-base font-bold text-[#2C221E]">
                  {editingBookingId ? '✏️ แก้ไขคิวจองบริการ' : '📅 บันทึกการจองคิวใหม่'}
                </h1>
                {editingBookingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBookingId(null);
                      setSelectedBookingCustomerId('');
                    }}
                    className="text-xs text-rose-700 font-semibold hover:underline"
                  >
                    ยกเลิกแก้ไข
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveBooking} className="space-y-3 text-xs">
                <div className="p-3 rounded-2xl bg-[#F5EDE0] border border-[#E2D3BC] space-y-1.5">
                  <label className="block font-bold text-[#4A3720]">
                    🔗 เลือกจากฐานข้อมูลลูกค้าเดิม (CRM)
                  </label>
                  <select
                    value={selectedBookingCustomerId}
                    onChange={(e) => handleSelectBookingCustomer(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white font-medium"
                  >
                    <option value="">-- ลูกค้าใหม่ / พิมพ์ชื่อเองด้านล่าง --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone || 'ไม่มีเบอร์'}) • {c.tier}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">วันที่จอง</label>
                    <input
                      type="date"
                      required
                      value={bookingForm.date}
                      onChange={(e) =>
                        setBookingForm((prev) => ({ ...prev, date: e.target.value }))
                      }
                      className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">เวลาที่จอง</label>
                    <input
                      type="time"
                      required
                      value={bookingForm.time}
                      onChange={(e) =>
                        setBookingForm((prev) => ({ ...prev, time: e.target.value }))
                      }
                      className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">ชื่อ-นามสกุลลูกค้า *</label>
                    <input
                      type="text"
                      required
                      value={bookingForm.customerName}
                      onChange={(e) =>
                        setBookingForm((prev) => ({ ...prev, customerName: e.target.value }))
                      }
                      placeholder="ระบุชื่อลูกค้า"
                      className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">เบอร์โทรศัพท์</label>
                    <input
                      type="text"
                      value={bookingForm.phone}
                      onChange={(e) =>
                        setBookingForm((prev) => ({ ...prev, phone: e.target.value }))
                      }
                      placeholder="08x-xxx-xxxx"
                      className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1">บริการที่จอง</label>
                  <select
                    value={bookingForm.serviceId}
                    onChange={(e) =>
                      setBookingForm((prev) => ({ ...prev, serviceId: e.target.value }))
                    }
                    className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                  >
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} (฿{s.price.toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">ห้องบริการ</label>
                    <select
                      value={bookingForm.roomName}
                      onChange={(e) => {
                        const r = rooms.find((rm) => rm.name === e.target.value);
                        setBookingForm((prev) => ({
                          ...prev,
                          roomName: e.target.value,
                          bedName: r?.beds?.[0] || 'เตียง 1'
                        }));
                      }}
                      className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                    >
                      {rooms.map((r) => (
                        <option key={r.id} value={r.name}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">เตียง / เบาะ</label>
                    <select
                      value={bookingForm.bedName}
                      onChange={(e) =>
                        setBookingForm((prev) => ({ ...prev, bedName: e.target.value }))
                      }
                      className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                    >
                      {(
                        rooms.find((r) => r.name === bookingForm.roomName)?.beds || ['เตียง 1']
                      ).map((bed) => (
                        <option key={bed} value={bed}>
                          {bed}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold mb-1">พนักงานผู้ดูแล</label>
                    <select
                      value={bookingForm.staffId}
                      onChange={(e) =>
                        setBookingForm((prev) => ({ ...prev, staffId: e.target.value }))
                      }
                      className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                    >
                      {staff.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">เงินมัดจำ (บาท)</label>
                    <input
                      type="number"
                      min="0"
                      value={bookingForm.deposit}
                      onChange={(e) =>
                        setBookingForm((prev) => ({ ...prev, deposit: e.target.value }))
                      }
                      className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block font-semibold mb-1">🧾 แนบรูปภาพสลิปโอนเงิน</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleBookingSlipFileChange}
                    className="block w-full text-xs text-[#6E5D53] file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:bg-[#F5EDE0] file:text-[#5C462A] file:font-semibold hover:file:bg-[#EADDCB]"
                  />
                  {bookingForm.slipImage && (
                    <div className="relative inline-block pt-1">
                      <img
                        src={bookingForm.slipImage}
                        alt="สลิปโอนเงินมัดจำ"
                        onClick={() =>
                          setBookingSlipPreviewModal({
                            title: `สลิปโอนเงิน - ${bookingForm.customerName || 'ลูกค้าจองคิว'}`,
                            image: bookingForm.slipImage
                          })
                        }
                        className="h-28 w-auto max-w-[200px] object-contain rounded-xl border border-[#DFD2BE] bg-[#FAF7F2] cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setBookingForm((prev) => ({
                            ...prev,
                            slipImage: '',
                            slipNote: ''
                          }))
                        }
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-bold shadow"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold mb-1">หมายเหตุเพิ่มเติม</label>
                  <input
                    type="text"
                    value={bookingForm.note}
                    onChange={(e) =>
                      setBookingForm((prev) => ({ ...prev, note: e.target.value }))
                    }
                    placeholder="ระบุรายละเอียดเพิ่มเติม..."
                    className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-2xl bg-[#8C6D46] text-white font-bold text-xs hover:bg-[#755936] shadow-sm"
                >
                  {editingBookingId ? '💾 บันทึกการแก้ไขคิว' : '📅 ยืนยันการจองคิว'}
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 space-y-5">
              <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[#2C221E]">
                    🗓️ ปฏิทินการจองคิว ({bookingCalendarMonth})
                  </h2>
                  <div className="flex items-center gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => shiftCalendarMonth(-1)}
                      className="p-2 rounded-xl border border-[#DFD2BE] bg-white hover:bg-[#FAF7F2]"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBookingCalendarMonth(todayStr.slice(0, 7));
                        setSelectedBookingDate(todayStr);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-[#F5EDE0] text-[#5C462A] font-semibold hover:bg-[#EADDCB]"
                    >
                      วันนี้
                    </button>
                    <button
                      type="button"
                      onClick={() => shiftCalendarMonth(1)}
                      className="p-2 rounded-xl border border-[#DFD2BE] bg-white hover:bg-[#FAF7F2]"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-[#7A685C]">
                  <div>อา.</div>
                  <div>จ.</div>
                  <div>อ.</div>
                  <div>พ.</div>
                  <div>พฤ.</div>
                  <div>ศ.</div>
                  <div>ส.</div>
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                  {calendarDays.map((cell, idx) => {
                    if (!cell) {
                      return <div key={`empty-${idx}`} className="h-14 rounded-xl bg-[#FAF7F2]/60" />;
                    }
                    const isSelected = cell.dateStr === selectedBookingDate;
                    const isToday = cell.dateStr === todayStr;
                    return (
                      <button
                        key={cell.dateStr}
                        type="button"
                        onClick={() => {
                          setSelectedBookingDate(cell.dateStr);
                          setBookingForm((prev) => ({ ...prev, date: cell.dateStr }));
                        }}
                        className={`h-14 p-1.5 rounded-xl border text-left flex flex-col justify-between transition ${
                          isSelected
                            ? 'bg-[#8C6D46] text-white border-[#8C6D46] shadow-sm'
                            : isToday
                            ? 'bg-[#F5EDE0] border-[#B59461] text-[#2C221E]'
                            : 'bg-white border-[#ECE1D0] hover:border-[#B59461] text-[#2C221E]'
                        }`}
                      >
                        <span className="text-xs font-bold">{cell.day}</span>
                        {cell.count > 0 && (
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold self-end ${
                              isSelected
                                ? 'bg-white text-[#755936]'
                                : 'bg-[#EFE5D5] text-[#5C462A]'
                            }`}
                          >
                            {cell.count} คิว
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#2C221E]">
                    📋 รายการคิวจองวันที่ {selectedBookingDate} ({bookingsOnSelectedDate.length} คิว)
                  </h3>
                </div>

                {bookingsOnSelectedDate.length === 0 ? (
                  <p className="text-xs text-[#8A796D] text-center py-6">
                    ไม่มีรายการจองคิวในวันที่เลือก
                  </p>
                ) : (
                  <div className="space-y-3">
                    {bookingsOnSelectedDate.map((bk) => {
                      const assignedStaff = staff.find((s) => s.id === bk.staffId);
                      return (
                        <div
                          key={bk.id}
                          className="p-4 rounded-2xl border border-[#ECE1D0] bg-[#FAF7F2] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-lg bg-[#8C6D46] text-white font-bold">
                                {bk.time} น.
                              </span>
                              <span className="font-bold text-sm text-[#2C221E]">
                                {bk.customerName}
                              </span>
                              {bk.phone && <span className="text-[#7A685C]">({bk.phone})</span>}
                            </div>

                            <div className="text-[#4A3B32] font-medium">
                              บริการ: {bk.serviceName} • {bk.roomName} ({bk.bedName}) • ผู้ดูแล:{' '}
                              {assignedStaff?.name || '-'}
                            </div>

                            <div className="text-[#6E5D53] flex flex-wrap items-center gap-2">
                              <span>💰 มัดจำ: ฿{Number(bk.deposit || 0).toLocaleString()}</span>
                              {bk.slipImage && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setBookingSlipPreviewModal({
                                      title: `สลิปโอนเงิน - ${bk.customerName} (${bk.date} ${bk.time})`,
                                      image: bk.slipImage
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white text-[#5C462A] border border-[#DFD2BE] font-semibold"
                                >
                                  🧾 ดูรูปสลิปโอนเงิน
                                </button>
                              )}
                              {bk.note ? <span>• หมายเหตุ: {bk.note}</span> : null}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => sendBookingToPos(bk)}
                              className="px-3 py-1.5 rounded-xl bg-[#8C6D46] text-white font-semibold hover:bg-[#755936]"
                            >
                              💳 คิดเงิน POS
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditBooking(bk)}
                              className="px-3 py-1.5 rounded-xl bg-[#F5EDE0] text-[#5C462A] border border-[#DFD2BE] font-semibold hover:bg-[#EADDCB]"
                            >
                              ✏️ แก้ไข
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteBooking(bk.id)}
                              className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-semibold hover:bg-rose-100"
                            >
                              🗑️ ลบ
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {bookingSlipPreviewModal && (
                <div className="fixed inset-0 z-50 bg-slate-900/90 flex flex-col p-3 sm:p-5">
                  <div className="bg-[#FFFDF9] w-full h-full rounded-3xl p-4 sm:p-5 flex flex-col gap-3 border border-[#EAE0D2] shadow-2xl">
                    <div className="flex items-center justify-between border-b border-[#EFE6D8] pb-2.5 shrink-0">
                      <h3 className="text-sm sm:text-base font-bold text-[#2C221E] truncate pr-3">
                        🧾 {bookingSlipPreviewModal.title}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setBookingSlipPreviewModal(null)}
                        className="px-4 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#DFD2BE] text-xs font-bold shrink-0 hover:bg-[#F5EDE0]"
                      >
                        ✕ ปิด
                      </button>
                    </div>
                    <div className="flex-1 flex items-center justify-center overflow-auto bg-[#FAF7F2] rounded-2xl border border-[#EAE0D2] p-2">
                      <img
                        src={bookingSlipPreviewModal.image}
                        alt="สลิปโอนเงิน"
                        className="max-w-full max-h-[85vh] w-auto h-auto rounded-xl object-contain"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. CRM VIEW */}
        {activeTab === 'crm' && (
          <div className="space-y-6">
            <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-4">
              <h1 className="text-lg font-bold text-[#2C221E]">💆‍♀️ ฐานข้อมูลลูกค้าประจำ (CRM)</h1>

              <form
                onSubmit={handleAddCustomer}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs bg-[#FAF7F2] p-4 rounded-2xl border border-[#ECE1D0]"
              >
                <input
                  type="text"
                  required
                  placeholder="ชื่อ-นามสกุลลูกค้า *"
                  value={newCustomerForm.name}
                  onChange={(e) =>
                    setNewCustomerForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className="p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
                <input
                  type="text"
                  placeholder="เบอร์โทรศัพท์"
                  value={newCustomerForm.phone}
                  onChange={(e) =>
                    setNewCustomerForm((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  className="p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
                <select
                  value={newCustomerForm.gender}
                  onChange={(e) =>
                    setNewCustomerForm((prev) => ({ ...prev, gender: e.target.value }))
                  }
                  className="p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                >
                  <option value="หญิง">หญิง</option>
                  <option value="ชาย">ชาย</option>
                  <option value="อื่นๆ">อื่นๆ</option>
                </select>
                <input
                  type="text"
                  placeholder="ที่อยู่"
                  value={newCustomerForm.address}
                  onChange={(e) =>
                    setNewCustomerForm((prev) => ({ ...prev, address: e.target.value }))
                  }
                  className="p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
                <select
                  value={newCustomerForm.tier}
                  onChange={(e) =>
                    setNewCustomerForm((prev) => ({ ...prev, tier: e.target.value }))
                  }
                  className="p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                >
                  <option value="Silver Member">Silver Member</option>
                  <option value="Gold Member">Gold Member</option>
                  <option value="VIP Platinum">VIP Platinum</option>
                </select>
                <button
                  type="submit"
                  className="py-2.5 px-4 rounded-xl bg-[#8C6D46] text-white font-bold hover:bg-[#755936]"
                >
                  + เพิ่มลูกค้าใหม่
                </button>
              </form>

              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-[#8A796D] absolute left-3 top-3" />
                <input
                  type="text"
                  value={crmSearch}
                  onChange={(e) => setCrmSearch(e.target.value)}
                  placeholder="ค้นหาชื่อลูกค้า หรือ เบอร์โทรศัพท์..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#DFD2BE] bg-white text-xs"
                />
              </div>

              <div className="overflow-x-auto border border-[#ECE1D0] rounded-2xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead className="bg-[#F5EDE0] text-[#4A3720] font-bold border-b border-[#E6D9C5]">
                    <tr>
                      <th className="p-3">ชื่อลูกค้า</th>
                      <th className="p-3">เบอร์โทร</th>
                      <th className="p-3">เพศ</th>
                      <th className="p-3">ที่อยู่</th>
                      <th className="p-3">ระดับสมาชิก</th>
                      <th className="p-3">รายการซื้อคอร์ส</th>
                      <th className="p-3 text-right">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFE6D8] bg-white">
                    {customers
                      .filter(
                        (c) =>
                          c.name.toLowerCase().includes(crmSearch.toLowerCase()) ||
                          (c.phone || '').includes(crmSearch)
                      )
                      .map((cus) => {
                        const isCourseExpanded = !!expandedCourseCustomerIds[cus.id];
                        const cusCourses = Array.isArray(cus.courses) ? cus.courses : [];
                        const isSelected = selectedCrmCustomer?.id === cus.id;
                        return (
                          <React.Fragment key={cus.id}>
                            <tr
                              onClick={() => setSelectedCrmCustomerId(cus.id)}
                              className={`cursor-pointer transition ${
                                isSelected ? 'bg-[#FAF3E6]' : 'hover:bg-[#FAF7F2]'
                              }`}
                            >
                              <td className="p-3 font-bold text-[#2C221E]">{cus.name}</td>
                              <td className="p-3 text-[#6E5D53]">{cus.phone || '-'}</td>
                              <td className="p-3 text-[#6E5D53]">{cus.gender || '-'}</td>
                              <td className="p-3 text-[#6E5D53] max-w-[180px] truncate">
                                {cus.address || '-'}
                              </td>
                              <td className="p-3">
                                <span className="px-2.5 py-0.5 rounded-full bg-[#EFE5D5] text-[#5C462A] font-semibold text-[11px]">
                                  {cus.tier}
                                </span>
                              </td>
                              <td className="p-3" onClick={(e) => e.stopPropagation()}>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedCourseCustomerIds((prev) => ({
                                      ...prev,
                                      [cus.id]: !prev[cus.id]
                                    }))
                                  }
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF7F2] text-[#5C462A] border border-[#DFD2BE] font-semibold hover:bg-[#F5EDE0]"
                                >
                                  <span>📦 คอร์ส ({cusCourses.length})</span>
                                  {isCourseExpanded ? (
                                    <ChevronUp className="w-3.5 h-3.5" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  )}
                                </button>
                              </td>
                              <td className="p-3 text-right" onClick={(e) => e.stopPropagation()}>
                                <button
                                  type="button"
                                  onClick={() => setEditingCustomerModal({ ...cus })}
                                  className="px-2.5 py-1.5 rounded-xl bg-[#F5EDE0] text-[#5C462A] border border-[#DFD2BE] font-semibold hover:bg-[#EADDCB]"
                                >
                                  ✏️ แก้ไข
                                </button>
                              </td>
                            </tr>

                            {isCourseExpanded && (
                              <tr className="bg-[#FAF7F2]">
                                <td colSpan={7} className="p-4 space-y-3">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="font-bold text-[#2C221E]">
                                      📦 รายการซื้อคอร์สของ {cus.name}
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => openCourseModal(cus.id, null)}
                                      className="px-3 py-1.5 rounded-xl bg-[#8C6D46] text-white font-semibold hover:bg-[#755936]"
                                    >
                                      + เพิ่มรายการซื้อคอร์ส
                                    </button>
                                  </div>

                                  {cusCourses.length === 0 ? (
                                    <p className="text-[#8A796D] text-center py-3">
                                      ยังไม่มีรายการซื้อคอร์สสำหรับลูกค้าท่านนี้
                                    </p>
                                  ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                      {cusCourses.map((crs) => {
                                        const remaining = Math.max(
                                          0,
                                          (Number(crs.totalSessions) || 0) -
                                            (Number(crs.usedSessions) || 0)
                                        );
                                        return (
                                          <div
                                            key={crs.id}
                                            className="p-4 rounded-2xl bg-[#FFFDF9] border border-[#EAE0D2] shadow-sm space-y-2"
                                          >
                                            <div className="flex items-start justify-between gap-2">
                                              <div>
                                                <div className="font-bold text-sm text-[#2C221E]">
                                                  {crs.courseName}
                                                </div>
                                                <div className="text-[#7A685C]">
                                                  ราคาต่อคอร์ส: ฿{Number(crs.price || 0).toLocaleString()} • ชำระ:{' '}
                                                  {crs.paymentMethod}
                                                </div>
                                              </div>
                                              <span className="px-2.5 py-1 rounded-xl bg-[#F5EDE0] text-[#755936] font-bold">
                                                คงเหลือ {remaining}/{crs.totalSessions} ครั้ง
                                              </span>
                                            </div>

                                            <div className="grid grid-cols-2 gap-1 text-[#6E5D53] bg-[#FAF7F2] p-2.5 rounded-xl">
                                              <div>จำนวนครั้ง/คอร์ส: {crs.totalSessions}</div>
                                              <div>ใช้ไปแล้ว: {crs.usedSessions} ครั้ง</div>
                                              <div>ใช้ล่าสุด: {crs.lastUsedDate || '-'}</div>
                                              <div>วันหมดอายุ: {crs.expiryDate || '-'}</div>
                                              <div>ผู้ลงข้อมูล: {crs.recordedBy || '-'}</div>
                                              <div>วันที่ทำรายการ: {crs.createdAt || '-'}</div>
                                            </div>

                                            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EFE6D8]">
                                              <button
                                                type="button"
                                                disabled={remaining <= 0}
                                                onClick={() =>
                                                  handleUseOneCourseSession(cus.id, crs.id)
                                                }
                                                className="px-2.5 py-1.5 rounded-xl bg-[#8C6D46] text-white font-semibold disabled:opacity-40 hover:bg-[#755936]"
                                              >
                                                ✅ ตัดใช้ 1 ครั้ง
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => openCourseModal(cus.id, crs)}
                                                className="px-2.5 py-1.5 rounded-xl bg-[#F5EDE0] text-[#5C462A] border border-[#DFD2BE] font-semibold"
                                              >
                                                ✏️ แก้ไขคอร์ส
                                              </button>
                                              {confirmDeleteCourseId === crs.id ? (
                                                <div className="inline-flex items-center gap-1 bg-rose-50 border border-rose-200 px-2 py-1 rounded-xl">
                                                  <span className="text-[11px] font-semibold text-rose-800">
                                                    ยืนยันลบ?
                                                  </span>
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      handleDeleteCourse(cus.id, crs.id)
                                                    }
                                                    className="px-2 py-0.5 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-700"
                                                  >
                                                    ลบเลย
                                                  </button>
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      setConfirmDeleteCourseId(null)
                                                    }
                                                    className="px-2 py-0.5 rounded-lg bg-white text-[#5C462A] border border-[#DFD2BE] font-semibold"
                                                  >
                                                    ยกเลิก
                                                  </button>
                                                </div>
                                              ) : (
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    setConfirmDeleteCourseId(crs.id)
                                                  }
                                                  className="px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-semibold hover:bg-rose-100"
                                                >
                                                  🗑️ ลบคอร์ส
                                                </button>
                                              )}
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setCoursePdfPreview({ customer: cus, course: crs })
                                                }
                                                className="px-2.5 py-1.5 rounded-xl bg-white text-[#2C221E] border border-[#DFD2BE] font-semibold"
                                              >
                                                📄 Export to PDF / แชร์
                                              </button>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>

            {selectedCrmCustomer && (
              <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-4">
                <div className="border-b border-[#EFE6D8] pb-3">
                  <h2 className="text-base font-bold text-[#2C221E]">
                    📋 ประวัติการเข้ารับบริการย้อนหลัง (รายครั้ง / รายคอร์ส เชื่อมข้อมูล POS) —{' '}
                    {selectedCrmCustomer.name}
                  </h2>
                  <p className="text-xs text-[#7A685C]">
                    หมายเหตุลูกค้า: {selectedCrmCustomer.note || 'ไม่มีหมายเหตุเพิ่มเติม'}
                  </p>
                </div>

                {combinedCustomerVisits.length === 0 ? (
                  <p className="text-xs text-[#8A796D] text-center py-6">
                    ยังไม่มีประวัติการเข้ารับบริการของลูกค้าท่านนี้
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {combinedCustomerVisits.map((vst) => {
                      const isExpanded = !!expandedVisitIds[vst.id];
                      const opdImgs = Array.isArray(vst.opdImages) ? vst.opdImages : [];
                      return (
                        <div
                          key={vst.id}
                          className="rounded-2xl border border-[#ECE1D0] bg-[#FAF7F2] overflow-hidden text-xs"
                        >
                          <div
                            onClick={() =>
                              setExpandedVisitIds((prev) => ({
                                ...prev,
                                [vst.id]: !prev[vst.id]
                              }))
                            }
                            className="p-3.5 flex flex-wrap items-center justify-between gap-2 cursor-pointer hover:bg-[#F3ECE0]"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-[#2C221E]">
                                {vst.date} {vst.time ? `(${vst.time} น.)` : ''}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-[#EFE5D5] text-[#5C462A] font-semibold">
                                {vst.serviceType || 'รายครั้ง'}
                              </span>
                              <span className="font-semibold text-[#4A3B32]">{vst.serviceName}</span>
                              {opdImgs.length > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-[#E6D9C5] text-[#2C221E] font-semibold">
                                  🖼️ OPD {opdImgs.length} รูป
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[#755936]">
                                ฿{Number(vst.amount || 0).toLocaleString()}
                              </span>
                              <button
                                type="button"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#DFD2BE] font-semibold text-[#2C221E]"
                              >
                                {isExpanded ? '▲ ซ่อนรายละเอียด' : '▼ ดูรายละเอียด'}
                              </button>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="p-4 bg-[#FFFDF9] border-t border-[#ECE1D0] space-y-3">
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[#4A3B32]">
                                <div>
                                  <span className="font-semibold">พนักงานผู้ดูแล:</span>{' '}
                                  {vst.staffName || '-'}
                                </div>
                                <div>
                                  <span className="font-semibold">ช่องทางชำระเงิน:</span>{' '}
                                  {vst.paymentMethod || '-'}
                                </div>
                                <div>
                                  <span className="font-semibold">ระดับน้ำหนักมือ:</span>{' '}
                                  {vst.pressure || '-'}
                                </div>
                                <div>
                                  <span className="font-semibold">รหัสบิลอ้างอิง:</span>{' '}
                                  {vst.txId || 'บันทึกตรง'}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  {opdImgs.length > 0 ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setOpdImageGalleryModal({
                                          title: `รูปภาพ OPD (${vst.date}) - ${selectedCrmCustomer.name}`,
                                          images: opdImgs,
                                          customerId: selectedCrmCustomer.id,
                                          visitId: vst.id
                                        })
                                      }
                                      className="px-3 py-1.5 rounded-xl bg-[#FAF7F2] text-[#5C462A] border border-[#DFD2BE] font-semibold"
                                    >
                                      🖼️ ดูรูป OPD ({opdImgs.length})
                                    </button>
                                  ) : (
                                    <span className="text-[#8A796D]">ยังไม่มีรูปภาพ OPD แนบ</span>
                                  )}
                                </div>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingVisitModal({
                                      ...vst,
                                      opdImages: [...opdImgs]
                                    })
                                  }
                                  className="px-3 py-1.5 rounded-xl bg-[#F5EDE0] text-[#5C462A] border border-[#DFD2BE] font-semibold"
                                >
                                  ✏️ แก้ไข / แนบรูป OPD
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 5. EXPENSES VIEW */}
        {activeTab === 'expenses' && (
          <div className="space-y-6">
            <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-4">
              <h1 className="text-lg font-bold text-[#2C221E]">💸 บัญชีรายจ่ายร้าน</h1>

              <form
                onSubmit={handleAddExpense}
                className="space-y-3 text-xs bg-[#FAF7F2] p-4 rounded-2xl border border-[#ECE1D0]"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <input
                    type="date"
                    value={expenseForm.date}
                    onChange={(e) =>
                      setExpenseForm((prev) => ({ ...prev, date: e.target.value }))
                    }
                    className="p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                  />
                  <select
                    value={expenseForm.category}
                    onChange={(e) =>
                      setExpenseForm((prev) => ({ ...prev, category: e.target.value }))
                    }
                    className="p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                  >
                    <option value="อุปกรณ์ & น้ำมันนวด">อุปกรณ์ & น้ำมันนวด</option>
                    <option value="ค่าเช่า & สาธารณูปโภค">ค่าเช่า & สาธารณูปโภค</option>
                    <option value="ค่าจ้าง / ค่าคอมมิชชั่น">ค่าจ้าง / ค่าคอมมิชชั่น</option>
                    <option value="อื่นๆ">อื่นๆ</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="รายการรายจ่าย *"
                    value={expenseForm.title}
                    onChange={(e) =>
                      setExpenseForm((prev) => ({ ...prev, title: e.target.value }))
                    }
                    className="p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                  />
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="จำนวนเงิน (บาท) *"
                    value={expenseForm.amount}
                    onChange={(e) =>
                      setExpenseForm((prev) => ({ ...prev, amount: e.target.value }))
                    }
                    className="p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                  />
                  <button
                    type="submit"
                    className="py-2.5 px-4 rounded-xl bg-rose-700 text-white font-bold hover:bg-rose-800"
                  >
                    + บันทึกรายจ่าย
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <label className="font-semibold text-[#2C221E] shrink-0">
                    🖼️ แนบรูปภาพใบเสร็จ / สลิป:
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      readSingleImageFile(e.target.files?.[0], (imgData) =>
                        setExpenseForm((prev) => ({ ...prev, image: imgData }))
                      );
                      e.target.value = '';
                    }}
                    className="text-[11px] text-[#6E5D53] file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:bg-[#F5EDE0] file:text-[#5C462A] file:font-semibold hover:file:bg-[#EADDCB]"
                  />
                  {expenseForm.image && (
                    <div className="flex items-center gap-2">
                      <img
                        src={expenseForm.image}
                        alt="รูปแนบรายจ่าย"
                        onClick={() =>
                          setExpenseImagePreviewModal({
                            title: expenseForm.title || 'รูปภาพรายจ่ายใหม่',
                            image: expenseForm.image
                          })
                        }
                        className="h-12 w-12 object-cover rounded-xl border border-[#DFD2BE] bg-white cursor-pointer"
                      />
                      <button
                        type="button"
                        onClick={() => setExpenseForm((prev) => ({ ...prev, image: '' }))}
                        className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-semibold hover:bg-rose-100"
                      >
                        ลบรูป
                      </button>
                    </div>
                  )}
                </div>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold">กรองดูย้อนหลัง:</span>
                  <select
                    value={expenseFilterMode}
                    onChange={(e) => {
                      const mode = e.target.value;
                      setExpenseFilterMode(mode);
                      if (mode === 'day') setExpenseFilterValue(todayStr);
                      if (mode === 'month') setExpenseFilterValue(todayStr.slice(0, 7));
                      if (mode === 'year') setExpenseFilterValue(todayStr.slice(0, 4));
                    }}
                    className="p-2 rounded-xl border border-[#DFD2BE] bg-white"
                  >
                    <option value="day">รายวัน</option>
                    <option value="month">รายเดือน</option>
                    <option value="year">รายปี</option>
                    <option value="all">ทั้งหมด</option>
                  </select>
                  {expenseFilterMode === 'day' && (
                    <input
                      type="date"
                      value={expenseFilterValue}
                      onChange={(e) => setExpenseFilterValue(e.target.value)}
                      className="p-2 rounded-xl border border-[#DFD2BE] bg-white"
                    />
                  )}
                  {expenseFilterMode === 'month' && (
                    <input
                      type="month"
                      value={expenseFilterValue}
                      onChange={(e) => setExpenseFilterValue(e.target.value)}
                      className="p-2 rounded-xl border border-[#DFD2BE] bg-white"
                    />
                  )}
                  {expenseFilterMode === 'year' && (
                    <input
                      type="number"
                      value={expenseFilterValue}
                      onChange={(e) => setExpenseFilterValue(e.target.value)}
                      className="p-2 rounded-xl border border-[#DFD2BE] bg-white w-24"
                    />
                  )}
                </div>
                <div className="font-bold text-rose-700">
                  รวมรายจ่ายช่วงที่เลือก: ฿
                  {filteredExpenses
                    .reduce((s, item) => s + Number(item.amount || 0), 0)
                    .toLocaleString()}
                </div>
              </div>

              <div className="divide-y divide-[#EFE6D8] border border-[#ECE1D0] rounded-2xl overflow-hidden">
                {filteredExpenses.map((ex) => (
                  <div
                    key={ex.id}
                    className="p-3.5 flex items-center justify-between text-xs bg-white"
                  >
                    <div>
                      <div className="font-bold text-[#2C221E]">{ex.title}</div>
                      <div className="text-[#7A685C]">
                        {ex.date} • {ex.category}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 sm:gap-3">
                      {ex.image && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpenseImagePreviewModal({
                              title: `${ex.title} (${ex.date})`,
                              image: ex.image
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-[#FAF7F2] text-[#5C462A] border border-[#DFD2BE] font-semibold hover:bg-[#F5EDE0]"
                        >
                          🖼️ ดูรูป
                        </button>
                      )}
                      <span className="font-bold text-rose-700">
                        -฿{Number(ex.amount || 0).toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => setEditingExpenseModal({ ...ex, image: ex.image || '' })}
                        className="px-2.5 py-1 rounded-lg bg-[#F5EDE0] text-[#5C462A] border border-[#DFD2BE] font-semibold hover:bg-[#EADDCB]"
                      >
                        ✏️ แก้ไข
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setExpenses((prev) => prev.filter((item) => item.id !== ex.id));
                          setToastMsg('ลบรายการรายจ่ายเรียบร้อยแล้ว');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-semibold hover:bg-rose-100"
                      >
                        ลบ
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 6. ADMIN & REPORTS VIEW */}
        {activeTab === 'admin' && (
          <div className="space-y-6">
            {!isAdminUnlocked ? (
              <div className="max-w-md mx-auto bg-[#FFFDF9] p-6 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-4 mt-6">
                <div className="text-center space-y-1">
                  <div className="w-12 h-12 rounded-2xl bg-[#F5EDE0] text-[#8C6D46] flex items-center justify-center mx-auto">
                    <Lock className="w-6 h-6" />
                  </div>
                  <h2 className="text-lg font-bold text-[#2C221E]">ล็อกการเข้าถึงระบบหลังบ้าน</h2>
                  <p className="text-xs text-[#7A685C]">
                    กรุณากรอกรหัสผ่านเพื่อเข้าใช้งานหน้าจัดการระบบหลังบ้าน (ค่าเริ่มต้น: 1234)
                  </p>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const expectedPass = shopInfo.adminPasscode || '1234';
                    if (adminPassInput === expectedPass) {
                      setIsAdminUnlocked(true);
                      setAdminPassInput('');
                      setAdminPassError('');
                      setToastMsg('ปลดล็อกระบบหลังบ้านสำเร็จ');
                    } else {
                      setAdminPassError('รหัสผ่านไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง');
                    }
                  }}
                  className="space-y-3"
                >
                  <input
                    type="password"
                    value={adminPassInput}
                    onChange={(e) => {
                      setAdminPassInput(e.target.value);
                      setAdminPassError('');
                    }}
                    placeholder="กรอกรหัสผ่านระบบหลังบ้าน"
                    className="w-full p-3 rounded-xl border border-[#DFD2BE] bg-white text-sm text-center tracking-widest"
                  />
                  {adminPassError && (
                    <p className="text-xs text-rose-700 font-semibold text-center">
                      {adminPassError}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-2xl bg-[#8C6D46] text-white text-sm font-bold hover:bg-[#755936]"
                  >
                    ปลดล็อกเข้าใช้งาน
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FFFDF9] p-4 rounded-3xl border border-[#EAE0D2] shadow-sm">
                  <div>
                    <h1 className="text-lg font-bold text-[#2C221E]">
                      ⚙️ จัดการระบบหลังบ้าน & รายงานสรุป
                    </h1>
                    <p className="text-xs text-[#7A685C]">
                      เลือกหมวดหมู่จากเมนูย่อยด้านซ้าย หรือเลือกจากตัวกรองด้านล่าง
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={adminSection}
                      onChange={(e) => setAdminSection(e.target.value)}
                      className="p-2 rounded-xl border border-[#DFD2BE] bg-white text-xs font-semibold text-[#2C221E]"
                    >
                      {adminSubMenus.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setIsAdminUnlocked(false)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5EDE0] text-[#5C462A] border border-[#DFD2BE] text-xs font-bold hover:bg-[#EADDCB]"
                    >
                      <Unlock className="w-3.5 h-3.5" />
                      <span>ล็อกหน้าจอระบบหลังบ้าน</span>
                    </button>
                  </div>
                </div>

                {/* Summary Filter by Day / Month / Year */}
                <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <h2 className="text-sm font-bold text-[#2C221E]">
                      📊 รายงานสรุปรายรับ - รายจ่ายย้อนหลัง
                    </h2>
                    <div className="flex items-center gap-2">
                      <select
                        value={adminFilterMode}
                        onChange={(e) => {
                          const mode = e.target.value;
                          setAdminFilterMode(mode);
                          if (mode === 'day') setAdminFilterValue(todayStr);
                          if (mode === 'month') setAdminFilterValue(todayStr.slice(0, 7));
                          if (mode === 'year') setAdminFilterValue(todayStr.slice(0, 4));
                        }}
                        className="p-2 rounded-xl border border-[#DFD2BE] bg-white"
                      >
                        <option value="day">รายวัน</option>
                        <option value="month">รายเดือน</option>
                        <option value="year">รายปี</option>
                        <option value="all">ทั้งหมด</option>
                      </select>
                      {adminFilterMode === 'day' && (
                        <input
                          type="date"
                          value={adminFilterValue}
                          onChange={(e) => setAdminFilterValue(e.target.value)}
                          className="p-2 rounded-xl border border-[#DFD2BE] bg-white"
                        />
                      )}
                      {adminFilterMode === 'month' && (
                        <input
                          type="month"
                          value={adminFilterValue}
                          onChange={(e) => setAdminFilterValue(e.target.value)}
                          className="p-2 rounded-xl border border-[#DFD2BE] bg-white"
                        />
                      )}
                      {adminFilterMode === 'year' && (
                        <input
                          type="number"
                          value={adminFilterValue}
                          onChange={(e) => setAdminFilterValue(e.target.value)}
                          className="p-2 rounded-xl border border-[#DFD2BE] bg-white w-24"
                        />
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#E6D9C5]">
                      <div className="text-[#6E5D53] font-semibold">รายรับรวมช่วงที่เลือก</div>
                      <div className="text-xl font-bold text-[#755936] mt-1">
                        ฿
                        {adminFilteredTransactions
                          .reduce((s, t) => s + Number(t.total || 0), 0)
                          .toLocaleString()}
                      </div>
                    </div>
                    <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-200">
                      <div className="text-rose-800 font-semibold">รายจ่ายรวมช่วงที่เลือก</div>
                      <div className="text-xl font-bold text-rose-700 mt-1">
                        ฿
                        {adminFilteredExpenses
                          .reduce((s, e) => s + Number(e.amount || 0), 0)
                          .toLocaleString()}
                      </div>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#F5EDE0] border border-[#DFD2BE]">
                      <div className="text-[#5C462A] font-semibold">กำไร / คงเหลือสุทธิ</div>
                      <div className="text-xl font-bold text-[#2C221E] mt-1">
                        ฿
                        {(
                          adminFilteredTransactions.reduce((s, t) => s + Number(t.total || 0), 0) -
                          adminFilteredExpenses.reduce((s, e) => s + Number(e.amount || 0), 0)
                        ).toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>

                {/* 1. Commission Report */}
                {(adminSection === 'all' || adminSection === 'commission') && (
                  <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE6D8] pb-3">
                      <div>
                        <h2 className="text-sm font-bold text-[#2C221E]">
                          💆‍♀️ รายงานสรุปค่ามือของพนักงานแต่ละคน (รายวัน / รายเดือน / รายปี)
                        </h2>
                        <p className="text-[11px] text-[#7A685C]">
                          คำนวณจากยอดให้บริการจริงและอัตราค่ามือของแต่ละโปรแกรม (% หรือ บาท)
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={staffFeeFilterMode}
                          onChange={(e) => {
                            const mode = e.target.value;
                            setStaffFeeFilterMode(mode);
                            if (mode === 'day') setStaffFeeFilterValue(todayStr);
                            if (mode === 'month') setStaffFeeFilterValue(todayStr.slice(0, 7));
                            if (mode === 'year') setStaffFeeFilterValue(todayStr.slice(0, 4));
                          }}
                          className="p-2 rounded-xl border border-[#DFD2BE] bg-white font-semibold"
                        >
                          <option value="day">รายวัน</option>
                          <option value="month">รายเดือน</option>
                          <option value="year">รายปี</option>
                          <option value="all">ทั้งหมด</option>
                        </select>

                        {staffFeeFilterMode === 'day' && (
                          <input
                            type="date"
                            value={staffFeeFilterValue}
                            onChange={(e) => setStaffFeeFilterValue(e.target.value)}
                            className="p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        )}
                        {staffFeeFilterMode === 'month' && (
                          <input
                            type="month"
                            value={staffFeeFilterValue}
                            onChange={(e) => setStaffFeeFilterValue(e.target.value)}
                            className="p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        )}
                        {staffFeeFilterMode === 'year' && (
                          <input
                            type="number"
                            min="2020"
                            max="2099"
                            value={staffFeeFilterValue}
                            onChange={(e) => setStaffFeeFilterValue(e.target.value)}
                            className="p-2 rounded-xl border border-[#DFD2BE] bg-white w-24"
                          />
                        )}

                        <div className="px-3 py-2 rounded-xl bg-[#F5EDE0] border border-[#E2D3BC] font-bold text-[#755936]">
                          รวมค่ามือทั้งหมด: ฿
                          {staffCommissionReport.grandTotalFee.toLocaleString(undefined, {
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 2
                          })}
                        </div>
                      </div>
                    </div>

                    <div className="overflow-x-auto border border-[#ECE1D0] rounded-2xl">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-[#F5EDE0] text-[#4A3720] font-bold border-b border-[#E6D9C5]">
                          <tr>
                            <th className="p-3">รหัสพนักงาน</th>
                            <th className="p-3">ชื่อเล่น / ชื่อ-นามสกุล</th>
                            <th className="p-3">ตำแหน่ง</th>
                            <th className="p-3 text-center">จำนวนบิล / รอบ</th>
                            <th className="p-3 text-right">ยอดค่าบริการรวม</th>
                            <th className="p-3 text-right">ค่ามือพนักงานรวม</th>
                            <th className="p-3 text-right">รายละเอียด</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EFE6D8] bg-white">
                          {staffCommissionReport.rows.map((row) => {
                            const isExpanded = !!expandedStaffReportIds[row.staff.id];
                            return (
                              <React.Fragment key={row.staff.id}>
                                <tr className="hover:bg-[#FAF7F2]">
                                  <td className="p-3 font-bold text-[#2C221E]">
                                    {row.staff.empCode || row.staff.id}
                                  </td>
                                  <td className="p-3 font-bold text-[#2C221E]">
                                    {row.staff.name}
                                    {row.staff.nickname ? ` (${row.staff.nickname})` : ''}
                                  </td>
                                  <td className="p-3 text-[#6E5D53]">{row.staff.role || '-'}</td>
                                  <td className="p-3 text-center font-semibold">
                                    {row.billCount} บิล ({row.totalSessions} รายการ)
                                  </td>
                                  <td className="p-3 text-right font-semibold">
                                    ฿{row.totalSales.toLocaleString()}
                                  </td>
                                  <td className="p-3 text-right font-extrabold text-sm text-[#755936]">
                                    ฿
                                    {row.totalFee.toLocaleString(undefined, {
                                      minimumFractionDigits: 0,
                                      maximumFractionDigits: 2
                                    })}
                                  </td>
                                  <td className="p-3 text-right">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedStaffReportIds((prev) => ({
                                          ...prev,
                                          [row.staff.id]: !prev[row.staff.id]
                                        }))
                                      }
                                      className="px-2.5 py-1 rounded-xl bg-[#FAF7F2] text-[#2C221E] border border-[#DFD2BE] font-semibold"
                                    >
                                      {isExpanded ? '▲ ซ่อนรายการ' : '▼ ดูรายการ'}
                                    </button>
                                  </td>
                                </tr>
                                {isExpanded && (
                                  <tr className="bg-[#FAF7F2]">
                                    <td colSpan={7} className="p-3 text-[11px] space-y-1">
                                      {row.details.length === 0 ? (
                                        <div className="text-[#8A796D] text-center py-2">
                                          ไม่มีรายการให้บริการในช่วงเวลาที่เลือก
                                        </div>
                                      ) : (
                                        row.details.map((d, idx) => (
                                          <div
                                            key={idx}
                                            className="flex flex-wrap items-center justify-between bg-white px-3 py-2 rounded-xl border border-[#ECE1D0]"
                                          >
                                            <span>
                                              {d.date} {d.time} • {d.txId} • {d.serviceName} x{d.qty} (
                                              {d.customerName})
                                            </span>
                                            <span className="font-bold text-[#755936]">
                                              +฿{d.earnedFee.toLocaleString()}
                                            </span>
                                          </div>
                                        ))
                                      )}
                                    </td>
                                  </tr>
                                )}
                              </React.Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* 1.2 Staff OT Recording & Dashboard (Placed right after Commission Report) */}
                {(adminSection === 'all' || adminSection === 'overtime') && (
                  <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE6D8] pb-3">
                      <div>
                        <h2 className="text-sm font-bold text-[#2C221E]">
                          ⏱️ บันทึกการทำโอทีพนักงาน & แดชบอร์ดสรุปภาพรวม OT
                        </h2>
                        <p className="text-[11px] text-[#7A685C]">
                          เชื่อมโยงฐานเงินเดือนข้อมูลรายชั่วโมงของพนักงาน คำนวณค่า OT อัตโนมัติ เพิ่ม/ลบ/แก้ไขได้
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[#2C221E]">ช่วงเวลาแดชบอร์ด:</span>
                        <select
                          value={otFilterMode}
                          onChange={(e) => {
                            const mode = e.target.value;
                            setOtFilterMode(mode);
                            if (mode === 'day') setOtFilterValue(todayStr);
                            if (mode === 'month') setOtFilterValue(todayStr.slice(0, 7));
                            if (mode === 'year') setOtFilterValue(todayStr.slice(0, 4));
                          }}
                          className="p-2 rounded-xl border border-[#DFD2BE] bg-white font-semibold"
                        >
                          <option value="day">รายวัน</option>
                          <option value="month">รายเดือน</option>
                          <option value="year">รายปี</option>
                          <option value="all">ทั้งหมด</option>
                        </select>

                        {otFilterMode === 'day' && (
                          <input
                            type="date"
                            value={otFilterValue}
                            onChange={(e) => setOtFilterValue(e.target.value)}
                            className="p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        )}
                        {otFilterMode === 'month' && (
                          <input
                            type="month"
                            value={otFilterValue}
                            onChange={(e) => setOtFilterValue(e.target.value)}
                            className="p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        )}
                        {otFilterMode === 'year' && (
                          <input
                            type="number"
                            min="2020"
                            max="2099"
                            value={otFilterValue}
                            onChange={(e) => setOtFilterValue(e.target.value)}
                            className="p-2 rounded-xl border border-[#DFD2BE] bg-white w-24"
                          />
                        )}
                      </div>
                    </div>

                    {/* OT Dashboard Overview Cards & Per-Staff Summary Table */}
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#E6D9C5]">
                          <div className="text-[#6E5D53] font-semibold">รายการทำ OT ทั้งหมด</div>
                          <div className="text-lg font-bold text-[#2C221E] mt-0.5">
                            {filteredStaffOvertimes.length} รายการ
                          </div>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#E6D9C5]">
                          <div className="text-[#6E5D53] font-semibold">รวมชั่วโมง OT ทั้งหมด</div>
                          <div className="text-lg font-bold text-[#5C462A] mt-0.5">
                            {staffOtDashboardSummary.grandTotalHours.toLocaleString()} ชั่วโมง
                          </div>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-[#F5EDE0] border border-[#DFD2BE]">
                          <div className="text-[#5C462A] font-semibold">รวมเป็นเงินค่า OT ทั้งหมด</div>
                          <div className="text-lg font-extrabold text-[#755936] mt-0.5">
                            ฿{staffOtDashboardSummary.grandTotalAmount.toLocaleString()}
                          </div>
                        </div>
                      </div>

                      <div className="font-bold text-[#4A3720]">
                        📊 แดชบอร์ดสรุปภาพรวม OT ของพนักงานแต่ละคน
                      </div>
                      <div className="overflow-x-auto border border-[#ECE1D0] rounded-2xl">
                        <table className="w-full text-left border-collapse">
                          <thead className="bg-[#F5EDE0] text-[#4A3720] font-bold border-b border-[#E6D9C5]">
                            <tr>
                              <th className="p-2.5">รหัส</th>
                              <th className="p-2.5">ชื่อพนักงาน</th>
                              <th className="p-2.5 text-right">ฐานค่าจ้าง/ชม.</th>
                              <th className="p-2.5 text-center">จำนวนครั้ง</th>
                              <th className="p-2.5 text-center">รวมชั่วโมง OT</th>
                              <th className="p-2.5 text-right">รวมเป็นเงิน OT</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EFE6D8] bg-white">
                            {staffOtDashboardSummary.perStaffRows.map((row) => (
                              <tr key={row.staff.id} className="hover:bg-[#FAF7F2]">
                                <td className="p-2.5 font-bold text-[#2C221E]">
                                  {row.staff.empCode || row.staff.id}
                                </td>
                                <td className="p-2.5 font-bold text-[#2C221E]">
                                  {row.staff.name}
                                  {row.staff.nickname ? ` (${row.staff.nickname})` : ''}
                                </td>
                                <td className="p-2.5 text-right text-[#6E5D53]">
                                  ฿{Number(row.hourlyRate || 0).toLocaleString()}/ชม.
                                </td>
                                <td className="p-2.5 text-center font-semibold">
                                  {row.count} ครั้ง
                                </td>
                                <td className="p-2.5 text-center font-bold text-[#5C462A]">
                                  {row.totalHours} ชม.
                                </td>
                                <td className="p-2.5 text-right font-extrabold text-[#755936]">
                                  ฿{row.totalAmount.toLocaleString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Add New OT Form */}
                    <form
                      onSubmit={handleAddStaffOt}
                      className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#ECE1D0] space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-bold text-[#2C221E]">
                          ➕ เพิ่มรายการบันทึกการทำโอทีพนักงาน
                        </div>
                        <div className="px-3 py-1 rounded-xl bg-[#F5EDE0] border border-[#DFD2BE] text-[11px] font-semibold text-[#5C462A]">
                          เวลาปัจจุบันอัตโนมัติ: {getTodayStr()} {getCurrentTimeStr()} น. • ฐานรายชั่วโมง ฿
                          {getStaffHourlyRate(otForm.staffId).toLocaleString()}/ชม.
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block font-semibold mb-1">
                            วันที่ทำรายการ (อัตโนมัติตามเวลาจริง)
                          </label>
                          <input
                            type="text"
                            readOnly
                            value={`${otForm.recordDate} ${otForm.recordTime} น.`}
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-[#F5EDE0]/70 text-[#5C462A] font-semibold cursor-not-allowed"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">วันที่ทำ OT *</label>
                          <input
                            type="date"
                            required
                            value={otForm.otDate}
                            onChange={(e) =>
                              setOtForm((prev) => ({ ...prev, otDate: e.target.value }))
                            }
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">ชื่อพนักงาน *</label>
                          <select
                            value={otForm.staffId}
                            onChange={(e) => {
                              const nextStaffId = e.target.value;
                              const nextRate = getStaffHourlyRate(nextStaffId);
                              setOtForm((prev) => ({
                                ...prev,
                                staffId: nextStaffId,
                                hourlyRate: nextRate,
                                totalAmount: calculateAutoOtAmount(nextStaffId, prev.otHours)
                              }));
                            }}
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          >
                            {staff.map((stf) => (
                              <option key={stf.id} value={stf.id}>
                                {stf.name} {stf.nickname ? `(${stf.nickname})` : ''} — ฿
                                {getStaffHourlyRate(stf.id)}/ชม.
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        <div>
                          <label className="block font-semibold mb-1">จำนวนชั่วโมง OT *</label>
                          <input
                            type="number"
                            min="0.5"
                            step="0.5"
                            required
                            value={otForm.otHours}
                            onChange={(e) => {
                              const nextHrs = e.target.value;
                              setOtForm((prev) => ({
                                ...prev,
                                otHours: nextHrs,
                                totalAmount: calculateAutoOtAmount(prev.staffId, nextHrs)
                              }));
                            }}
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">
                            รวมเป็นเงิน / ชั่วโมง (บาท){' '}
                            <span className="text-[10px] text-[#755936]">(คำนวณอัตโนมัติ)</span>
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={otForm.totalAmount}
                            onChange={(e) =>
                              setOtForm((prev) => ({ ...prev, totalAmount: e.target.value }))
                            }
                            className="w-full p-2 rounded-xl border border-[#C6AC84] bg-[#FFFDF9] font-bold text-[#755936]"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">ชื่อผู้ลงข้อมูล *</label>
                          <input
                            type="text"
                            required
                            placeholder="ระบุชื่อผู้ลงข้อมูล"
                            value={otForm.recordedBy}
                            onChange={(e) =>
                              setOtForm((prev) => ({ ...prev, recordedBy: e.target.value }))
                            }
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">หมายเหตุ</label>
                          <input
                            type="text"
                            placeholder="รายละเอียดเพิ่มเติม (ถ้ามี)"
                            value={otForm.note}
                            onChange={(e) =>
                              setOtForm((prev) => ({ ...prev, note: e.target.value }))
                            }
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-[#8C6D46] text-white font-bold hover:bg-[#755936]"
                        >
                          💾 บันทึกการทำโอทีพนักงาน
                        </button>
                      </div>
                    </form>

                    {/* Detailed OT Records Table */}
                    <div className="space-y-2">
                      <div className="font-bold text-[#4A3720]">
                        📋 รายการบันทึกการทำโอทีพนักงาน ({filteredStaffOvertimes.length} รายการ)
                      </div>
                      <div className="overflow-x-auto border border-[#ECE1D0] rounded-2xl">
                        <table className="w-full text-left border-collapse">
                          <thead className="bg-[#F5EDE0] text-[#4A3720] font-bold border-b border-[#E6D9C5]">
                            <tr>
                              <th className="p-2.5">วันที่ทำรายการ (เวลาจริง)</th>
                              <th className="p-2.5">วันที่ทำ OT</th>
                              <th className="p-2.5">ชื่อพนักงาน</th>
                              <th className="p-2.5 text-center">จำนวนชั่วโมง OT</th>
                              <th className="p-2.5 text-right">รวมเป็นเงิน / ชั่วโมง</th>
                              <th className="p-2.5">ชื่อผู้ลงข้อมูล</th>
                              <th className="p-2.5 text-right">จัดการ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EFE6D8] bg-white">
                            {filteredStaffOvertimes.length === 0 ? (
                              <tr>
                                <td colSpan={7} className="p-4 text-center text-[#8A796D]">
                                  ยังไม่มีรายการบันทึกการทำโอทีพนักงานในช่วงเวลาที่เลือก
                                </td>
                              </tr>
                            ) : (
                              filteredStaffOvertimes.map((ot) => (
                                <tr key={ot.id} className="hover:bg-[#FAF7F2]">
                                  <td className="p-2.5 text-[#6E5D53] whitespace-nowrap">
                                    {ot.recordDate} {ot.recordTime ? `(${ot.recordTime} น.)` : ''}
                                  </td>
                                  <td className="p-2.5 font-semibold text-[#2C221E] whitespace-nowrap">
                                    {ot.otDate}
                                  </td>
                                  <td className="p-2.5 font-bold text-[#2C221E] whitespace-nowrap">
                                    {ot.staffName}
                                  </td>
                                  <td className="p-2.5 text-center font-bold text-[#5C462A]">
                                    {Number(ot.otHours || 0)} ชม.
                                  </td>
                                  <td className="p-2.5 text-right font-extrabold text-[#755936] whitespace-nowrap">
                                    ฿{Number(ot.totalAmount || 0).toLocaleString()}{' '}
                                    <span className="text-[10px] font-normal text-[#7A685C]">
                                      (฿{Number(ot.hourlyRate || 0).toLocaleString()}/ชม.)
                                    </span>
                                  </td>
                                  <td className="p-2.5 text-[#4A3B32] whitespace-nowrap">
                                    {ot.recordedBy || '-'}
                                  </td>
                                  <td className="p-2.5 text-right whitespace-nowrap space-x-1">
                                    <button
                                      type="button"
                                      onClick={() => setEditingOtModal({ ...ot })}
                                      className="px-2 py-1 rounded-lg bg-[#F5EDE0] text-[#5C462A] border border-[#DFD2BE] font-semibold hover:bg-[#EADDCB]"
                                    >
                                      ✏️ แก้ไข
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setStaffOvertimes((prev) =>
                                          prev.filter((item) => item.id !== ot.id)
                                        );
                                        setToastMsg('ลบรายการทำโอทีพนักงานเรียบร้อยแล้ว');
                                      }}
                                      className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-semibold"
                                    >
                                      ลบ
                                    </button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* 1.5 Staff Leaves Recording & Dashboard */}
                {(adminSection === 'all' || adminSection === 'leaves') && (
                  <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE6D8] pb-3">
                      <div>
                        <h2 className="text-sm font-bold text-[#2C221E]">
                          🗓️ บันทึกวันหยุดพนักงาน & แดชบอร์ดสรุปวันหยุดแต่ละประเภท
                        </h2>
                        <p className="text-[11px] text-[#7A685C]">
                          บันทึกข้อมูลการหยุดงาน การมาสาย เงินที่หัก และดูสรุปแยกตามประเภทและพนักงานแต่ละคน
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[#2C221E]">ช่วงเวลาแดชบอร์ด:</span>
                        <select
                          value={leaveFilterMode}
                          onChange={(e) => {
                            const mode = e.target.value;
                            setLeaveFilterMode(mode);
                            if (mode === 'day') setLeaveFilterValue(todayStr);
                            if (mode === 'month') setLeaveFilterValue(todayStr.slice(0, 7));
                            if (mode === 'year') setLeaveFilterValue(todayStr.slice(0, 4));
                          }}
                          className="p-2 rounded-xl border border-[#DFD2BE] bg-white font-semibold"
                        >
                          <option value="day">รายวัน</option>
                          <option value="month">รายเดือน</option>
                          <option value="year">รายปี</option>
                          <option value="all">ทั้งหมด</option>
                        </select>

                        {leaveFilterMode === 'day' && (
                          <input
                            type="date"
                            value={leaveFilterValue}
                            onChange={(e) => setLeaveFilterValue(e.target.value)}
                            className="p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        )}
                        {leaveFilterMode === 'month' && (
                          <input
                            type="month"
                            value={leaveFilterValue}
                            onChange={(e) => setLeaveFilterValue(e.target.value)}
                            className="p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        )}
                        {leaveFilterMode === 'year' && (
                          <input
                            type="number"
                            min="2020"
                            max="2099"
                            value={leaveFilterValue}
                            onChange={(e) => setLeaveFilterValue(e.target.value)}
                            className="p-2 rounded-xl border border-[#DFD2BE] bg-white w-24"
                          />
                        )}
                      </div>
                    </div>

                    {/* Interactive Staff Leave Calendar Showing Staff Names (Moved to top) */}
                    <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#ECE1D0] space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-[#2C221E] text-sm">
                            📆 ปฏิทินวันหยุดพนักงาน ({leaveCalendarMonth})
                          </div>
                          <div className="text-[11px] text-[#7A685C]">
                            แสดงรายชื่อพนักงานที่หยุด / ลา / มาสายในแต่ละวัน (คลิกวันที่เพื่อดูหรือเพิ่มรายการ)
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => shiftLeaveCalendarMonth(-1)}
                            className="p-1.5 rounded-xl border border-[#DFD2BE] bg-white hover:bg-[#F5EDE0]"
                            title="เดือนก่อนหน้า"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setLeaveCalendarMonth(todayStr.slice(0, 7));
                              setSelectedLeaveCalDate(todayStr);
                            }}
                            className="px-3 py-1.5 rounded-xl bg-[#F5EDE0] text-[#5C462A] border border-[#DFD2BE] font-semibold hover:bg-[#EADDCB]"
                          >
                            เดือนปัจจุบัน
                          </button>
                          <button
                            type="button"
                            onClick={() => shiftLeaveCalendarMonth(1)}
                            className="p-1.5 rounded-xl border border-[#DFD2BE] bg-white hover:bg-[#F5EDE0]"
                            title="เดือนถัดไป"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-[#7A685C]">
                        <div>อา.</div>
                        <div>จ.</div>
                        <div>อ.</div>
                        <div>พ.</div>
                        <div>พฤ.</div>
                        <div>ศ.</div>
                        <div>ส.</div>
                      </div>

                      <div className="grid grid-cols-7 gap-1.5">
                        {leaveCalendarDays.map((cell, idx) => {
                          if (!cell) {
                            return (
                              <div
                                key={`lv-empty-${idx}`}
                                className="min-h-[82px] rounded-xl bg-white/50 border border-transparent"
                              />
                            );
                          }
                          const isSelected = cell.dateStr === selectedLeaveCalDate;
                          const isToday = cell.dateStr === todayStr;
                          return (
                            <div
                              key={cell.dateStr}
                              onClick={() => {
                                setSelectedLeaveCalDate(cell.dateStr);
                                setLeaveForm((prev) => ({ ...prev, leaveDate: cell.dateStr }));
                              }}
                              className={`min-h-[82px] p-1.5 rounded-xl border text-left flex flex-col justify-between cursor-pointer transition ${
                                isSelected
                                  ? 'bg-[#F5EDE0] border-[#8C6D46] ring-1 ring-[#8C6D46]'
                                  : isToday
                                  ? 'bg-[#FFFDF9] border-[#B59461]'
                                  : 'bg-white border-[#ECE1D0] hover:border-[#B59461]'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span
                                  className={`text-[11px] font-bold ${
                                    isToday
                                      ? 'px-1.5 py-0.5 rounded-md bg-[#8C6D46] text-white'
                                      : 'text-[#2C221E]'
                                  }`}
                                >
                                  {cell.day}
                                </span>
                                {cell.records.length > 0 && (
                                  <span className="text-[10px] font-bold text-[#755936]">
                                    {cell.records.length} คน
                                  </span>
                                )}
                              </div>

                              <div className="mt-1 space-y-0.5 overflow-y-auto max-h-[54px]">
                                {cell.records.map((rec) => {
                                  const stfRef = staff.find((s) => s.id === rec.staffId);
                                  const shortName = stfRef?.nickname
                                    ? `${stfRef.nickname} (${rec.staffName.replace(/^คุณ/, '').split(' ')[0]})`
                                    : rec.staffName;
                                  const badgeColor =
                                    rec.leaveType === 'ขาดงาน'
                                      ? 'bg-rose-100 text-rose-800 border-rose-200'
                                      : rec.leaveType === 'มาสาย'
                                      ? 'bg-amber-100 text-amber-800 border-amber-200'
                                      : 'bg-[#EFE5D5] text-[#4A3720] border-[#DFD2BE]';
                                  return (
                                    <div
                                      key={rec.id}
                                      title={`${rec.staffName} • ${rec.leaveType}`}
                                      className={`px-1.5 py-0.5 rounded-md border text-[10px] font-semibold truncate ${badgeColor}`}
                                    >
                                      • {shortName} ({rec.leaveType})
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Selected Calendar Date Detail Strip */}
                      <div className="p-3 rounded-xl bg-white border border-[#ECE1D0] flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-1">
                          <div className="font-bold text-[#2C221E]">
                            📌 รายชื่อพนักงานที่หยุด/ลา วันที่ {selectedLeaveCalDate}:
                          </div>
                          {staffLeaves.filter(
                            (lv) => (lv.leaveDate || lv.recordDate) === selectedLeaveCalDate
                          ).length === 0 ? (
                            <div className="text-[11px] text-[#8A796D]">
                              ไม่มีพนักงานหยุดงานในวันที่เลือก (พนักงานปฏิบัติงานครบทุกคน)
                            </div>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {staffLeaves
                                .filter(
                                  (lv) => (lv.leaveDate || lv.recordDate) === selectedLeaveCalDate
                                )
                                .map((lv) => (
                                  <span
                                    key={lv.id}
                                    className="px-2.5 py-1 rounded-xl bg-[#F5EDE0] border border-[#DFD2BE] text-[11px] font-semibold text-[#4A3720]"
                                  >
                                    👤 {lv.staffName} — {lv.leaveType}
                                    {lv.note ? ` (${lv.note})` : ''}
                                  </span>
                                ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Per-Staff Leave Breakdown Table */}
                    <div className="space-y-2">
                      <div className="font-bold text-[#4A3720]">
                        👥 แดชบอร์ดสรุปวันหยุดแต่ละประเภท แยกตามพนักงานแต่ละคน
                      </div>
                      <div className="overflow-x-auto border border-[#ECE1D0] rounded-2xl">
                        <table className="w-full text-left border-collapse">
                          <thead className="bg-[#F5EDE0] text-[#4A3720] font-bold border-b border-[#E6D9C5]">
                            <tr>
                              <th className="p-2.5">รหัส</th>
                              <th className="p-2.5">ชื่อพนักงาน</th>
                              <th className="p-2.5 text-center">หยุดประจำสัปดาห์</th>
                              <th className="p-2.5 text-center">ลากิจ</th>
                              <th className="p-2.5 text-center">ลาป่วย</th>
                              <th className="p-2.5 text-center">ลาพักร้อน</th>
                              <th className="p-2.5 text-center">มาสาย (ครั้ง/ชม.)</th>
                              <th className="p-2.5 text-center">ขาดงาน</th>
                              <th className="p-2.5 text-center">รวมวันหยุดทั้งหมด</th>
                              <th className="p-2.5 text-right">จำนวนเงินที่หัก</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EFE6D8] bg-white">
                            {staffLeaveDashboardSummary.perStaffRows.map((row) => (
                              <tr key={row.staff.id} className="hover:bg-[#FAF7F2]">
                                <td className="p-2.5 font-bold text-[#2C221E]">
                                  {row.staff.empCode || row.staff.id}
                                </td>
                                <td className="p-2.5 font-bold text-[#2C221E]">
                                  {row.staff.name}
                                  {row.staff.nickname ? ` (${row.staff.nickname})` : ''}
                                </td>
                                <td className="p-2.5 text-center">
                                  {row.typeCounts['วันหยุดประจำสัปดาห์'] || 0}
                                </td>
                                <td className="p-2.5 text-center">
                                  {row.typeCounts['ลากิจ'] || 0}
                                </td>
                                <td className="p-2.5 text-center">
                                  {row.typeCounts['ลาป่วย'] || 0}
                                </td>
                                <td className="p-2.5 text-center">
                                  {row.typeCounts['ลาพักร้อน'] || 0}
                                </td>
                                <td className="p-2.5 text-center text-amber-800 font-semibold">
                                  {row.typeCounts['มาสาย'] || 0} ครั้ง ({row.totalLateHours} ชม.)
                                </td>
                                <td className="p-2.5 text-center text-rose-700 font-semibold">
                                  {row.typeCounts['ขาดงาน'] || 0}
                                </td>
                                <td className="p-2.5 text-center font-extrabold text-[#755936]">
                                  {row.totalDays} วัน
                                </td>
                                <td className="p-2.5 text-right font-extrabold text-rose-700">
                                  ฿{row.totalDeducted.toLocaleString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Add New Leave Record Form */}
                    <form
                      onSubmit={handleAddStaffLeave}
                      className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#ECE1D0] space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-bold text-[#2C221E]">
                          ➕ บันทึกรายการวันหยุด / มาสายพนักงานใหม่
                        </div>
                        {selectedLeaveStaff && (
                          <div className="px-3 py-1 rounded-xl bg-[#F5EDE0] border border-[#DFD2BE] text-[11px] font-semibold text-[#5C462A]">
                            ฐานค่าจ้าง {selectedLeaveStaff.name}: เงินเดือน ฿
                            {Number(selectedLeaveStaff.salary || 0).toLocaleString()} • รายวัน ฿
                            {(Number(selectedLeaveStaff.dailyRate) > 0
                              ? Number(selectedLeaveStaff.dailyRate)
                              : Number((Number(selectedLeaveStaff.salary || 0) / 30).toFixed(2))
                            ).toLocaleString()}{' '}
                            • รายชั่วโมง ฿
                            {(Number(selectedLeaveStaff.hourlyRate) > 0
                              ? Number(selectedLeaveStaff.hourlyRate)
                              : Number(
                                  (
                                    (Number(selectedLeaveStaff.dailyRate) > 0
                                      ? Number(selectedLeaveStaff.dailyRate)
                                      : Number(selectedLeaveStaff.salary || 0) / 30) / 8
                                  ).toFixed(2)
                                )
                            ).toLocaleString()}
                          </div>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        <div>
                          <label className="block font-semibold mb-1">วันที่ทำรายการ</label>
                          <input
                            type="date"
                            required
                            value={leaveForm.recordDate}
                            onChange={(e) =>
                              setLeaveForm((prev) => ({ ...prev, recordDate: e.target.value }))
                            }
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">ชื่อพนักงาน *</label>
                          <select
                            value={leaveForm.staffId}
                            onChange={(e) => {
                              const nextStaffId = e.target.value;
                              setLeaveForm((prev) => {
                                const autoAmt = calculateAutoLeaveDeduction(
                                  nextStaffId,
                                  prev.leaveType,
                                  prev.leaveDays,
                                  prev.lateHours
                                );
                                return {
                                  ...prev,
                                  staffId: nextStaffId,
                                  deductedAmount: autoAmt
                                };
                              });
                            }}
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          >
                            {staff.map((stf) => (
                              <option key={stf.id} value={stf.id}>
                                {stf.name} {stf.nickname ? `(${stf.nickname})` : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">ประเภทการหยุดงาน *</label>
                          <select
                            value={leaveForm.leaveType}
                            onChange={(e) => {
                              const nextType = e.target.value;
                              setLeaveForm((prev) => {
                                const nextDays = nextType === 'มาสาย' ? 0 : prev.leaveDays || 1;
                                const nextLateHours =
                                  nextType === 'มาสาย' ? prev.lateHours || 1 : 0;
                                const autoAmt = calculateAutoLeaveDeduction(
                                  prev.staffId,
                                  nextType,
                                  nextDays,
                                  nextLateHours
                                );
                                return {
                                  ...prev,
                                  leaveType: nextType,
                                  leaveDays: nextDays,
                                  lateHours: nextLateHours,
                                  deductedAmount: autoAmt
                                };
                              });
                            }}
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          >
                            {LEAVE_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">วันที่หยุด *</label>
                          <input
                            type="date"
                            required
                            value={leaveForm.leaveDate}
                            onChange={(e) =>
                              setLeaveForm((prev) => ({ ...prev, leaveDate: e.target.value }))
                            }
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                        <div>
                          <label className="block font-semibold mb-1">เวลามาสาย (ชั่วโมง)</label>
                          <input
                            type="number"
                            min="0"
                            step="0.5"
                            value={leaveForm.lateHours}
                            onChange={(e) => {
                              const nextLateHours = e.target.value;
                              setLeaveForm((prev) => {
                                const autoAmt = calculateAutoLeaveDeduction(
                                  prev.staffId,
                                  prev.leaveType,
                                  prev.leaveDays,
                                  nextLateHours
                                );
                                return {
                                  ...prev,
                                  lateHours: nextLateHours,
                                  deductedAmount: autoAmt
                                };
                              });
                            }}
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">
                            จำนวนเงินที่หัก (บาท){' '}
                            <span className="text-[10px] text-[#755936]">(คำนวณอัตโนมัติ)</span>
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={leaveForm.deductedAmount}
                            onChange={(e) =>
                              setLeaveForm((prev) => ({
                                ...prev,
                                deductedAmount: e.target.value
                              }))
                            }
                            className="w-full p-2 rounded-xl border border-[#C6AC84] bg-[#FFFDF9] font-bold text-rose-700"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">
                            รวมวันหยุดทั้งหมด (วัน)
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.5"
                            value={leaveForm.leaveDays}
                            onChange={(e) => {
                              const nextDays = e.target.value;
                              setLeaveForm((prev) => {
                                const autoAmt = calculateAutoLeaveDeduction(
                                  prev.staffId,
                                  prev.leaveType,
                                  nextDays,
                                  prev.lateHours
                                );
                                return {
                                  ...prev,
                                  leaveDays: nextDays,
                                  deductedAmount: autoAmt
                                };
                              });
                            }}
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">ชื่อผู้ลงข้อมูล *</label>
                          <input
                            type="text"
                            required
                            placeholder="ระบุชื่อผู้ลงข้อมูล"
                            value={leaveForm.recordedBy}
                            onChange={(e) =>
                              setLeaveForm((prev) => ({ ...prev, recordedBy: e.target.value }))
                            }
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">หมายเหตุ</label>
                          <input
                            type="text"
                            placeholder="เหตุผล / รายละเอียดเพิ่มเติม"
                            value={leaveForm.note}
                            onChange={(e) =>
                              setLeaveForm((prev) => ({ ...prev, note: e.target.value }))
                            }
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-[#8C6D46] text-white font-bold hover:bg-[#755936]"
                        >
                          💾 บันทึกข้อมูลวันหยุดพนักงาน
                        </button>
                      </div>
                    </form>

                    {/* 2. Detailed Leave Records Table with Edit, Save Image, Export PDF */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-bold text-[#4A3720]">
                          📋 รายการบันทึกวันหยุดพนักงาน ({filteredStaffLeaves.length} รายการ)
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveStaffLeavesAsImage(filteredStaffLeaves)}
                            className="px-3 py-1.5 rounded-xl bg-[#5C462A] text-white font-semibold hover:bg-[#493720]"
                          >
                            🖼️ เซฟไฟล์ภาพ
                          </button>
                          <button
                            type="button"
                            onClick={() => setLeavePdfPreviewModal(true)}
                            className="px-3 py-1.5 rounded-xl bg-[#8C6D46] text-white font-semibold hover:bg-[#755936]"
                          >
                            📄 ส่งออก PDF
                          </button>
                        </div>
                      </div>
                      <div className="overflow-x-auto border border-[#ECE1D0] rounded-2xl">
                        <table className="w-full text-left border-collapse">
                          <thead className="bg-[#F5EDE0] text-[#4A3720] font-bold border-b border-[#E6D9C5]">
                            <tr>
                              <th className="p-2.5">วันที่ทำรายการ</th>
                              <th className="p-2.5">ชื่อพนักงาน</th>
                              <th className="p-2.5">ประเภทการหยุดงาน</th>
                              <th className="p-2.5">วันที่หยุด</th>
                              <th className="p-2.5 text-center">เวลามาสาย (ชม.)</th>
                              <th className="p-2.5 text-right">จำนวนเงินที่หัก</th>
                              <th className="p-2.5 text-center">รวมวันหยุดทั้งหมด</th>
                              <th className="p-2.5">หมายเหตุ</th>
                              <th className="p-2.5">ชื่อผู้ลงข้อมูล</th>
                              <th className="p-2.5 text-right">จัดการ</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EFE6D8] bg-white">
                            {filteredStaffLeaves.length === 0 ? (
                              <tr>
                                <td colSpan={10} className="p-4 text-center text-[#8A796D]">
                                  ยังไม่มีรายการบันทึกวันหยุดพนักงานในช่วงเวลาที่เลือก
                                </td>
                              </tr>
                            ) : (
                              filteredStaffLeaves.map((lv) => (
                                <tr key={lv.id} className="hover:bg-[#FAF7F2]">
                                  <td className="p-2.5 text-[#6E5D53] whitespace-nowrap">
                                    {lv.recordDate}
                                  </td>
                                  <td className="p-2.5 font-bold text-[#2C221E] whitespace-nowrap">
                                    {lv.staffName}
                                  </td>
                                  <td className="p-2.5 whitespace-nowrap">
                                    <span className="px-2 py-0.5 rounded-full bg-[#EFE5D5] text-[#5C462A] font-semibold">
                                      {lv.leaveType}
                                    </span>
                                  </td>
                                  <td className="p-2.5 font-semibold text-[#2C221E] whitespace-nowrap">
                                    {lv.leaveDate}
                                  </td>
                                  <td className="p-2.5 text-center">
                                    {Number(lv.lateHours || 0) > 0 ? `${lv.lateHours} ชม.` : '-'}
                                  </td>
                                  <td className="p-2.5 text-right font-semibold text-rose-700">
                                    {Number(lv.deductedAmount || 0) > 0
                                      ? `฿${Number(lv.deductedAmount).toLocaleString()}`
                                      : '-'}
                                  </td>
                                  <td className="p-2.5 text-center font-bold text-[#755936]">
                                    {Number(lv.leaveDays || 0)} วัน
                                  </td>
                                  <td className="p-2.5 text-[#6E5D53] max-w-[160px] truncate">
                                    {lv.note || '-'}
                                  </td>
                                  <td className="p-2.5 text-[#4A3B32] whitespace-nowrap">
                                    {lv.recordedBy || '-'}
                                  </td>
                                  <td className="p-2.5 text-right whitespace-nowrap space-x-1">
                                    <button
                                      type="button"
                                      onClick={() => setEditingLeaveModal({ ...lv })}
                                      className="px-2 py-1 rounded-lg bg-[#F5EDE0] text-[#5C462A] border border-[#DFD2BE] font-semibold hover:bg-[#EADDCB]"
                                    >
                                      ✏️ แก้ไข
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setStaffLeaves((prev) =>
                                          prev.filter((item) => item.id !== lv.id)
                                        );
                                        setToastMsg('ลบรายการวันหยุดพนักงานเรียบร้อยแล้ว');
                                      }}
                                      className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-semibold"
                                    >
                                      ลบ
                                    </button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. Shop Info, Passcode & Backup */}
                {(adminSection === 'all' || adminSection === 'shop') && (
                  <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-4 text-xs">
                    <h2 className="text-sm font-bold text-[#2C221E]">
                      🏪 ข้อมูลร้าน รหัสผ่านหลังบ้าน & การสำรองข้อมูล
                    </h2>

                    <div className="space-y-1.5 p-3 rounded-2xl bg-[#FAF7F2] border border-[#ECE1D0]">
                      <label className="block font-bold text-[#2C221E]">🖼️ รูปภาพโลโก้ร้าน</label>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          readSingleImageFile(e.target.files?.[0], (imgData) => {
                            setShopInfo((prev) => ({ ...prev, logoImage: imgData }));
                            setToastMsg('อัปโหลดโลโก้ร้านเรียบร้อยแล้ว');
                          });
                          e.target.value = '';
                        }}
                        className="block w-full text-xs text-[#6E5D53]"
                      />
                      {shopInfo.logoImage && (
                        <div className="flex items-center gap-3 pt-1">
                          <img
                            src={shopInfo.logoImage}
                            alt="โลโก้ร้าน"
                            className="h-14 w-14 object-contain rounded-xl border border-[#DFD2BE] bg-white p-1"
                          />
                          <button
                            type="button"
                            onClick={() => setShopInfo((prev) => ({ ...prev, logoImage: '' }))}
                            className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-semibold"
                          >
                            ลบรูปโลโก้
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="block font-semibold mb-1">ชื่อร้านสปา</label>
                        <input
                          type="text"
                          value={shopInfo.name}
                          onChange={(e) =>
                            setShopInfo((prev) => ({ ...prev, name: e.target.value }))
                          }
                          className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">สาขา</label>
                        <input
                          type="text"
                          value={shopInfo.branch}
                          onChange={(e) =>
                            setShopInfo((prev) => ({ ...prev, branch: e.target.value }))
                          }
                          className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold mb-1">เบอร์โทรร้าน</label>
                        <input
                          type="text"
                          value={shopInfo.phone}
                          onChange={(e) =>
                            setShopInfo((prev) => ({ ...prev, phone: e.target.value }))
                          }
                          className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#EFE6D8]">
                      <div className="space-y-2">
                        <label className="block font-bold text-[#5C462A]">
                          🔑 เปลี่ยนรหัสผ่านหน้าจัดการระบบหลังบ้าน
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="password"
                            value={newAdminPasscode}
                            onChange={(e) => setNewAdminPasscode(e.target.value)}
                            placeholder="ตั้งรหัสผ่านใหม่..."
                            className="flex-1 p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (!newAdminPasscode.trim()) {
                                setToastMsg('กรุณากรอกรหัสผ่านใหม่');
                                return;
                              }
                              setShopInfo((prev) => ({
                                ...prev,
                                adminPasscode: newAdminPasscode.trim()
                              }));
                              setNewAdminPasscode('');
                              setToastMsg('เปลี่ยนรหัสผ่านหลังบ้านเรียบร้อยแล้ว');
                            }}
                            className="px-4 py-2 rounded-xl bg-[#8C6D46] text-white font-bold hover:bg-[#755936]"
                          >
                            บันทึกรหัสผ่าน
                          </button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="block font-bold text-[#5C462A]">
                          💾 สำรองข้อมูล (.json) & Google Sheets URL
                        </label>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={handleExportJson}
                            className="px-3 py-2 rounded-xl bg-[#8C6D46] text-white font-bold hover:bg-[#755936]"
                          >
                            ส่งออกไฟล์สำรอง
                          </button>
                          <label className="px-3 py-2 rounded-xl bg-[#FAF7F2] text-[#2C221E] border border-[#DFD2BE] font-bold cursor-pointer hover:bg-[#F5EDE0]">
                            นำเข้าไฟล์สำรอง
                            <input
                              type="file"
                              accept="application/json"
                              onChange={handleImportJson}
                              className="hidden"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={handleSyncGoogleSheets}
                            className="px-3 py-2 rounded-xl bg-[#5C462A] text-white font-bold hover:bg-[#493720]"
                          >
                            ซิงค์ Google Sheets
                          </button> 
<button
  type="button"
  onClick={() => handlePullFromGoogleSheets(false)}
  className="px-3 py-2 rounded-xl bg-emerald-700 text-white font-bold hover:bg-emerald-800"
>
  ดึงข้อมูลจาก Sheets
</button>


                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#5C462A]">
                          <span className="px-2.5 py-1 rounded-lg bg-[#F5EDE0] border border-[#DFD2BE] font-semibold">
                            {!(shopInfo.googleSheetUrl || '').trim()
                              ? '⏸️ Auto-Sync ปิดอยู่ (กรุณาใส่ URL)'
                              : autoSyncStatus === 'syncing'
                              ? '🔄 กำลังซิงค์อัตโนมัติ...'
                              : autoSyncStatus === 'synced'
                              ? `✅ ซิงค์อัตโนมัติแล้ว (${lastAutoSyncAt})`
                              : autoSyncStatus === 'error'
                              ? '⚠️ ซิงค์อัตโนมัติขัดข้อง'
                              : '🟢 เปิดซิงค์อัตโนมัติเมื่อมีการคีย์ข้อมูล'}
                          </span>
                        </div>
                        <input
                          type="text"
                          value={shopInfo.googleSheetUrl || ''}
                          onChange={(e) =>
                            setShopInfo((prev) => ({ ...prev, googleSheetUrl: e.target.value }))
                          }
                          placeholder="วาง URL ของ Google Apps Script Web App (ถ้ามี)"
                          className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* 2.5 Receipt Settings (Logo, Header Text, Footer Text) */}
                {(adminSection === 'all' || adminSection === 'receipt') && (
                  <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE6D8] pb-3">
                      <div>
                        <h2 className="text-sm font-bold text-[#2C221E]">
                          🧾 ตั้งค่าใบเสร็จ (โลโก้ / ส่วนหัวกระดาษ / ส่วนท้ายกระดาษ)
                        </h2>
                        <p className="text-[11px] text-[#7A685C]">
                          ปรับแต่งรูปโลโก้และข้อความที่จะแสดงบนใบเสร็จรับเงินของร้าน (บันทึกอัตโนมัติ)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setToastMsg('บันทึกการตั้งค่าใบเสร็จเรียบร้อยแล้ว')}
                        className="px-3.5 py-2 rounded-xl bg-[#8C6D46] text-white font-bold hover:bg-[#755936]"
                      >
                        💾 บันทึกการตั้งค่าใบเสร็จ
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {/* Left: Editable Fields */}
                      <div className="space-y-3">
                        <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#ECE1D0] space-y-2">
                          <label className="block font-bold text-[#2C221E]">
                            🖼️ โลโก้ใบเสร็จ (เพิ่มไฟล์ภาพได้)
                          </label>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              readSingleImageFile(e.target.files?.[0], (imgData) => {
                                setShopInfo((prev) => ({ ...prev, receiptLogo: imgData }));
                                setToastMsg('อัปโหลดโลโก้ใบเสร็จเรียบร้อยแล้ว');
                              });
                              e.target.value = '';
                            }}
                            className="block w-full text-xs text-[#6E5D53] file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:bg-[#F5EDE0] file:text-[#5C462A] file:font-semibold hover:file:bg-[#EADDCB]"
                          />
                          {(shopInfo.receiptLogo || shopInfo.logoImage) && (
                            <div className="flex items-center gap-3 pt-1">
                              <img
                                src={shopInfo.receiptLogo || shopInfo.logoImage}
                                alt="โลโก้ใบเสร็จ"
                                className="h-14 w-auto max-w-[140px] object-contain rounded-xl border border-[#DFD2BE] bg-white p-1"
                              />
                              {shopInfo.receiptLogo && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setShopInfo((prev) => ({ ...prev, receiptLogo: '' }))
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-semibold"
                                >
                                  ลบรูปโลโก้ใบเสร็จ
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        <div>
                          <label className="block font-bold text-[#2C221E] mb-1">
                            📝 ส่วนหัวกระดาษ (ข้อความบนใบเสร็จ)
                          </label>
                          <textarea
                            rows={3}
                            value={shopInfo.receiptHeader ?? ''}
                            onChange={(e) =>
                              setShopInfo((prev) => ({
                                ...prev,
                                receiptHeader: e.target.value
                              }))
                            }
                            placeholder="กรอกข้อความส่วนหัวใบเสร็จ เช่น ชื่อหัวบิล เลขประจำตัวผู้เสียภาษี หรือคำต้อนรับ..."
                            className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-[#2C221E] mb-1">
                            📝 ส่วนท้ายกระดาษ (ข้อความท้ายใบเสร็จ)
                          </label>
                          <textarea
                            rows={3}
                            value={shopInfo.receiptFooter ?? ''}
                            onChange={(e) =>
                              setShopInfo((prev) => ({
                                ...prev,
                                receiptFooter: e.target.value
                              }))
                            }
                            placeholder="กรอกข้อความส่วนท้ายใบเสร็จ เช่น คำขอบคุณ เงื่อนไขการใช้บริการ หรือช่องทางติดต่อ..."
                            className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        </div>

                        {/* รูปแบบภาษี: อัตราภาษี & ชนิด */}
                        <div className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#ECE1D0] space-y-2.5">
                          <div className="font-bold text-[#2C221E]">🧾 รูปแบบภาษี</div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block font-semibold text-[#4A3B32] mb-1">
                                อัตราภาษี (%)
                              </label>
                              <input
                                type="number"
                                min="0"
                                max="100"
                                step="any"
                                value={shopInfo.taxRate ?? 7}
                                onChange={(e) =>
                                  setShopInfo((prev) => ({
                                    ...prev,
                                    taxRate: e.target.value === '' ? '' : Number(e.target.value)
                                  }))
                                }
                                placeholder="เช่น 7"
                                className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white font-semibold"
                              />
                            </div>
                            <div>
                              <label className="block font-semibold text-[#4A3B32] mb-1">
                                ชนิด
                              </label>
                              <select
                                value={shopInfo.taxType || 'inclusive'}
                                onChange={(e) =>
                                  setShopInfo((prev) => ({
                                    ...prev,
                                    taxType: e.target.value
                                  }))
                                }
                                className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white font-semibold text-[#2C221E]"
                              >
                                <option value="inclusive">รวมอยู่ในราคา</option>
                                <option value="exclusive">บวกเพิ่มในราคา</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Right: Live Receipt Preview */}
                      <div className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#ECE1D0] flex flex-col justify-center">
                        <div className="text-[11px] font-bold text-[#7A685C] mb-2 text-center">
                          ตัวอย่างการแสดงผลบนใบเสร็จจริง
                        </div>
                        <div className="max-w-xs w-full mx-auto bg-white p-4 rounded-2xl border border-[#DFD2BE] shadow-sm space-y-2.5 text-center">
                          {(shopInfo.receiptLogo || shopInfo.logoImage) && (
                            <img
                              src={shopInfo.receiptLogo || shopInfo.logoImage}
                              alt="โลโก้ใบเสร็จ"
                              className="h-12 w-auto mx-auto object-contain"
                            />
                          )}
                          <div className="font-bold text-sm text-[#2C221E]">{shopInfo.name}</div>
                          {shopInfo.receiptHeader && (
                            <div className="text-[11px] text-[#5C4C42] whitespace-pre-line">
                              {shopInfo.receiptHeader}
                            </div>
                          )}
                          {(() => {
                            const sampleBase = 1200;
                            const previewRate = Math.max(0, Number(shopInfo.taxRate ?? 0));
                            const previewType = shopInfo.taxType || 'inclusive';
                            const previewTax =
                              previewRate > 0
                                ? previewType === 'exclusive'
                                  ? Number(((sampleBase * previewRate) / 100).toFixed(2))
                                  : Number(
                                      ((sampleBase * previewRate) / (100 + previewRate)).toFixed(2)
                                    )
                                : 0;
                            const previewTotal =
                              previewType === 'exclusive' ? sampleBase + previewTax : sampleBase;
                            return (
                              <div className="border-t border-b border-dashed border-[#DFD2BE] py-2 text-left text-[11px] space-y-1 text-[#4A3B32]">
                                <div className="flex justify-between">
                                  <span>นวดอโรมาออยล์ (90 นาที) x1</span>
                                  <span>฿{sampleBase.toLocaleString()}</span>
                                </div>
                                {previewRate > 0 && (
                                  <div className="flex justify-between text-[#7A685C]">
                                    <span>
                                      ภาษี {previewRate}% (
                                      {previewType === 'exclusive'
                                        ? 'บวกเพิ่มในราคา'
                                        : 'รวมอยู่ในราคา'}
                                      )
                                    </span>
                                    <span>฿{previewTax.toLocaleString()}</span>
                                  </div>
                                )}
                                <div className="flex justify-between font-bold text-[#2C221E] pt-0.5">
                                  <span>ยอดชำระสุทธิ</span>
                                  <span>฿{previewTotal.toLocaleString()}</span>
                                </div>
                              </div>
                            );
                          })()}
                          {shopInfo.receiptFooter && (
                            <div className="text-[11px] text-[#7A685C] whitespace-pre-line pt-1">
                              {shopInfo.receiptFooter}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. Services Management */}
                {(adminSection === 'all' || adminSection === 'services') && (
                  <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-3 text-xs">
                    <h2 className="text-sm font-bold text-[#2C221E]">💆‍♂️ จัดการรายการบริการ & คอร์ส</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="ชื่อบริการใหม่ *"
                        value={newServiceForm.name}
                        onChange={(e) =>
                          setNewServiceForm((prev) => ({ ...prev, name: e.target.value }))
                        }
                        className="sm:col-span-2 p-2 rounded-xl border border-[#DFD2BE] bg-white"
                      />
                      <input
                        type="number"
                        min="0"
                        placeholder="ราคา (บาท)"
                        value={newServiceForm.price}
                        onChange={(e) =>
                          setNewServiceForm((prev) => ({ ...prev, price: e.target.value }))
                        }
                        className="p-2 rounded-xl border border-[#DFD2BE] bg-white"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block font-semibold mb-1">ค่ามือนวดแต่ละโปรแกรม</label>
                        <div className="flex gap-1.5">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={newServiceForm.therapistFee}
                            onChange={(e) =>
                              setNewServiceForm((prev) => ({
                                ...prev,
                                therapistFee: e.target.value
                              }))
                            }
                            className="flex-1 p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                          <select
                            value={newServiceForm.therapistFeeUnit}
                            onChange={(e) =>
                              setNewServiceForm((prev) => ({
                                ...prev,
                                therapistFeeUnit: e.target.value
                              }))
                            }
                            className="p-2 rounded-xl border border-[#DFD2BE] bg-white font-semibold"
                          >
                            <option value="percent">เปอร์เซ็น (%)</option>
                            <option value="baht">บาท (฿)</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block font-semibold mb-1">แนบรูปภาพรายการบริการ</label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            readSingleImageFile(e.target.files?.[0], (imgData) =>
                              setNewServiceForm((prev) => ({ ...prev, image: imgData }))
                            );
                            e.target.value = '';
                          }}
                          className="block w-full text-[11px] text-[#6E5D53]"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (!newServiceForm.name.trim()) {
                          setToastMsg('กรุณาระบุชื่อบริการ');
                          return;
                        }
                        setServices((prev) => [
                          ...prev,
                          {
                            id: 'SRV-' + Date.now(),
                            name: newServiceForm.name.trim(),
                            category: newServiceForm.category,
                            price: Number(newServiceForm.price) || 0,
                            duration: Number(newServiceForm.duration) || 60,
                            therapistFee: Number(newServiceForm.therapistFee) || 0,
                            therapistFeeUnit: newServiceForm.therapistFeeUnit || 'percent',
                            image: newServiceForm.image || ''
                          }
                        ]);
                        setNewServiceForm({
                          name: '',
                          category: 'นวดไทย',
                          price: 600,
                          duration: 60,
                          therapistFee: 30,
                          therapistFeeUnit: 'percent',
                          image: ''
                        });
                        setToastMsg('เพิ่มบริการใหม่เรียบร้อยแล้ว');
                      }}
                      className="px-4 py-2 rounded-xl bg-[#8C6D46] text-white font-bold hover:bg-[#755936]"
                    >
                      + เพิ่มบริการใหม่
                    </button>

                    <div className="max-h-60 overflow-y-auto divide-y divide-[#EFE6D8] border border-[#ECE1D0] rounded-xl">
                      {services.map((s) => {
                        const feeLabel =
                          s.therapistFeeUnit === 'baht'
                            ? `฿${Number(s.therapistFee || 0).toLocaleString()}`
                            : `${Number(s.therapistFee || 0)}%`;
                        return (
                          <div
                            key={s.id}
                            className="p-2.5 flex items-center justify-between gap-2 bg-white hover:bg-[#FAF7F2]"
                          >
                            <div className="truncate">
                              <div className="font-semibold text-[#2C221E] truncate">{s.name}</div>
                              <div className="text-[11px] text-[#7A685C]">
                                ราคา ฿{Number(s.price).toLocaleString()} • ค่ามือนวด:{' '}
                                <span className="font-semibold text-[#755936]">{feeLabel}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingServiceModal({
                                    ...s,
                                    therapistFee: s.therapistFee ?? 0,
                                    therapistFeeUnit: s.therapistFeeUnit || 'percent',
                                    image: s.image || ''
                                  })
                                }
                                className="px-2.5 py-1 rounded-lg bg-[#F5EDE0] text-[#5C462A] border border-[#DFD2BE] font-semibold"
                              >
                                ✏️ แก้ไข
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setServices((prev) => prev.filter((item) => item.id !== s.id))
                                }
                                className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-semibold"
                              >
                                ลบ
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 4. Rooms & Beds Management */}
                {(adminSection === 'all' || adminSection === 'rooms') && (
                  <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-4 text-xs">
                    <h2 className="text-sm font-bold text-[#2C221E]">
                      🛏️ จัดการห้องบริการ & เตียงนวด ({rooms.length} ห้อง)
                    </h2>
                    <form onSubmit={handleAddRoom} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="ชื่อห้องใหม่ เช่น ห้องกล้วยไม้ *"
                        value={newRoomName}
                        onChange={(e) => setNewRoomName(e.target.value)}
                        className="p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                      />
                      <input
                        type="text"
                        placeholder="รายชื่อเตียง คั่นด้วยจุลภาค เช่น เตียง 1, เตียง 2"
                        value={newRoomBedsText}
                        onChange={(e) => setNewRoomBedsText(e.target.value)}
                        className="p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                      />
                      <button
                        type="submit"
                        className="py-2.5 px-4 rounded-xl bg-[#8C6D46] text-white font-bold hover:bg-[#755936]"
                      >
                        + เพิ่มห้องบริการ
                      </button>
                    </form>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {rooms.map((rm) => (
                        <div
                          key={rm.id}
                          className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#ECE1D0] flex items-start justify-between gap-2"
                        >
                          <div>
                            <div className="font-bold text-[#2C221E]">{rm.name}</div>
                            <div className="text-[#7A685C] mt-1">
                              เตียง/เบาะ: {(rm.beds || []).join(', ') || '-'}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setRooms((prev) => prev.filter((item) => item.id !== rm.id));
                              setToastMsg('ลบห้องบริการเรียบร้อยแล้ว');
                            }}
                            className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-semibold"
                          >
                            ลบ
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 5. Staff Management (with Salary, Daily Rate, Hourly Rate) */}
                {(adminSection === 'all' || adminSection === 'staff') && (
                  <div className="bg-[#FFFDF9] p-5 rounded-3xl border border-[#EAE0D2] shadow-sm space-y-4 text-xs">
                    <div className="border-b border-[#EFE6D8] pb-3">
                      <h2 className="text-sm font-bold text-[#2C221E]">
                        👥 จัดการรายชื่อพนักงาน ({staff.length} คน)
                      </h2>
                      <p className="text-[11px] text-[#7A685C]">
                        บันทึกข้อมูลพนักงาน เงินเดือน ค่าจ้างต่อวัน ค่าจ้างต่อชั่วโมง และแนบรูปภาพ
                      </p>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!newStaffForm.name.trim()) {
                          setToastMsg('กรุณากรอกชื่อ-นามสกุลพนักงาน');
                          return;
                        }
                        const createdStaff = {
                          id: 'STF-' + Date.now(),
                          empCode:
                            newStaffForm.empCode.trim() ||
                            `EMP-${String(staff.length + 1).padStart(3, '0')}`,
                          nickname: newStaffForm.nickname.trim(),
                          name: newStaffForm.name.trim(),
                          age: newStaffForm.age ? Number(newStaffForm.age) : '',
                          idCardImage: newStaffForm.idCardImage || '',
                          phone: newStaffForm.phone.trim(),
                          photoImage: newStaffForm.photoImage || '',
                          role: newStaffForm.role.trim() || 'Therapist',
                          startDate: newStaffForm.startDate || todayStr,
                          employmentStatus: newStaffForm.employmentStatus || 'กำลังปฏิบัติงาน',
                          commissionRate: Number(newStaffForm.commissionRate) || 0,
                          salary: Number(newStaffForm.salary) || 0,
                          dailyRate: Number(newStaffForm.dailyRate) || 0,
                          hourlyRate: Number(newStaffForm.hourlyRate) || 0
                        };
                        setStaff((prev) => [...prev, createdStaff]);
                        setNewStaffForm({
                          empCode: '',
                          nickname: '',
                          name: '',
                          age: '',
                          idCardImage: '',
                          phone: '',
                          photoImage: '',
                          role: 'Therapist',
                          startDate: todayStr,
                          employmentStatus: 'กำลังปฏิบัติงาน',
                          commissionRate: 30,
                          salary: '',
                          dailyRate: '',
                          hourlyRate: ''
                        });
                        setToastMsg('เพิ่มรายชื่อพนักงานเรียบร้อยแล้ว');
                      }}
                      className="p-4 rounded-2xl bg-[#FAF7F2] border border-[#ECE1D0] space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                        <div>
                          <label className="block font-semibold mb-1">รหัสพนักงาน</label>
                          <input
                            type="text"
                            placeholder="เช่น EMP-004"
                            value={newStaffForm.empCode}
                            onChange={(e) =>
                              setNewStaffForm((prev) => ({ ...prev, empCode: e.target.value }))
                            }
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">ชื่อเล่น</label>
                          <input
                            type="text"
                            placeholder="ชื่อเล่น"
                            value={newStaffForm.nickname}
                            onChange={(e) =>
                              setNewStaffForm((prev) => ({ ...prev, nickname: e.target.value }))
                            }
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">ชื่อ-นามสกุล *</label>
                          <input
                            type="text"
                            required
                            placeholder="ชื่อ-นามสกุลจริง"
                            value={newStaffForm.name}
                            onChange={(e) =>
                              setNewStaffForm((prev) => ({ ...prev, name: e.target.value }))
                            }
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">อายุ (ปี)</label>
                          <input
                            type="number"
                            min="15"
                            max="99"
                            placeholder="อายุ"
                            value={newStaffForm.age}
                            onChange={(e) =>
                              setNewStaffForm((prev) => ({ ...prev, age: e.target.value }))
                            }
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">เบอร์โทรศัพท์</label>
                          <input
                            type="text"
                            placeholder="08x-xxx-xxxx"
                            value={newStaffForm.phone}
                            onChange={(e) =>
                              setNewStaffForm((prev) => ({ ...prev, phone: e.target.value }))
                            }
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <div>
                          <label className="block font-semibold mb-1">เงินเดือน (Salary)</label>
                          <input
                            type="number"
                            min="0"
                            placeholder="บาท / เดือน"
                            value={newStaffForm.salary}
                            onChange={(e) =>
                              setNewStaffForm((prev) => ({ ...prev, salary: e.target.value }))
                            }
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">
                            ค่าจ้างต่อวัน (Daily Rate)
                          </label>
                          <input
                            type="number"
                            min="0"
                            placeholder="บาท / วัน"
                            value={newStaffForm.dailyRate}
                            onChange={(e) =>
                              setNewStaffForm((prev) => ({ ...prev, dailyRate: e.target.value }))
                            }
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold mb-1">
                            ค่าจ้างต่อชั่วโมง (Hourly Rate)
                          </label>
                          <input
                            type="number"
                            min="0"
                            placeholder="บาท / ชั่วโมง"
                            value={newStaffForm.hourlyRate}
                            onChange={(e) =>
                              setNewStaffForm((prev) => ({ ...prev, hourlyRate: e.target.value }))
                            }
                            className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                          />
                        </div>
                      </div>

                      <div className="p-3 rounded-2xl bg-white border border-[#ECE1D0] flex flex-wrap items-center gap-3">
                        <label className="font-semibold text-[#2C221E] shrink-0">
                          🖼️ แนบรูปภาพพนักงาน:
                        </label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            readSingleImageFile(e.target.files?.[0], (imgData) =>
                              setNewStaffForm((prev) => ({ ...prev, photoImage: imgData }))
                            );
                            e.target.value = '';
                          }}
                          className="text-[11px] text-[#6E5D53] file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:bg-[#F5EDE0] file:text-[#5C462A] file:font-semibold hover:file:bg-[#EADDCB]"
                        />
                        {newStaffForm.photoImage && (
                          <div className="relative inline-block">
                            <img
                              src={newStaffForm.photoImage}
                              alt="รูปพนักงาน"
                              className="h-14 w-14 object-cover rounded-xl border border-[#DFD2BE] bg-[#FAF7F2]"
                            />
                            <button
                              type="button"
                              title="ลบรูปภาพ"
                              onClick={() =>
                                setNewStaffForm((prev) => ({ ...prev, photoImage: '' }))
                              }
                              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-bold shadow flex items-center justify-center hover:bg-rose-700"
                            >
                              ✕
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl bg-[#8C6D46] text-white font-bold hover:bg-[#755936]"
                        >
                          + เพิ่มพนักงานใหม่
                        </button>
                      </div>
                    </form>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {staff.map((stf) => (
                        <div
                          key={stf.id}
                          className="p-3.5 rounded-2xl bg-[#FAF7F2] border border-[#ECE1D0] flex flex-col justify-between gap-2"
                        >
                          <div className="flex items-start gap-3">
                            {stf.photoImage ? (
                              <img
                                src={stf.photoImage}
                                alt={stf.name}
                                className="w-14 h-14 rounded-2xl object-cover border border-[#DFD2BE] bg-white shrink-0"
                              />
                            ) : (
                              <div className="w-14 h-14 rounded-2xl bg-[#EFE5D5] border border-[#DFD2BE] flex items-center justify-center text-lg font-bold text-[#755936] shrink-0">
                                {(stf.nickname || stf.name || 'พ').slice(0, 1)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-bold text-[#2C221E] truncate">
                                {stf.name} {stf.nickname ? `(${stf.nickname})` : ''}
                              </div>
                              <div className="text-[11px] text-[#7A685C]">
                                {stf.empCode || stf.id} • {stf.role || 'Therapist'}
                              </div>
                              <div className="text-[11px] text-[#5C462A] mt-1">
                                เงินเดือน ฿{Number(stf.salary || 0).toLocaleString()} • รายวัน ฿
                                {Number(stf.dailyRate || 0).toLocaleString()} • รายชม. ฿
                                {Number(stf.hourlyRate || 0).toLocaleString()}
                              </div>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center justify-end gap-1.5 pt-2 border-t border-[#EAE0D2]">
                            <button
                              type="button"
                              onClick={() => setStaffProfileModal(stf)}
                              className="px-2.5 py-1 rounded-lg bg-white text-[#2C221E] border border-[#DFD2BE] font-semibold"
                            >
                              🪪 ประวัติ
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingStaffModal({ ...stf })}
                              className="px-2.5 py-1 rounded-lg bg-[#F5EDE0] text-[#5C462A] border border-[#DFD2BE] font-semibold"
                            >
                              ✏️ แก้ไข
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setStaff((prev) => prev.filter((item) => item.id !== stf.id));
                                setToastMsg('ลบรายชื่อพนักงานเรียบร้อยแล้ว');
                              }}
                              className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-semibold"
                            >
                              ลบ
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Edit Staff OT Modal */}
      {editingOtModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const targetStaff =
                staff.find((s) => s.id === editingOtModal.staffId) || staff[0];
              const rate = getStaffHourlyRate(
                targetStaff ? targetStaff.id : editingOtModal.staffId
              );
              const hrs = Math.max(0, Number(editingOtModal.otHours) || 0);
              setStaffOvertimes((prev) =>
                prev.map((item) =>
                  item.id === editingOtModal.id
                    ? {
                        ...item,
                        ...editingOtModal,
                        staffId: targetStaff ? targetStaff.id : editingOtModal.staffId,
                        staffName: targetStaff ? targetStaff.name : editingOtModal.staffName,
                        otHours: hrs,
                        hourlyRate: rate,
                        totalAmount: Number(editingOtModal.totalAmount) || 0,
                        recordedBy: (editingOtModal.recordedBy || '').trim() || 'Admin',
                        note: (editingOtModal.note || '').trim()
                      }
                    : item
                )
              );
              setEditingOtModal(null);
              setToastMsg('บันทึกการแก้ไขรายการทำโอทีพนักงานเรียบร้อยแล้ว');
            }}
            className="bg-[#FFFDF9] w-full max-w-lg rounded-3xl p-5 space-y-3 text-xs max-h-[90vh] overflow-y-auto shadow-xl border border-[#EAE0D2]"
          >
            <h3 className="text-sm font-bold text-[#2C221E] border-b border-[#EFE6D8] pb-2">
              ✏️ แก้ไขรายการบันทึกการทำโอทีพนักงาน
            </h3>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold mb-1">วันที่ทำรายการ (เวลาจริง)</label>
                <input
                  type="text"
                  readOnly
                  value={`${editingOtModal.recordDate || ''} ${
                    editingOtModal.recordTime ? `(${editingOtModal.recordTime} น.)` : ''
                  }`}
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-[#F5EDE0]/70 text-[#5C462A]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">วันที่ทำ OT *</label>
                <input
                  type="date"
                  required
                  value={editingOtModal.otDate || ''}
                  onChange={(e) =>
                    setEditingOtModal((prev) => ({ ...prev, otDate: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">ชื่อพนักงาน *</label>
              <select
                value={editingOtModal.staffId || ''}
                onChange={(e) => {
                  const nextStaffId = e.target.value;
                  const found = staff.find((s) => s.id === nextStaffId);
                  const nextRate = getStaffHourlyRate(nextStaffId);
                  setEditingOtModal((prev) => ({
                    ...prev,
                    staffId: nextStaffId,
                    staffName: found ? found.name : prev.staffName,
                    hourlyRate: nextRate,
                    totalAmount: calculateAutoOtAmount(nextStaffId, prev.otHours)
                  }));
                }}
                className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
              >
                {staff.map((stf) => (
                  <option key={stf.id} value={stf.id}>
                    {stf.name} {stf.nickname ? `(${stf.nickname})` : ''} — ฿
                    {getStaffHourlyRate(stf.id)}/ชม.
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold mb-1">จำนวนชั่วโมง OT *</label>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  required
                  value={editingOtModal.otHours ?? 1}
                  onChange={(e) => {
                    const nextHrs = e.target.value;
                    setEditingOtModal((prev) => ({
                      ...prev,
                      otHours: nextHrs,
                      totalAmount: calculateAutoOtAmount(prev.staffId, nextHrs)
                    }));
                  }}
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">รวมเป็นเงิน / ชั่วโมง (฿)</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={editingOtModal.totalAmount ?? 0}
                  onChange={(e) =>
                    setEditingOtModal((prev) => ({
                      ...prev,
                      totalAmount: e.target.value
                    }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#C6AC84] bg-[#FFFDF9] font-bold text-[#755936]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold mb-1">ชื่อผู้ลงข้อมูล *</label>
                <input
                  type="text"
                  required
                  value={editingOtModal.recordedBy || ''}
                  onChange={(e) =>
                    setEditingOtModal((prev) => ({ ...prev, recordedBy: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">หมายเหตุ</label>
                <input
                  type="text"
                  value={editingOtModal.note || ''}
                  onChange={(e) =>
                    setEditingOtModal((prev) => ({ ...prev, note: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingOtModal(null)}
                className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#DFD2BE] font-bold"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#8C6D46] text-white font-bold hover:bg-[#755936]"
              >
                💾 บันทึกการแก้ไข
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Staff Leave Modal */}
      {editingLeaveModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const targetStaff =
                staff.find((s) => s.id === editingLeaveModal.staffId) || staff[0];
              setStaffLeaves((prev) =>
                prev.map((item) =>
                  item.id === editingLeaveModal.id
                    ? {
                        ...item,
                        ...editingLeaveModal,
                        staffId: targetStaff ? targetStaff.id : editingLeaveModal.staffId,
                        staffName: targetStaff ? targetStaff.name : editingLeaveModal.staffName,
                        lateHours: Number(editingLeaveModal.lateHours) || 0,
                        deductedAmount: Number(editingLeaveModal.deductedAmount) || 0,
                        leaveDays: Number(editingLeaveModal.leaveDays) || 0,
                        note: (editingLeaveModal.note || '').trim(),
                        recordedBy: (editingLeaveModal.recordedBy || '').trim() || 'Admin'
                      }
                    : item
                )
              );
              setEditingLeaveModal(null);
              setToastMsg('บันทึกการแก้ไขรายการวันหยุดพนักงานเรียบร้อยแล้ว');
            }}
            className="bg-[#FFFDF9] w-full max-w-lg rounded-3xl p-5 space-y-3 text-xs max-h-[90vh] overflow-y-auto shadow-xl border border-[#EAE0D2]"
          >
            <h3 className="text-sm font-bold text-[#2C221E] border-b border-[#EFE6D8] pb-2">
              ✏️ แก้ไขรายการบันทึกวันหยุดพนักงาน
            </h3>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold mb-1">วันที่ทำรายการ</label>
                <input
                  type="date"
                  required
                  value={editingLeaveModal.recordDate || ''}
                  onChange={(e) =>
                    setEditingLeaveModal((prev) => ({ ...prev, recordDate: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">ชื่อพนักงาน *</label>
                <select
                  value={editingLeaveModal.staffId || ''}
                  onChange={(e) => {
                    const nextStaffId = e.target.value;
                    const found = staff.find((s) => s.id === nextStaffId);
                    setEditingLeaveModal((prev) => {
                      const autoAmt = calculateAutoLeaveDeduction(
                        nextStaffId,
                        prev.leaveType,
                        prev.leaveDays,
                        prev.lateHours
                      );
                      return {
                        ...prev,
                        staffId: nextStaffId,
                        staffName: found ? found.name : prev.staffName,
                        deductedAmount: autoAmt
                      };
                    });
                  }}
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                >
                  {staff.map((stf) => (
                    <option key={stf.id} value={stf.id}>
                      {stf.name} {stf.nickname ? `(${stf.nickname})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold mb-1">ประเภทการหยุดงาน *</label>
                <select
                  value={editingLeaveModal.leaveType || 'วันหยุดประจำสัปดาห์'}
                  onChange={(e) => {
                    const nextType = e.target.value;
                    setEditingLeaveModal((prev) => {
                      const nextDays = nextType === 'มาสาย' ? 0 : prev.leaveDays || 1;
                      const nextLateHours = nextType === 'มาสาย' ? prev.lateHours || 1 : 0;
                      const autoAmt = calculateAutoLeaveDeduction(
                        prev.staffId,
                        nextType,
                        nextDays,
                        nextLateHours
                      );
                      return {
                        ...prev,
                        leaveType: nextType,
                        leaveDays: nextDays,
                        lateHours: nextLateHours,
                        deductedAmount: autoAmt
                      };
                    });
                  }}
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                >
                  {LEAVE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">วันที่หยุด *</label>
                <input
                  type="date"
                  required
                  value={editingLeaveModal.leaveDate || ''}
                  onChange={(e) =>
                    setEditingLeaveModal((prev) => ({ ...prev, leaveDate: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block font-semibold mb-1">เวลามาสาย (ชม.)</label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={editingLeaveModal.lateHours ?? 0}
                  onChange={(e) => {
                    const nextLateHours = e.target.value;
                    setEditingLeaveModal((prev) => {
                      const autoAmt = calculateAutoLeaveDeduction(
                        prev.staffId,
                        prev.leaveType,
                        prev.leaveDays,
                        nextLateHours
                      );
                      return {
                        ...prev,
                        lateHours: nextLateHours,
                        deductedAmount: autoAmt
                      };
                    });
                  }}
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">รวมวันหยุด (วัน)</label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={editingLeaveModal.leaveDays ?? 0}
                  onChange={(e) => {
                    const nextDays = e.target.value;
                    setEditingLeaveModal((prev) => {
                      const autoAmt = calculateAutoLeaveDeduction(
                        prev.staffId,
                        prev.leaveType,
                        nextDays,
                        prev.lateHours
                      );
                      return {
                        ...prev,
                        leaveDays: nextDays,
                        deductedAmount: autoAmt
                      };
                    });
                  }}
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">จำนวนเงินที่หัก (฿)</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={editingLeaveModal.deductedAmount ?? 0}
                  onChange={(e) =>
                    setEditingLeaveModal((prev) => ({
                      ...prev,
                      deductedAmount: e.target.value
                    }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#C6AC84] bg-[#FFFDF9] font-bold text-rose-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold mb-1">ชื่อผู้ลงข้อมูล *</label>
                <input
                  type="text"
                  required
                  value={editingLeaveModal.recordedBy || ''}
                  onChange={(e) =>
                    setEditingLeaveModal((prev) => ({ ...prev, recordedBy: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">หมายเหตุ</label>
                <input
                  type="text"
                  value={editingLeaveModal.note || ''}
                  onChange={(e) =>
                    setEditingLeaveModal((prev) => ({ ...prev, note: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingLeaveModal(null)}
                className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#DFD2BE] font-bold"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#8C6D46] text-white font-bold hover:bg-[#755936]"
              >
                💾 บันทึกการแก้ไข
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Export PDF Preview Modal for Staff Leaves */}
      {leavePdfPreviewModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4">
          <div className="bg-[#FFFDF9] w-full max-w-3xl rounded-3xl p-6 space-y-4 text-xs max-h-[90vh] overflow-y-auto shadow-xl border border-[#EAE0D2]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE6D8] pb-3">
              <div>
                <div className="text-base font-bold text-[#2C221E]">
                  {shopInfo.name} — รายงานบันทึกวันหยุดพนักงาน
                </div>
                <div className="text-[#7A685C]">
                  ช่วงเวลา:{' '}
                  {leaveFilterMode === 'all'
                    ? 'ทั้งหมด'
                    : `${leaveFilterValue} (${leaveFilterMode})`}{' '}
                  • จำนวน {filteredStaffLeaves.length} รายการ
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-[#8C6D46] text-white font-bold hover:bg-[#755936]"
                >
                  🖨️ พิมพ์ / บันทึกเป็น PDF
                </button>
                <button
                  type="button"
                  onClick={() => setLeavePdfPreviewModal(false)}
                  className="px-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#DFD2BE] font-bold"
                >
                  ✕ ปิด
                </button>
              </div>
            </div>

            <div className="overflow-x-auto border border-[#ECE1D0] rounded-2xl">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#F5EDE0] text-[#4A3720] font-bold border-b border-[#E6D9C5]">
                  <tr>
                    <th className="p-2.5">วันที่หยุด</th>
                    <th className="p-2.5">ชื่อพนักงาน</th>
                    <th className="p-2.5">ประเภทการหยุดงาน</th>
                    <th className="p-2.5 text-center">มาสาย (ชม.)</th>
                    <th className="p-2.5 text-center">รวมวันหยุด</th>
                    <th className="p-2.5 text-right">หักเงิน</th>
                    <th className="p-2.5">หมายเหตุ</th>
                    <th className="p-2.5">ผู้ลงข้อมูล</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE6D8] bg-white">
                  {filteredStaffLeaves.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-4 text-center text-[#8A796D]">
                        ไม่มีรายการบันทึกวันหยุดพนักงานในช่วงเวลาที่เลือก
                      </td>
                    </tr>
                  ) : (
                    filteredStaffLeaves.map((lv) => (
                      <tr key={lv.id}>
                        <td className="p-2.5 whitespace-nowrap">{lv.leaveDate}</td>
                        <td className="p-2.5 font-bold text-[#2C221E] whitespace-nowrap">
                          {lv.staffName}
                        </td>
                        <td className="p-2.5 whitespace-nowrap">{lv.leaveType}</td>
                        <td className="p-2.5 text-center">
                          {Number(lv.lateHours || 0) > 0 ? `${lv.lateHours} ชม.` : '-'}
                        </td>
                        <td className="p-2.5 text-center font-bold">
                          {Number(lv.leaveDays || 0)} วัน
                        </td>
                        <td className="p-2.5 text-right font-semibold text-rose-700">
                          {Number(lv.deductedAmount || 0) > 0
                            ? `฿${Number(lv.deductedAmount).toLocaleString()}`
                            : '-'}
                        </td>
                        <td className="p-2.5">{lv.note || '-'}</td>
                        <td className="p-2.5 whitespace-nowrap">{lv.recordedBy || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap justify-end gap-4 pt-2 text-[#2C221E] font-bold">
              <span>รวมวันหยุดทั้งหมด: {staffLeaveDashboardSummary.grandTotalDays} วัน</span>
              <span>รวมมาสาย: {staffLeaveDashboardSummary.grandTotalLateHours} ชม.</span>
              <span className="text-rose-700">
                รวมหักเงิน: ฿{staffLeaveDashboardSummary.grandTotalDeducted.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Staff Edit Modal */}
      {editingStaffModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editingStaffModal.name.trim()) return;
              setStaff((prev) =>
                prev.map((item) =>
                  item.id === editingStaffModal.id
                    ? {
                        ...item,
                        ...editingStaffModal,
                        name: editingStaffModal.name.trim(),
                        age: editingStaffModal.age ? Number(editingStaffModal.age) : '',
                        salary: Number(editingStaffModal.salary) || 0,
                        dailyRate: Number(editingStaffModal.dailyRate) || 0,
                        hourlyRate: Number(editingStaffModal.hourlyRate) || 0
                      }
                    : item
                )
              );
              setEditingStaffModal(null);
              setToastMsg('บันทึกการแก้ไขข้อมูลพนักงานเรียบร้อยแล้ว');
            }}
            className="bg-[#FFFDF9] w-full max-w-lg rounded-3xl p-5 space-y-3 text-xs max-h-[90vh] overflow-y-auto shadow-xl border border-[#EAE0D2]"
          >
            <h3 className="text-sm font-bold text-[#2C221E] border-b border-[#EFE6D8] pb-2">
              ✏️ แก้ไขข้อมูลพนักงาน
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold mb-1">รหัสพนักงาน</label>
                <input
                  type="text"
                  value={editingStaffModal.empCode || ''}
                  onChange={(e) =>
                    setEditingStaffModal((prev) => ({ ...prev, empCode: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">ชื่อเล่น</label>
                <input
                  type="text"
                  value={editingStaffModal.nickname || ''}
                  onChange={(e) =>
                    setEditingStaffModal((prev) => ({ ...prev, nickname: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold mb-1">ชื่อ-นามสกุล *</label>
                <input
                  type="text"
                  required
                  value={editingStaffModal.name || ''}
                  onChange={(e) =>
                    setEditingStaffModal((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">เบอร์โทรศัพท์</label>
                <input
                  type="text"
                  value={editingStaffModal.phone || ''}
                  onChange={(e) =>
                    setEditingStaffModal((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-semibold mb-1">เงินเดือน (Salary)</label>
                <input
                  type="number"
                  min="0"
                  value={editingStaffModal.salary ?? ''}
                  onChange={(e) =>
                    setEditingStaffModal((prev) => ({ ...prev, salary: e.target.value }))
                  }
                  className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">ค่าจ้างต่อวัน (Daily)</label>
                <input
                  type="number"
                  min="0"
                  value={editingStaffModal.dailyRate ?? ''}
                  onChange={(e) =>
                    setEditingStaffModal((prev) => ({ ...prev, dailyRate: e.target.value }))
                  }
                  className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">ค่าจ้างต่อชั่วโมง (Hourly)</label>
                <input
                  type="number"
                  min="0"
                  value={editingStaffModal.hourlyRate ?? ''}
                  onChange={(e) =>
                    setEditingStaffModal((prev) => ({ ...prev, hourlyRate: e.target.value }))
                  }
                  className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold mb-1">ตำแหน่ง</label>
                <input
                  type="text"
                  value={editingStaffModal.role || ''}
                  onChange={(e) =>
                    setEditingStaffModal((prev) => ({ ...prev, role: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">สถานะการจ้างงาน</label>
                <select
                  value={editingStaffModal.employmentStatus || 'กำลังปฏิบัติงาน'}
                  onChange={(e) =>
                    setEditingStaffModal((prev) => ({
                      ...prev,
                      employmentStatus: e.target.value
                    }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                >
                  <option value="กำลังปฏิบัติงาน">กำลังปฏิบัติงาน</option>
                  <option value="ทดลองงาน">ทดลองงาน</option>
                  <option value="ลาพัก / พักงาน">ลาพัก / พักงาน</option>
                  <option value="ลาออก">ลาออก</option>
                </select>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-[#FAF7F2] border border-[#ECE1D0] space-y-2">
              <label className="block font-semibold text-[#2C221E]">
                🖼️ รูปภาพพนักงาน (แก้ไข / ลบรูปได้)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  readSingleImageFile(e.target.files?.[0], (imgData) =>
                    setEditingStaffModal((prev) => ({ ...prev, photoImage: imgData }))
                  );
                  e.target.value = '';
                }}
                className="block w-full text-[11px] text-[#6E5D53] file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:bg-[#F5EDE0] file:text-[#5C462A] file:font-semibold hover:file:bg-[#EADDCB]"
              />
              {editingStaffModal.photoImage && (
                <div className="flex items-center gap-3 pt-1">
                  <div className="relative inline-block">
                    <img
                      src={editingStaffModal.photoImage}
                      alt={editingStaffModal.name || 'รูปพนักงาน'}
                      className="h-20 w-20 object-cover rounded-2xl border border-[#DFD2BE] bg-white"
                    />
                    <button
                      type="button"
                      title="ลบรูปภาพ"
                      onClick={() =>
                        setEditingStaffModal((prev) => ({ ...prev, photoImage: '' }))
                      }
                      className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-rose-600 text-white text-xs font-bold shadow flex items-center justify-center hover:bg-rose-700"
                    >
                      ✕
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingStaffModal((prev) => ({ ...prev, photoImage: '' }))
                    }
                    className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-semibold hover:bg-rose-100"
                  >
                    ลบรูปภาพ
                  </button>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingStaffModal(null)}
                className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#DFD2BE] font-bold"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#8C6D46] text-white font-bold"
              >
                💾 บันทึกการแก้ไข
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Staff Print / Preview Modal */}
      {staffProfileModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4">
          <div className="bg-[#FFFDF9] w-full max-w-md rounded-3xl p-5 space-y-3 text-xs max-h-[90vh] overflow-y-auto shadow-xl border border-[#EAE0D2]">
            <div className="flex items-center justify-between border-b border-[#EFE6D8] pb-2">
              <h3 className="text-sm font-bold text-[#2C221E]">
                🪪 ประวัติพนักงาน — {staffProfileModal.name}
              </h3>
              <button
                type="button"
                onClick={() => setStaffProfileModal(null)}
                className="px-2.5 py-1 rounded-lg bg-[#FAF7F2] border border-[#DFD2BE] font-bold"
              >
                ✕ ปิด
              </button>
            </div>

            {staffProfileModal.photoImage && (
              <div className="flex justify-center">
                <img
                  src={staffProfileModal.photoImage}
                  alt={staffProfileModal.name}
                  className="h-28 w-28 object-cover rounded-2xl border border-[#DFD2BE] bg-white shadow-sm"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 bg-[#FAF7F2] p-3 rounded-2xl border border-[#ECE1D0] text-[#2C221E]">
              <div>
                <span className="font-bold">รหัสพนักงาน:</span>{' '}
                {staffProfileModal.empCode || staffProfileModal.id}
              </div>
              <div>
                <span className="font-bold">ชื่อเล่น:</span> {staffProfileModal.nickname || '-'}
              </div>
              <div>
                <span className="font-bold">เงินเดือน (Salary):</span> ฿
                {Number(staffProfileModal.salary || 0).toLocaleString()}
              </div>
              <div>
                <span className="font-bold">ค่าจ้างต่อวัน (Daily):</span> ฿
                {Number(staffProfileModal.dailyRate || 0).toLocaleString()}
              </div>
              <div>
                <span className="font-bold">ค่าจ้างต่อชั่วโมง (Hourly):</span> ฿
                {Number(staffProfileModal.hourlyRate || 0).toLocaleString()}
              </div>
              <div>
                <span className="font-bold">สถานะ:</span>{' '}
                {staffProfileModal.employmentStatus || '-'}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2 rounded-xl bg-[#8C6D46] text-white font-bold hover:bg-[#755936]"
              >
                🖨️ พิมพ์ / ปริ้น
              </button>
              <button
                type="button"
                onClick={() => handleSaveStaffAsImage(staffProfileModal)}
                className="flex-1 py-2 rounded-xl bg-[#5C462A] text-white font-bold hover:bg-[#493720]"
              >
                🖼️ เซฟรูปภาพ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Service Modal */}
      {editingServiceModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editingServiceModal.name.trim()) return;
              setServices((prev) =>
                prev.map((srv) =>
                  srv.id === editingServiceModal.id
                    ? {
                        ...srv,
                        ...editingServiceModal,
                        name: editingServiceModal.name.trim(),
                        price: Number(editingServiceModal.price) || 0,
                        duration: Number(editingServiceModal.duration) || 60,
                        therapistFee: Number(editingServiceModal.therapistFee) || 0,
                        therapistFeeUnit: editingServiceModal.therapistFeeUnit || 'percent',
                        image: editingServiceModal.image || ''
                      }
                    : srv
                )
              );
              setEditingServiceModal(null);
              setToastMsg('บันทึกการแก้ไขรายการบริการเรียบร้อยแล้ว');
            }}
            className="bg-[#FFFDF9] w-full max-w-md rounded-3xl p-5 space-y-3 text-xs shadow-xl border border-[#EAE0D2]"
          >
            <h3 className="text-sm font-bold text-[#2C221E] border-b border-[#EFE6D8] pb-2">
              ✏️ แก้ไขรายการบริการ & คอร์ส
            </h3>
            <div>
              <label className="block font-semibold mb-1">ชื่อรายการบริการ / คอร์ส *</label>
              <input
                type="text"
                required
                value={editingServiceModal.name}
                onChange={(e) =>
                  setEditingServiceModal((prev) => ({ ...prev, name: e.target.value }))
                }
                className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold mb-1">ราคา (บาท)</label>
                <input
                  type="number"
                  min="0"
                  value={editingServiceModal.price}
                  onChange={(e) =>
                    setEditingServiceModal((prev) => ({ ...prev, price: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">ค่ามือนวด</label>
                <div className="flex gap-1">
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={editingServiceModal.therapistFee}
                    onChange={(e) =>
                      setEditingServiceModal((prev) => ({
                        ...prev,
                        therapistFee: e.target.value
                      }))
                    }
                    className="w-full p-2 rounded-xl border border-[#DFD2BE] bg-white"
                  />
                  <select
                    value={editingServiceModal.therapistFeeUnit || 'percent'}
                    onChange={(e) =>
                      setEditingServiceModal((prev) => ({
                        ...prev,
                        therapistFeeUnit: e.target.value
                      }))
                    }
                    className="p-2 rounded-xl border border-[#DFD2BE] bg-white"
                  >
                    <option value="percent">%</option>
                    <option value="baht">฿</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-[#FAF7F2] border border-[#ECE1D0] space-y-2">
              <label className="block font-semibold text-[#2C221E]">
                🖼️ แนบรูปภาพรายการบริการ
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  readSingleImageFile(e.target.files?.[0], (imgData) =>
                    setEditingServiceModal((prev) => ({ ...prev, image: imgData }))
                  );
                  e.target.value = '';
                }}
                className="block w-full text-[11px] text-[#6E5D53] file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:bg-[#F5EDE0] file:text-[#5C462A] file:font-semibold hover:file:bg-[#EADDCB]"
              />
              {editingServiceModal.image && (
                <div className="flex items-center gap-3 pt-1">
                  <img
                    src={editingServiceModal.image}
                    alt={editingServiceModal.name || 'รูปบริการ'}
                    className="h-16 w-16 object-cover rounded-xl border border-[#DFD2BE] bg-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setEditingServiceModal((prev) => ({ ...prev, image: '' }))
                    }
                    className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-semibold hover:bg-rose-100"
                  >
                    ลบรูปภาพ
                  </button>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingServiceModal(null)}
                className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#DFD2BE] font-bold"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#8C6D46] text-white font-bold"
              >
                💾 บันทึกการแก้ไข
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Receipt Preview Modal */}
      {receiptModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4">
          <div className="bg-[#FFFDF9] w-full max-w-sm rounded-3xl p-5 space-y-3 text-xs shadow-xl border border-[#EAE0D2]">
            <div className="text-center border-b border-dashed border-[#DFD2BE] pb-3">
              {(shopInfo.receiptLogo || shopInfo.logoImage) && (
                <img
                  src={shopInfo.receiptLogo || shopInfo.logoImage}
                  alt="โลโก้ร้าน"
                  className="h-12 w-auto mx-auto mb-1.5 object-contain"
                />
              )}
              <div className="font-bold text-base text-[#2C221E]">{shopInfo.name}</div>
              <div className="text-[#7A685C]">{shopInfo.address}</div>
              <div className="text-[#7A685C]">โทร: {shopInfo.phone}</div>
              {shopInfo.receiptHeader && (
                <div className="text-[#5C4C42] whitespace-pre-line mt-1.5 pt-1.5 border-t border-[#EFE6D8]">
                  {shopInfo.receiptHeader}
                </div>
              )}
            </div>
            <div className="space-y-1 text-[#4A3B32]">
              <div>เลขที่ใบเสร็จ: {receiptModal.id}</div>
              <div>
                วันที่: {receiptModal.date} {receiptModal.time}
              </div>
              <div>ลูกค้า: {receiptModal.customerName}</div>
              <div>ผู้ให้บริการ: {receiptModal.staffName}</div>
            </div>
            <div className="border-t border-b border-dashed border-[#DFD2BE] py-2 space-y-1">
              {receiptModal.items.map((it, i) => (
                <div key={i} className="flex justify-between">
                  <span>
                    {it.name} x{it.qty}
                  </span>
                  <span>฿{(it.price * it.qty).toLocaleString()}</span>
                </div>
              ))}
            </div>
            {Number(receiptModal.discount || 0) > 0 && (
              <div className="flex justify-between text-[#7A685C]">
                <span>ส่วนลด / มัดจำ</span>
                <span>-฿{Number(receiptModal.discount).toLocaleString()}</span>
              </div>
            )}
            {Number(receiptModal.taxRate ?? shopInfo.taxRate ?? 0) > 0 && (
              <div className="flex justify-between text-[#7A685C]">
                <span>
                  ภาษี {receiptModal.taxRate ?? shopInfo.taxRate}% (
                  {(receiptModal.taxType || shopInfo.taxType) === 'exclusive'
                    ? 'บวกเพิ่มในราคา'
                    : 'รวมอยู่ในราคา'}
                  )
                </span>
                <span>
                  ฿
                  {Number(
                    receiptModal.taxAmount ??
                      (() => {
                        const r = Number(receiptModal.taxRate ?? shopInfo.taxRate ?? 0);
                        const t = receiptModal.taxType || shopInfo.taxType || 'inclusive';
                        const tot = Number(receiptModal.total || 0);
                        return t === 'exclusive'
                          ? ((tot * r) / (100 + r)).toFixed(2)
                          : ((tot * r) / (100 + r)).toFixed(2);
                      })()
                  ).toLocaleString()}
                </span>
              </div>
            )}
            <div className="flex justify-between font-bold text-sm text-[#2C221E]">
              <span>ยอดชำระสุทธิ ({receiptModal.paymentMethod})</span>
              <span>฿{Number(receiptModal.total).toLocaleString()}</span>
            </div>
            {receiptModal.note && (
              <div className="text-[#6E5D53]">หมายเหตุ: {receiptModal.note}</div>
            )}
            {shopInfo.receiptFooter && (
              <div className="text-center text-[11px] text-[#7A685C] whitespace-pre-line border-t border-dashed border-[#DFD2BE] pt-2">
                {shopInfo.receiptFooter}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2 px-3 rounded-xl bg-[#8C6D46] text-white font-bold hover:bg-[#755936]"
              >
                🖨️ พิมพ์ใบเสร็จ
              </button>
              <button
                type="button"
                onClick={() => saveReceiptAsImage(receiptModal)}
                className="flex-1 py-2 px-3 rounded-xl bg-[#5C462A] text-white font-bold hover:bg-[#493720]"
              >
                🖼️ เซฟรูปใบเสร็จ
              </button>
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                className="w-full py-2 rounded-xl bg-[#FAF7F2] border border-[#DFD2BE] font-bold"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Customer Modal */}
      {editingCustomerModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditedCustomer}
            className="bg-[#FFFDF9] w-full max-w-md rounded-3xl p-5 space-y-3 text-xs border border-[#EAE0D2]"
          >
            <h3 className="text-sm font-bold text-[#2C221E] border-b border-[#EFE6D8] pb-2">
              ✏️ แก้ไขข้อมูลลูกค้าประจำ
            </h3>
            <div>
              <label className="block font-semibold mb-1">ชื่อ-นามสกุล</label>
              <input
                type="text"
                required
                value={editingCustomerModal.name}
                onChange={(e) =>
                  setEditingCustomerModal((prev) => ({ ...prev, name: e.target.value }))
                }
                className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold mb-1">เบอร์โทรศัพท์</label>
                <input
                  type="text"
                  value={editingCustomerModal.phone || ''}
                  onChange={(e) =>
                    setEditingCustomerModal((prev) => ({ ...prev, phone: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">ระดับสมาชิก</label>
                <select
                  value={editingCustomerModal.tier || 'Silver Member'}
                  onChange={(e) =>
                    setEditingCustomerModal((prev) => ({ ...prev, tier: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                >
                  <option value="Silver Member">Silver Member</option>
                  <option value="Gold Member">Gold Member</option>
                  <option value="VIP Platinum">VIP Platinum</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">หมายเหตุ</label>
              <input
                type="text"
                value={editingCustomerModal.note || ''}
                onChange={(e) =>
                  setEditingCustomerModal((prev) => ({ ...prev, note: e.target.value }))
                }
                className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingCustomerModal(null)}
                className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#DFD2BE] font-bold"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#8C6D46] text-white font-bold"
              >
                💾 บันทึกการแก้ไข
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Course Purchase Add/Edit Modal */}
      {courseModalState && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveCourse}
            className="bg-[#FFFDF9] w-full max-w-lg rounded-3xl p-5 space-y-3 text-xs max-h-[90vh] overflow-y-auto border border-[#EAE0D2]"
          >
            <h3 className="text-sm font-bold text-[#2C221E] border-b border-[#EFE6D8] pb-2">
              {courseModalState.isEdit ? '✏️ แก้ไขรายการซื้อคอร์ส' : '📦 เพิ่มรายการซื้อคอร์สใหม่'}
            </h3>

            {/* เชื่อมข้อมูลรายการคอร์ส/บริการจากหน้าขายหน้าร้าน (POS) */}
            <div className="p-3 rounded-2xl bg-[#F5EDE0] border border-[#E2D3BC] space-y-1.5">
              <label className="block font-bold text-[#4A3720]">
                🔗 เลือกรายการคอร์สจากหน้าขายหน้าร้าน (POS)
              </label>
              <select
                value={courseModalState.data.serviceId || ''}
                onChange={(e) => {
                  const selectedId = e.target.value;
                  if (!selectedId) {
                    setCourseModalState((prev) => ({
                      ...prev,
                      data: { ...prev.data, serviceId: '' }
                    }));
                    return;
                  }
                  const foundSrv = services.find((s) => s.id === selectedId);
                  if (foundSrv) {
                    const matchedSessions = foundSrv.name.match(/(\d+)\s*ครั้ง/);
                    const parsedSessions = matchedSessions
                      ? Number(matchedSessions[1])
                      : courseModalState.data.totalSessions || 5;
                    setCourseModalState((prev) => ({
                      ...prev,
                      data: {
                        ...prev.data,
                        serviceId: foundSrv.id,
                        courseName: foundSrv.name,
                        price: Number(foundSrv.price) || 0,
                        totalSessions: parsedSessions
                      }
                    }));
                  }
                }}
                className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white font-semibold text-[#2C221E]"
              >
                <option value="">-- เลือกคอร์สจาก POS / หรือพิมพ์ระบุชื่อคอร์สเองด้านล่าง --</option>
                <optgroup label="แพ็กเกจคอร์ส (POS)">
                  {services
                    .filter(
                      (s) =>
                        (s.category || '').includes('คอร์ส') ||
                        (s.name || '').includes('คอร์ส') ||
                        (s.name || '').includes('ครั้ง')
                    )
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} — ฿{Number(s.price || 0).toLocaleString()}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="รายการบริการทั้งหมดใน POS">
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — ฿{Number(s.price || 0).toLocaleString()}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1">ชื่อรายการคอร์ส *</label>
              <input
                type="text"
                required
                placeholder="เลือกจากรายการด้านบน หรือพิมพ์ชื่อคอร์ส..."
                value={courseModalState.data.courseName}
                onChange={(e) =>
                  setCourseModalState((prev) => ({
                    ...prev,
                    data: { ...prev.data, courseName: e.target.value }
                  }))
                }
                className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-semibold mb-1">ราคาต่อคอร์ส</label>
                <input
                  type="number"
                  min="0"
                  value={courseModalState.data.price}
                  onChange={(e) =>
                    setCourseModalState((prev) => ({
                      ...prev,
                      data: { ...prev.data, price: e.target.value }
                    }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">จำนวนครั้ง</label>
                <input
                  type="number"
                  min="1"
                  value={courseModalState.data.totalSessions}
                  onChange={(e) =>
                    setCourseModalState((prev) => ({
                      ...prev,
                      data: { ...prev.data, totalSessions: e.target.value }
                    }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">ใช้ไปแล้ว</label>
                <input
                  type="number"
                  min="0"
                  value={courseModalState.data.usedSessions}
                  onChange={(e) =>
                    setCourseModalState((prev) => ({
                      ...prev,
                      data: { ...prev.data, usedSessions: e.target.value }
                    }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block font-semibold mb-1">📅 วันที่หมดอายุ</label>
                <input
                  type="date"
                  value={courseModalState.data.expiryDate || ''}
                  onChange={(e) =>
                    setCourseModalState((prev) => ({
                      ...prev,
                      data: { ...prev.data, expiryDate: e.target.value }
                    }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">ช่องทางชำระเงิน</label>
                <select
                  value={courseModalState.data.paymentMethod || 'โอนเงิน'}
                  onChange={(e) =>
                    setCourseModalState((prev) => ({
                      ...prev,
                      data: { ...prev.data, paymentMethod: e.target.value }
                    }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                >
                  <option value="โอนเงิน">โอนเงิน / QR</option>
                  <option value="เงินสด">เงินสด</option>
                  <option value="บัตรเครดิต">บัตรเครดิต</option>
                </select>
              </div>
            </div>
            <SignaturePad
              label="ลายเซ็นของพนักงานผู้ลงข้อมูล"
              value={courseModalState.data.staffSignature}
              onChange={(sig) =>
                setCourseModalState((prev) => ({
                  ...prev,
                  data: { ...prev.data, staffSignature: sig }
                }))
              }
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCourseModalState(null)}
                className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#DFD2BE] font-bold"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#8C6D46] text-white font-bold"
              >
                💾 บันทึกรายการคอร์ส
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Course PDF / Share Preview Modal */}
      {coursePdfPreview && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4">
          <div className="bg-[#FFFDF9] w-full max-w-md rounded-3xl p-6 space-y-4 text-xs shadow-xl border border-[#EAE0D2]">
            <div className="border-b border-[#EFE6D8] pb-3 text-center">
              <div className="text-base font-bold text-[#2C221E]">{shopInfo.name}</div>
              <div className="text-[#7A685C]">ใบยืนยันรายการซื้อคอร์สบริการ</div>
            </div>
            <div className="space-y-1.5 text-[#2C221E]">
              <div>
                <span className="font-bold">ลูกค้า:</span> {coursePdfPreview.customer.name}
              </div>
              <div>
                <span className="font-bold">รายการคอร์ส:</span> {coursePdfPreview.course.courseName}
              </div>
              <div>
                <span className="font-bold">สิทธิ์การใช้งาน:</span> ใช้ไป{' '}
                {coursePdfPreview.course.usedSessions}/{coursePdfPreview.course.totalSessions} ครั้ง
              </div>
              <div>
                <span className="font-bold">วันที่หมดอายุ:</span>{' '}
                {coursePdfPreview.course.expiryDate || 'ไม่ระบุ'}
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2 rounded-xl bg-[#8C6D46] text-white font-bold"
              >
                🖨️ พรีวิว / ปริ้น PDF
              </button>
              <button
                type="button"
                onClick={() => setCoursePdfPreview(null)}
                className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#DFD2BE] font-bold"
              >
                ปิด
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Visit History Modal */}
      {editingVisitModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEditedVisit}
            className="bg-[#FFFDF9] w-full max-w-lg rounded-3xl p-5 space-y-3 text-xs max-h-[90vh] overflow-y-auto border border-[#EAE0D2]"
          >
            <h3 className="text-sm font-bold text-[#2C221E] border-b border-[#EFE6D8] pb-2">
              ✏️ แก้ไขประวัติการเข้ารับบริการ & แนบรูปภาพ OPD
            </h3>
            <div>
              <label className="block font-semibold mb-1">รายการบริการ</label>
              <input
                type="text"
                value={editingVisitModal.serviceName || ''}
                onChange={(e) =>
                  setEditingVisitModal((prev) => ({ ...prev, serviceName: e.target.value }))
                }
                className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
              />
            </div>
            <div className="space-y-2">
              <label className="block font-semibold">🖼️ แนบรูปภาพ OPD (เพิ่มได้หลายรูป)</label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  handleMultiImageUpload(e.target.files, (newImgs) => {
                    setEditingVisitModal((prev) => ({
                      ...prev,
                      opdImages: [...(prev.opdImages || []), ...newImgs]
                    }));
                  });
                  e.target.value = '';
                }}
                className="block w-full text-xs text-[#6E5D53]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingVisitModal(null)}
                className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#DFD2BE] font-bold"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#8C6D46] text-white font-bold"
              >
                💾 บันทึกการแก้ไข
              </button>
            </div>
          </form>
        </div>
      )}

      {/* OPD Image Gallery Viewer Modal */}
      {opdImageGalleryModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/90 flex flex-col p-3 sm:p-5">
          <div className="bg-[#FFFDF9] w-full h-full rounded-3xl p-4 sm:p-5 flex flex-col gap-3 border border-[#EAE0D2] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EFE6D8] pb-2.5 shrink-0">
              <h3 className="text-sm sm:text-base font-bold text-[#2C221E] truncate pr-3">
                🖼️ {opdImageGalleryModal.title}
              </h3>
              <button
                type="button"
                onClick={() => setOpdImageGalleryModal(null)}
                className="px-4 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#DFD2BE] text-xs font-bold shrink-0 hover:bg-[#F5EDE0]"
              >
                ✕ ปิด
              </button>
            </div>
            <div className="flex-1 overflow-y-auto bg-[#FAF7F2] rounded-2xl border border-[#EAE0D2] p-3">
              <div
                className={`grid gap-4 h-full ${
                  opdImageGalleryModal.images.length === 1
                    ? 'grid-cols-1 place-items-center'
                    : 'grid-cols-1 lg:grid-cols-2'
                }`}
              >
                {opdImageGalleryModal.images.map((src, idx) => (
                  <div key={idx} className="relative inline-block mx-auto">
                    <button
                      type="button"
                      title="ลบรูปภาพนี้"
                      onClick={() => {
                        const updatedImages = opdImageGalleryModal.images.filter(
                          (_, i) => i !== idx
                        );
                        if (opdImageGalleryModal.customerId && opdImageGalleryModal.visitId) {
                          setCustomers((prev) =>
                            prev.map((c) => {
                              if (c.id !== opdImageGalleryModal.customerId) return c;
                              return {
                                ...c,
                                visits: (c.visits || []).map((v) =>
                                  v.id === opdImageGalleryModal.visitId
                                    ? { ...v, opdImages: updatedImages }
                                    : v
                                )
                              };
                            })
                          );
                        }
                        if (updatedImages.length === 0) {
                          setOpdImageGalleryModal(null);
                        } else {
                          setOpdImageGalleryModal((prev) =>
                            prev ? { ...prev, images: updatedImages } : null
                          );
                        }
                        setToastMsg('ลบรูปภาพ OPD เรียบร้อยแล้ว');
                      }}
                      className="absolute top-2 right-2 z-10 w-8 h-8 rounded-full bg-rose-600 text-white font-bold text-sm shadow-lg hover:bg-rose-700 flex items-center justify-center"
                    >
                      ✕
                    </button>
                    <img
                      src={src}
                      alt={`OPD-${idx + 1}`}
                      className="max-w-full max-h-[82vh] w-auto h-auto mx-auto rounded-xl border border-[#EAE0D2] object-contain bg-white"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Expense Modal */}
      {editingExpenseModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!editingExpenseModal.title.trim() || !Number(editingExpenseModal.amount)) {
                setToastMsg('กรุณากรอกรายการและจำนวนเงินรายจ่าย');
                return;
              }
              setExpenses((prev) =>
                prev.map((item) =>
                  item.id === editingExpenseModal.id
                    ? {
                        ...item,
                        ...editingExpenseModal,
                        title: editingExpenseModal.title.trim(),
                        amount: Number(editingExpenseModal.amount) || 0,
                        note: (editingExpenseModal.note || '').trim()
                      }
                    : item
                )
              );
              setEditingExpenseModal(null);
              setToastMsg('บันทึกการแก้ไขรายการรายจ่ายเรียบร้อยแล้ว');
            }}
            className="bg-[#FFFDF9] w-full max-w-md rounded-3xl p-5 space-y-3 text-xs shadow-xl border border-[#EAE0D2]"
          >
            <h3 className="text-sm font-bold text-[#2C221E] border-b border-[#EFE6D8] pb-2">
              ✏️ แก้ไขรายการรายจ่ายร้าน
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold mb-1">วันที่</label>
                <input
                  type="date"
                  required
                  value={editingExpenseModal.date || todayStr}
                  onChange={(e) =>
                    setEditingExpenseModal((prev) => ({ ...prev, date: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">หมวดหมู่</label>
                <select
                  value={editingExpenseModal.category || 'อุปกรณ์ & น้ำมันนวด'}
                  onChange={(e) =>
                    setEditingExpenseModal((prev) => ({ ...prev, category: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                >
                  <option value="อุปกรณ์ & น้ำมันนวด">อุปกรณ์ & น้ำมันนวด</option>
                  <option value="ค่าเช่า & สาธารณูปโภค">ค่าเช่า & สาธารณูปโภค</option>
                  <option value="ค่าจ้าง / ค่าคอมมิชชั่น">ค่าจ้าง / ค่าคอมมิชชั่น</option>
                  <option value="อื่นๆ">อื่นๆ</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">รายการรายจ่าย *</label>
              <input
                type="text"
                required
                value={editingExpenseModal.title || ''}
                onChange={(e) =>
                  setEditingExpenseModal((prev) => ({ ...prev, title: e.target.value }))
                }
                className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold mb-1">จำนวนเงิน (บาท) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  step="any"
                  value={editingExpenseModal.amount ?? ''}
                  onChange={(e) =>
                    setEditingExpenseModal((prev) => ({ ...prev, amount: e.target.value }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white font-bold text-rose-700"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">ช่องทางชำระเงิน</label>
                <select
                  value={editingExpenseModal.paymentMethod || 'เงินสด'}
                  onChange={(e) =>
                    setEditingExpenseModal((prev) => ({
                      ...prev,
                      paymentMethod: e.target.value
                    }))
                  }
                  className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
                >
                  <option value="เงินสด">เงินสด</option>
                  <option value="โอนเงิน">โอนเงิน</option>
                  <option value="บัตรเครดิต">บัตรเครดิต</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-semibold mb-1">หมายเหตุ</label>
              <input
                type="text"
                value={editingExpenseModal.note || ''}
                onChange={(e) =>
                  setEditingExpenseModal((prev) => ({ ...prev, note: e.target.value }))
                }
                className="w-full p-2.5 rounded-xl border border-[#DFD2BE] bg-white"
              />
            </div>

            <div className="p-3 rounded-2xl bg-[#FAF7F2] border border-[#ECE1D0] space-y-2">
              <label className="block font-semibold text-[#2C221E]">
                🖼️ แนบรูปภาพใบเสร็จ / สลิป
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  readSingleImageFile(e.target.files?.[0], (imgData) =>
                    setEditingExpenseModal((prev) => ({ ...prev, image: imgData }))
                  );
                  e.target.value = '';
                }}
                className="block w-full text-[11px] text-[#6E5D53] file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:bg-[#F5EDE0] file:text-[#5C462A] file:font-semibold hover:file:bg-[#EADDCB]"
              />
              {editingExpenseModal.image && (
                <div className="flex items-center gap-3 pt-1">
                  <img
                    src={editingExpenseModal.image}
                    alt={editingExpenseModal.title || 'รูปแนบรายจ่าย'}
                    onClick={() =>
                      setExpenseImagePreviewModal({
                        title: editingExpenseModal.title || 'รูปภาพรายจ่าย',
                        image: editingExpenseModal.image
                      })
                    }
                    className="h-16 w-16 object-cover rounded-xl border border-[#DFD2BE] bg-white cursor-pointer"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setEditingExpenseModal((prev) => ({ ...prev, image: '' }))
                    }
                    className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 font-semibold hover:bg-rose-100"
                  >
                    ลบรูปภาพ
                  </button>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingExpenseModal(null)}
                className="px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#DFD2BE] font-bold"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#8C6D46] text-white font-bold hover:bg-[#755936]"
              >
                💾 บันทึกการแก้ไข
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (สำหรับโทรศัพท์มือถือ) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#2A201B]/95 backdrop-blur-xl border-t border-[#46362D] flex items-center justify-around px-1 pt-1.5 safe-bottom-bar shadow-2xl">
        {[
          ...navItems.map((it) => ({
            id: it.id,
            label:
              it.id === 'dashboard'
                ? 'ภาพรวม'
                : it.id === 'pos'
                ? 'POS'
                : it.id === 'bookings'
                ? 'จองคิว'
                : it.id === 'crm'
                ? 'CRM'
                : 'รายจ่าย',
            icon: it.icon
          })),
          { id: 'admin', label: 'หลังบ้าน', icon: Settings }
        ].map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 px-2 py-1.5 rounded-xl text-[10px] font-semibold transition flex-1 ${
                active
                  ? 'bg-[#8C6D46] text-white shadow-sm'
                  : 'text-[#D8C7AE] hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <MainSpaApp />
    </AppErrorBoundary>
  );
}