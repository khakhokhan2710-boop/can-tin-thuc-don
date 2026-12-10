/* ==========================================================
   DB.JS — LỚP LƯU TRỮ DỮ LIỆU BỀN VỮNG
   - Tự động dùng PostgreSQL khi có DATABASE_URL (khi up lên Railway)
   - Tự động dùng file JSON cục bộ (data/canteen-db.json) khi chạy trên máy
   ========================================================== */

const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, 'data');
const LOCAL_DB_FILE = path.join(DATA_DIR, 'canteen-db.json');

function getTodayISO() {
  // Theo giờ Việt Nam (UTC+7)
  const now = new Date();
  const vnTime = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return vnTime.toISOString().slice(0, 10);
}

const DEFAULT_SETTINGS = {
  canteenName: 'CĂN TIN CƠM TRƯA',
  fontSize: 'large',
  lastPortions: 35
};

const DEFAULT_LIBRARY = [
  // Các món từ tờ thực đơn thực tế của căn tin ba
  { id: 'lib_1', name: 'Thịt kho tiêu', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_2', name: 'Thịt kho trứng', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_3', name: 'Thịt chiên sả', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_4', name: 'Sườn sốt me', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_5', name: 'Gà xào lá giang', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_6', name: 'Gà kho ngũ quả', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_7', name: 'Trứng chiên thịt bằm', category: 'Món mặn', mode: 'count', amountPerPortion: 2, unitLabel: 'trứng' },
  { id: 'lib_8', name: 'Cá basa kho', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_9', name: 'Cá nục chiên sả', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_10', name: 'Cơm tấm sườn trứng', category: 'Món sáng / Kèm', mode: 'note_only', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_11', name: 'Gà nướng mật ong', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_12', name: 'Bánh mì ốp la', category: 'Món sáng / Kèm', mode: 'note_only', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_13', name: 'Canh bầu', category: 'Món canh', mode: 'note_only', amountPerPortion: 200, unitLabel: 'g' },

  // Các món cơm trưa phổ biến thêm sẵn
  { id: 'lib_14', name: 'Sườn ram mặn ngọt', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_15', name: 'Gà kho gừng sả', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_16', name: 'Gà chiên nước mắm', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_17', name: 'Cá hú kho tộ', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_18', name: 'Đậu hũ nhồi thịt sốt cà', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_19', name: 'Bò xào hành cần', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_20', name: 'Rau muống xào tỏi', category: 'Món xào', mode: 'weight', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_21', name: 'Cải thìa xào dầu hào', category: 'Món xào', mode: 'weight', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_22', name: 'Canh chua cá lóc', category: 'Món canh', mode: 'note_only', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_23', name: 'Canh bí đỏ thịt bằm', category: 'Món canh', mode: 'note_only', amountPerPortion: 200, unitLabel: 'g' },
  { id: 'lib_24', name: 'Canh khổ qua nhồi thịt', category: 'Món canh', mode: 'note_only', amountPerPortion: 200, unitLabel: 'g' }
];

function createSeedMenuForToday(todayISO) {
  const items = [
    { id: 'seed_1', name: 'Cơm tấm sườn trứng', category: 'Món sáng / Kèm', mode: 'note_only', amountPerPortion: 200, unitLabel: 'g', portions: 0, note: '' },
    { id: 'seed_2', name: 'Gà nướng mật ong', category: 'Món mặn', mode: 'note_only', amountPerPortion: 200, unitLabel: 'g', portions: 0, note: '' },
    { id: 'seed_3', name: 'Bánh mì ốp la', category: 'Món sáng / Kèm', mode: 'note_only', amountPerPortion: 200, unitLabel: 'g', portions: 0, note: '' },
    { id: 'seed_4', name: 'Thịt kho tiêu', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g', portions: 40, note: '' },
    { id: 'seed_5', name: 'Thịt kho trứng', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g', portions: 40, note: '' },
    { id: 'seed_6', name: 'Thịt chiên sả', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g', portions: 35, note: '' },
    { id: 'seed_7', name: 'Sườn sốt me', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g', portions: 35, note: '' },
    { id: 'seed_8', name: 'Gà xào lá giang', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g', portions: 35, note: '' },
    { id: 'seed_9', name: 'Gà kho ngũ quả', category: 'Món mặn', mode: 'note_only', amountPerPortion: 200, unitLabel: 'g', portions: 0, note: '' },
    { id: 'seed_10', name: 'Trứng chiên thịt bằm', category: 'Món mặn', mode: 'count', amountPerPortion: 2, unitLabel: 'trứng', portions: 40, note: '' },
    { id: 'seed_11', name: 'Cá basa kho', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g', portions: 15, note: '' },
    { id: 'seed_12', name: 'Cá nục chiên sả', category: 'Món mặn', mode: 'weight', amountPerPortion: 200, unitLabel: 'g', portions: 15, note: '' },
    { id: 'seed_13', name: 'Canh bầu', category: 'Món canh', mode: 'note_only', amountPerPortion: 200, unitLabel: 'g', portions: 0, note: '' }
  ];

  const stats = computeMenuTotals(items);
  return {
    date: todayISO,
    canteenName: DEFAULT_SETTINGS.canteenName,
    defaultPortions: 35,
    note: '',
    items,
    totalPortions: stats.totalPortions,
    totalGrams: stats.totalGrams,
    updatedAt: new Date().toISOString()
  };
}

function normalizeItem(raw) {
  const mode = raw && (raw.mode === 'count' || raw.mode === 'note_only') ? raw.mode : 'weight';
  const defaultAmt = mode === 'count' ? 2 : 200;
  const amountPerPortion = Math.max(
    0.1,
    Number(raw.amountPerPortion ?? raw.gramsPerPortion ?? defaultAmt) || defaultAmt
  );
  const portions = mode === 'note_only' ? 0 : Math.max(0, Math.round(Number(raw.portions) || 0));
  const unitLabel =
    mode === 'count'
      ? String(raw.unitLabel || 'trứng').trim() || 'trứng'
      : 'g';

  return {
    id: String(raw.id || `dish_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
    name: String(raw.name || '').trim(),
    category: String(raw.category || 'Món mặn').trim(),
    mode,
    amountPerPortion,
    unitLabel,
    portions,
    note: String(raw.note || '').trim()
  };
}

function computeMenuTotals(items) {
  let totalPortions = 0;
  let totalGrams = 0;
  (items || []).forEach((it) => {
    if (it.mode === 'note_only') return;
    const por = Number(it.portions) || 0;
    totalPortions += por;
    if (it.mode === 'weight') {
      totalGrams += (Number(it.amountPerPortion) || 0) * por;
    }
  });
  return {
    totalPortions: Math.round(totalPortions),
    totalGrams: Math.round(totalGrams)
  };
}

// ==========================================================
// BACKEND 1: FILE JSON CỤC BỘ (CHẠY NGAY TRÊN MÁY)
// ==========================================================
function createLocalFileDB() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  function readData() {
    if (!fs.existsSync(LOCAL_DB_FILE)) {
      const todayISO = getTodayISO();
      const initial = {
        settings: { ...DEFAULT_SETTINGS },
        library: DEFAULT_LIBRARY.slice(),
        menus: [createSeedMenuForToday(todayISO)]
      };
      writeData(initial);
      return initial;
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(LOCAL_DB_FILE, 'utf8'));
      return {
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
        library: Array.isArray(parsed.library) && parsed.library.length > 0 ? parsed.library : DEFAULT_LIBRARY.slice(),
        menus: Array.isArray(parsed.menus) ? parsed.menus : []
      };
    } catch (err) {
      const todayISO = getTodayISO();
      const fallback = {
        settings: { ...DEFAULT_SETTINGS },
        library: DEFAULT_LIBRARY.slice(),
        menus: [createSeedMenuForToday(todayISO)]
      };
      writeData(fallback);
      return fallback;
    }
  }

  function writeData(data) {
    const tmpFile = `${LOCAL_DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpFile, LOCAL_DB_FILE);
  }

  return {
    type: 'local-file',
    label: 'Lưu trên máy chủ cục bộ (file dữ liệu)',

    async init() {
      readData();
    },

    async getBootstrap() {
      const data = readData();
      const sortedMenus = [...data.menus].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      return {
        storage: this.type,
        storageLabel: this.label,
        today: getTodayISO(),
        settings: data.settings,
        library: data.library,
        menus: sortedMenus
      };
    },

    async saveSettings(partial) {
      const data = readData();
      data.settings = { ...data.settings, ...partial };
      writeData(data);
      return data.settings;
    },

    async upsertMenu(dateStr, payload) {
      const data = readData();
      const items = (Array.isArray(payload.items) ? payload.items : []).map(normalizeItem);
      const stats = computeMenuTotals(items);
      const record = {
        date: dateStr,
        canteenName: String(payload.canteenName || data.settings.canteenName || DEFAULT_SETTINGS.canteenName).trim(),
        defaultPortions: Math.max(1, Math.round(Number(payload.defaultPortions) || 35)),
        note: String(payload.note || ''),
        items,
        totalPortions: stats.totalPortions,
        totalGrams: stats.totalGrams,
        updatedAt: new Date().toISOString()
      };

      const idx = data.menus.findIndex((m) => m.date === dateStr);
      if (idx >= 0) {
        data.menus[idx] = record;
      } else {
        data.menus.unshift(record);
      }
      data.menus.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      writeData(data);
      return record;
    },

    async deleteMenu(dateStr) {
      const data = readData();
      data.menus = data.menus.filter((m) => m.date !== dateStr);
      writeData(data);
      return { ok: true };
    },

    async addLibraryDish(dish) {
      const data = readData();
      const normalized = normalizeItem(dish);
      const exists = data.library.find(
        (d) => d.name.trim().toLowerCase() === normalized.name.toLowerCase()
      );
      if (exists) {
        return exists;
      }
      const entry = {
        id: normalized.id.startsWith('lib_') ? normalized.id : `lib_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: normalized.name,
        category: normalized.category,
        mode: normalized.mode,
        amountPerPortion: normalized.amountPerPortion,
        unitLabel: normalized.unitLabel
      };
      data.library.unshift(entry);
      writeData(data);
      return entry;
    },

    async deleteLibraryDish(id) {
      const data = readData();
      data.library = data.library.filter((d) => d.id !== id);
      writeData(data);
      return { ok: true };
    },

    async getAllMenus() {
      const data = readData();
      return [...data.menus].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    }
  };
}

// ==========================================================
// BACKEND 2: POSTGRESQL (TỰ ĐỘNG BẬT KHI UP LÊN RAILWAY)
// ==========================================================
function createPostgresDB(connectionString) {
  const { Pool } = require('pg');
  const wantsSsl =
    /sslmode=(require|verify-ca|verify-full)/i.test(connectionString) ||
    process.env.PGSSLMODE === 'require';
  const pool = new Pool({
    connectionString,
    ssl: wantsSsl ? { rejectUnauthorized: false } : false
  });

  return {
    type: 'postgres',
    label: 'Cơ sở dữ liệu đám mây (PostgreSQL)',

    async init() {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS canteen_settings (
          key TEXT PRIMARY KEY,
          value JSONB NOT NULL,
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS canteen_library (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          category TEXT NOT NULL,
          mode TEXT NOT NULL DEFAULT 'weight',
          amount_per_portion NUMERIC NOT NULL DEFAULT 200,
          unit_label TEXT NOT NULL DEFAULT 'g',
          sort_order INT NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ DEFAULT NOW()
        );
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS canteen_menus (
          menu_date TEXT PRIMARY KEY,
          canteen_name TEXT NOT NULL,
          default_portions INT NOT NULL DEFAULT 35,
          note TEXT NOT NULL DEFAULT '',
          items JSONB NOT NULL DEFAULT '[]'::jsonb,
          total_portions INT NOT NULL DEFAULT 0,
          total_grams INT NOT NULL DEFAULT 0,
          updated_at TIMESTAMPTZ DEFAULT NOW()
        );
      `);

      // Khởi tạo dữ liệu mẫu lần đầu nếu database còn trống
      const libCount = await pool.query('SELECT COUNT(*)::int AS cnt FROM canteen_library');
      if (libCount.rows[0].cnt === 0) {
        for (let i = 0; i < DEFAULT_LIBRARY.length; i++) {
          const d = DEFAULT_LIBRARY[i];
          await pool.query(
            `INSERT INTO canteen_library (id, name, category, mode, amount_per_portion, unit_label, sort_order)
             VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING`,
            [d.id, d.name, d.category, d.mode, d.amountPerPortion, d.unitLabel, i]
          );
        }
      }

      const menuCount = await pool.query('SELECT COUNT(*)::int AS cnt FROM canteen_menus');
      if (menuCount.rows[0].cnt === 0) {
        const seed = createSeedMenuForToday(getTodayISO());
        await this.upsertMenu(seed.date, seed);
      }
    },

    async getBootstrap() {
      const settingsRes = await pool.query(`SELECT value FROM canteen_settings WHERE key = 'app'`);
      const settings = {
        ...DEFAULT_SETTINGS,
        ...(settingsRes.rows[0] ? settingsRes.rows[0].value : {})
      };

      const libRes = await pool.query(
        `SELECT id, name, category, mode, amount_per_portion, unit_label
         FROM canteen_library ORDER BY sort_order ASC, created_at DESC`
      );
      const library = libRes.rows.map((r) => ({
        id: r.id,
        name: r.name,
        category: r.category,
        mode: r.mode,
        amountPerPortion: Number(r.amount_per_portion),
        unitLabel: r.unit_label
      }));

      const menus = await this.getAllMenus();

      return {
        storage: this.type,
        storageLabel: this.label,
        today: getTodayISO(),
        settings,
        library,
        menus
      };
    },

    async saveSettings(partial) {
      const cur = await pool.query(`SELECT value FROM canteen_settings WHERE key = 'app'`);
      const merged = {
        ...DEFAULT_SETTINGS,
        ...(cur.rows[0] ? cur.rows[0].value : {}),
        ...partial
      };
      await pool.query(
        `INSERT INTO canteen_settings (key, value, updated_at)
         VALUES ('app', $1::jsonb, NOW())
         ON CONFLICT (key) DO UPDATE SET value = $1::jsonb, updated_at = NOW()`,
        [JSON.stringify(merged)]
      );
      return merged;
    },

    async upsertMenu(dateStr, payload) {
      const items = (Array.isArray(payload.items) ? payload.items : []).map(normalizeItem);
      const stats = computeMenuTotals(items);
      const canteenName = String(payload.canteenName || DEFAULT_SETTINGS.canteenName).trim();
      const defaultPortions = Math.max(1, Math.round(Number(payload.defaultPortions) || 35));
      const note = String(payload.note || '');

      const res = await pool.query(
        `INSERT INTO canteen_menus (menu_date, canteen_name, default_portions, note, items, total_portions, total_grams, updated_at)
         VALUES ($1, $2, $3, $4, $5::jsonb, $6, $7, NOW())
         ON CONFLICT (menu_date) DO UPDATE SET
           canteen_name = EXCLUDED.canteen_name,
           default_portions = EXCLUDED.default_portions,
           note = EXCLUDED.note,
           items = EXCLUDED.items,
           total_portions = EXCLUDED.total_portions,
           total_grams = EXCLUDED.total_grams,
           updated_at = NOW()
         RETURNING updated_at`,
        [dateStr, canteenName, defaultPortions, note, JSON.stringify(items), stats.totalPortions, stats.totalGrams]
      );

      return {
        date: dateStr,
        canteenName,
        defaultPortions,
        note,
        items,
        totalPortions: stats.totalPortions,
        totalGrams: stats.totalGrams,
        updatedAt: res.rows[0].updated_at
      };
    },

    async deleteMenu(dateStr) {
      await pool.query('DELETE FROM canteen_menus WHERE menu_date = $1', [dateStr]);
      return { ok: true };
    },

    async addLibraryDish(dish) {
      const normalized = normalizeItem(dish);
      const existing = await pool.query(
        'SELECT id, name, category, mode, amount_per_portion, unit_label FROM canteen_library WHERE LOWER(name) = LOWER($1) LIMIT 1',
        [normalized.name]
      );
      if (existing.rows.length > 0) {
        const r = existing.rows[0];
        return {
          id: r.id,
          name: r.name,
          category: r.category,
          mode: r.mode,
          amountPerPortion: Number(r.amount_per_portion),
          unitLabel: r.unit_label
        };
      }
      const id = `lib_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await pool.query(
        `INSERT INTO canteen_library (id, name, category, mode, amount_per_portion, unit_label, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6, -1)`,
        [id, normalized.name, normalized.category, normalized.mode, normalized.amountPerPortion, normalized.unitLabel]
      );
      return {
        id,
        name: normalized.name,
        category: normalized.category,
        mode: normalized.mode,
        amountPerPortion: normalized.amountPerPortion,
        unitLabel: normalized.unitLabel
      };
    },

    async deleteLibraryDish(id) {
      await pool.query('DELETE FROM canteen_library WHERE id = $1', [id]);
      return { ok: true };
    },

    async getAllMenus() {
      const res = await pool.query(
        `SELECT menu_date, canteen_name, default_portions, note, items, total_portions, total_grams, updated_at
         FROM canteen_menus ORDER BY menu_date DESC LIMIT 365`
      );
      return res.rows.map((r) => ({
        date: r.menu_date,
        canteenName: r.canteen_name,
        defaultPortions: Number(r.default_portions),
        note: r.note || '',
        items: Array.isArray(r.items) ? r.items : [],
        totalPortions: Number(r.total_portions),
        totalGrams: Number(r.total_grams),
        updatedAt: r.updated_at
      }));
    }
  };
}

function createDatabase() {
  if (process.env.DATABASE_URL) {
    return createPostgresDB(process.env.DATABASE_URL);
  }
  return createLocalFileDB();
}

module.exports = {
  createDatabase,
  DEFAULT_LIBRARY,
  DEFAULT_SETTINGS,
  createSeedMenuForToday,
  getTodayISO
};
