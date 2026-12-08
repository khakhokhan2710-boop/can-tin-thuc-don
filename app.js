/* ==========================================================
   APP.JS — LOGIC LÊN THỰC ĐƠN CĂN TIN & LƯU TRỮ DỮ LIỆU
   Hỗ trợ:
   - Tính 2 chiều Số kg <-> Số phần (mặc định 200g/phần)
   - Tính theo đơn vị đếm (VD: 2 trứng/phần = 80 trứng / 40 phần)
   - Món chỉ ghi tên (VD: Cơm tấm, Bánh mì, Canh bầu)
   - Tự động lưu lên máy chủ (PostgreSQL / file dữ liệu) + dự phòng offline
   - Rà soát lịch sử theo tháng / tìm món / xuất file Excel CSV
   ========================================================== */

(function () {
  const STORAGE_KEYS = {
    SETTINGS: 'cantin_v2_settings',
    LIBRARY: 'cantin_v2_library',
    MENUS: 'cantin_v2_menus'
  };

  function getTodayOffsetISO(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + (offsetDays || 0));
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  // Dữ liệu dự phòng khi mở file offline không qua server
  const FALLBACK_LIBRARY = [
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

  function buildFallbackSeedMenu(todayISO) {
    return {
      date: todayISO,
      canteenName: 'CĂN TIN CƠM TRƯA',
      defaultPortions: 35,
      note: '',
      items: [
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
      ],
      updatedAt: new Date().toISOString()
    };
  }

  function safeLoadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeSaveJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
      // ignore
    }
  }

  function makeId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  // -------- TRẠNG THÁI ỨNG DỤNG --------
  const state = {
    serverConnected: false,
    storageType: 'offline',
    activeTab: 'planner',
    fontSize: 'large',
    canteenName: 'CĂN TIN CƠM TRƯA',
    date: getTodayOffsetISO(0),
    defaultPortions: 35,
    items: [],
    note: '',
    exportMode: 'shopping',
    addMode: 'weight',
    selectedAddCategory: 'Món mặn',
    quickPickFilter: 'Tất cả',
    libraryFilter: 'Tất cả',
    historyMonth: 'ALL',
    historySearch: '',
    library: [],
    menus: [] // danh sách tất cả thực đơn đã lưu theo ngày
  };

  // -------- DOM --------
  const dom = {
    headerCanteenTitle: document.getElementById('headerCanteenTitle'),
    syncStatusPill: document.getElementById('syncStatusPill'),
    fontBtns: document.querySelectorAll('.font-btn'),
    tabBtns: document.querySelectorAll('.tab-btn'),
    tabPanels: {
      planner: document.getElementById('tab-planner'),
      library: document.getElementById('tab-library'),
      history: document.getElementById('tab-history')
    },
    historyCountBadge: document.getElementById('historyCountBadge'),

    // Bước 1
    menuDateInput: document.getElementById('menuDateInput'),
    menuDateReadable: document.getElementById('menuDateReadable'),
    btnDateToday: document.getElementById('btnDateToday'),
    btnDateTomorrow: document.getElementById('btnDateTomorrow'),
    btnDateNext2: document.getElementById('btnDateNext2'),
    defaultPortionsInput: document.getElementById('defaultPortionsInput'),
    btnPortionsMinus5: document.getElementById('btnPortionsMinus5'),
    btnPortionsMinus1: document.getElementById('btnPortionsMinus1'),
    btnPortionsPlus1: document.getElementById('btnPortionsPlus1'),
    btnPortionsPlus5: document.getElementById('btnPortionsPlus5'),
    portionPresetBtns: document.querySelectorAll('.portion-preset'),

    // Bước 2
    addDishForm: document.getElementById('addDishForm'),
    dishModeBtns: document.querySelectorAll('.dish-mode-btn'),
    dishNameInput: document.getElementById('dishNameInput'),
    addWeightAmtGroup: document.getElementById('addWeightAmtGroup'),
    dishGramInput: document.getElementById('dishGramInput'),
    addCountAmtGroup: document.getElementById('addCountAmtGroup'),
    dishCountPerPortionInput: document.getElementById('dishCountPerPortionInput'),
    addCountUnitGroup: document.getElementById('addCountUnitGroup'),
    dishUnitLabelInput: document.getElementById('dishUnitLabelInput'),
    addPortionsGroup: document.getElementById('addPortionsGroup'),
    dishPortionsInput: document.getElementById('dishPortionsInput'),
    quickGramArea: document.getElementById('quickGramArea'),
    addCalcPreview: document.getElementById('addCalcPreview'),
    gramPresetBtns: document.querySelectorAll('.gram-preset'),
    catPillBtns: document.querySelectorAll('.cat-pill'),
    saveToLibraryCheck: document.getElementById('saveToLibraryCheck'),
    quickPickFilters: document.getElementById('quickPickFilters'),
    quickPickGrid: document.getElementById('quickPickGrid'),

    // Bước 3
    autoSaveStatus: document.getElementById('autoSaveStatus'),
    btnCopyFromLatest: document.getElementById('btnCopyFromLatest'),
    btnClearMenu: document.getElementById('btnClearMenu'),
    summaryTotalPortions: document.getElementById('summaryTotalPortions'),
    summaryTotalWeight: document.getElementById('summaryTotalWeight'),
    summaryExtraUnits: document.getElementById('summaryExtraUnits'),
    summaryDishCount: document.getElementById('summaryDishCount'),
    menuItemsContainer: document.getElementById('menuItemsContainer'),
    shoppingNoteInput: document.getElementById('shoppingNoteInput'),
    canteenNameInput: document.getElementById('canteenNameInput'),

    // Bước 4
    exportSection: document.getElementById('exportSection'),
    btnModeShopping: document.getElementById('btnModeShopping'),
    btnModeMenu: document.getElementById('btnModeMenu'),
    btnDownloadImage: document.getElementById('btnDownloadImage'),
    btnShareImage: document.getElementById('btnShareImage'),
    btnCopyImage: document.getElementById('btnCopyImage'),
    btnSaveHistory: document.getElementById('btnSaveHistory'),
    downloadGuideBox: document.getElementById('downloadGuideBox'),
    menuPreviewCanvas: document.getElementById('menuPreviewCanvas'),

    // Tab 2: Kho món
    libraryAddForm: document.getElementById('libraryAddForm'),
    libDishName: document.getElementById('libDishName'),
    libDishMode: document.getElementById('libDishMode'),
    libAmountGroup: document.getElementById('libAmountGroup'),
    libAmountLabel: document.getElementById('libAmountLabel'),
    libDishAmount: document.getElementById('libDishAmount'),
    libUnitGroup: document.getElementById('libUnitGroup'),
    libDishUnit: document.getElementById('libDishUnit'),
    libDishCategory: document.getElementById('libDishCategory'),
    libraryFilters: document.getElementById('libraryFilters'),
    libraryListContainer: document.getElementById('libraryListContainer'),

    // Tab 3: Lịch sử & Rà soát
    btnExportCsv: document.getElementById('btnExportCsv'),
    historyMonthFilter: document.getElementById('historyMonthFilter'),
    historySearchInput: document.getElementById('historySearchInput'),
    auditDayCount: document.getElementById('auditDayCount'),
    auditTotalPortions: document.getElementById('auditTotalPortions'),
    auditTotalKg: document.getElementById('auditTotalKg'),
    historyListContainer: document.getElementById('historyListContainer'),

    // Floating bar, Toast, Modal
    floatingBar: document.getElementById('floatingBar'),
    floatingSummary: document.getElementById('floatingSummary'),
    btnJumpToExport: document.getElementById('btnJumpToExport'),
    toastMessage: document.getElementById('toastMessage'),
    confirmModal: document.getElementById('confirmModal'),
    confirmModalTitle: document.getElementById('confirmModalTitle'),
    confirmModalDesc: document.getElementById('confirmModalDesc'),
    btnModalCancel: document.getElementById('btnModalCancel'),
    btnModalConfirm: document.getElementById('btnModalConfirm')
  };

  // -------- GỌI API BACKEND + DỰ PHÒNG LOCALSTORAGE --------
  const IS_STATIC_HOST = /\.github\.io$/i.test(window.location.hostname || '');

  async function apiRequest(url, options) {
    if (!window.location.protocol.startsWith('http') || IS_STATIC_HOST) {
      throw new Error('static-host-mode');
    }
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
  }

  function updateSyncPill() {
    if (state.serverConnected) {
      dom.syncStatusPill.className = 'sync-pill online';
      dom.syncStatusPill.textContent =
        state.storageType === 'postgres'
          ? '🟢 Lưu đám mây (PostgreSQL)'
          : '🟢 Đang lưu dữ liệu trên máy chủ';
    } else {
      dom.syncStatusPill.className = 'sync-pill local';
      dom.syncStatusPill.textContent = '💾 Chế độ lưu trên trình duyệt';
    }
  }

  function cacheAllLocally() {
    safeSaveJSON(STORAGE_KEYS.SETTINGS, {
      canteenName: state.canteenName,
      fontSize: state.fontSize,
      lastPortions: state.defaultPortions
    });
    safeSaveJSON(STORAGE_KEYS.LIBRARY, state.library);
    safeSaveJSON(STORAGE_KEYS.MENUS, state.menus);
  }

  function buildCurrentMenuRecord() {
    const summary = window.CanTinExport.summarizeItems(state.items);
    return {
      date: state.date,
      canteenName: state.canteenName,
      defaultPortions: state.defaultPortions,
      note: state.note,
      items: state.items.map((it) => ({ ...it })),
      totalPortions: summary.totalPortions,
      totalGrams: summary.totalGrams,
      updatedAt: new Date().toISOString()
    };
  }

  function upsertMenuInState(record) {
    const idx = state.menus.findIndex((m) => m.date === record.date);
    if (idx >= 0) {
      state.menus[idx] = record;
    } else {
      state.menus.unshift(record);
    }
    state.menus.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    updateHistoryBadge();
    cacheAllLocally();
  }

  let saveTimer = null;
  function scheduleAutoSave(immediate) {
    const record = buildCurrentMenuRecord();
    if (state.items.length > 0 || state.note.trim()) {
      upsertMenuInState(record);
    } else {
      cacheAllLocally();
    }

    dom.autoSaveStatus.textContent = '⏳ Đang lưu dữ liệu...';
    clearTimeout(saveTimer);

    const doSave = async () => {
      const latestRecord = buildCurrentMenuRecord();
      if (latestRecord.items.length > 0 || latestRecord.note.trim()) {
        upsertMenuInState(latestRecord);
      }

      if (state.serverConnected) {
        try {
          if (latestRecord.items.length > 0 || latestRecord.note.trim()) {
            await apiRequest(`/api/menus/${latestRecord.date}`, {
              method: 'PUT',
              body: JSON.stringify(latestRecord)
            });
          }
          const now = new Date();
          const hh = String(now.getHours()).padStart(2, '0');
          const mm = String(now.getMinutes()).padStart(2, '0');
          dom.autoSaveStatus.textContent = `✓ Đã lưu vào dữ liệu lúc ${hh}:${mm}`;
        } catch (err) {
          dom.autoSaveStatus.textContent = '✓ Đã lưu tạm trên máy';
        }
      } else {
        dom.autoSaveStatus.textContent = '✓ Đã lưu trên trình duyệt';
      }
    };

    if (immediate) {
      return doSave();
    }
    saveTimer = setTimeout(doSave, 450);
  }

  let settingsTimer = null;
  function persistSettings() {
    cacheAllLocally();
    if (!state.serverConnected) return;
    clearTimeout(settingsTimer);
    settingsTimer = setTimeout(() => {
      apiRequest('/api/settings', {
        method: 'PUT',
        body: JSON.stringify({
          canteenName: state.canteenName,
          fontSize: state.fontSize,
          lastPortions: state.defaultPortions
        })
      }).catch(() => {});
    }, 350);
  }

  // -------- TOAST & MODAL XÁC NHẬN --------
  let toastTimer = null;
  function showToast(message) {
    dom.toastMessage.textContent = message;
    dom.toastMessage.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      dom.toastMessage.hidden = true;
    }, 3200);
  }

  let confirmCallback = null;
  function askConfirm(title, desc, confirmText, onConfirm) {
    dom.confirmModalTitle.textContent = title;
    dom.confirmModalDesc.textContent = desc;
    dom.btnModalConfirm.textContent = confirmText || 'Đồng ý';
    confirmCallback = onConfirm;
    dom.confirmModal.hidden = false;
  }

  function closeConfirmModal() {
    dom.confirmModal.hidden = true;
    confirmCallback = null;
  }

  dom.btnModalCancel.addEventListener('click', closeConfirmModal);
  dom.confirmModal.addEventListener('click', (e) => {
    if (e.target === dom.confirmModal) closeConfirmModal();
  });
  dom.btnModalConfirm.addEventListener('click', () => {
    const fn = confirmCallback;
    closeConfirmModal();
    if (typeof fn === 'function') fn();
  });

  // -------- CỠ CHỮ & CHUYỂN TAB --------
  function applyFontSize(size, shouldSave) {
    state.fontSize = size || 'large';
    document.body.classList.remove('font-normal', 'font-large', 'font-xlarge');
    document.body.classList.add(`font-${state.fontSize}`);
    dom.fontBtns.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.size === state.fontSize);
    });
    if (shouldSave) persistSettings();
  }

  dom.fontBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      applyFontSize(btn.dataset.size, true);
      showToast(`Đã đổi sang cỡ chữ: ${btn.textContent}`);
    });
  });

  function switchTab(tabName) {
    state.activeTab = tabName;
    dom.tabBtns.forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    Object.keys(dom.tabPanels).forEach((key) => {
      dom.tabPanels[key].hidden = key !== tabName;
    });
    updateFloatingBar();
    if (tabName === 'planner') {
      renderCanvasPreview();
    } else if (tabName === 'library') {
      renderLibraryTab();
    } else if (tabName === 'history') {
      populateHistoryMonthOptions();
      renderHistoryTab();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  dom.tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // -------- BƯỚC 1: NGÀY THÁNG & SỐ PHẦN MẶC ĐỊNH --------
  function renderDateUI() {
    dom.menuDateInput.value = state.date;
    dom.menuDateReadable.textContent = window.CanTinExport.formatDateVietnamese(state.date);

    const today = getTodayOffsetISO(0);
    const tomorrow = getTodayOffsetISO(1);
    const next2 = getTodayOffsetISO(2);
    dom.btnDateToday.classList.toggle('active', state.date === today);
    dom.btnDateTomorrow.classList.toggle('active', state.date === tomorrow);
    dom.btnDateNext2.classList.toggle('active', state.date === next2);
  }

  function loadMenuForDate(isoDate, announce) {
    state.date = isoDate;
    const saved = state.menus.find((m) => m.date === isoDate);
    if (saved) {
      state.items = (saved.items || []).map((it) => ({ ...it }));
      state.note = saved.note || '';
      state.defaultPortions = Number(saved.defaultPortions) || state.defaultPortions;
      dom.shoppingNoteInput.value = state.note;
      if (announce) {
        showToast(`📂 Đã mở thực đơn đã lưu ngày ${window.CanTinExport.formatDateShort(isoDate)}`);
      }
    } else {
      state.items = [];
      state.note = '';
      dom.shoppingNoteInput.value = '';
      if (announce) {
        showToast(`📝 Bắt đầu thực đơn mới cho ${window.CanTinExport.formatDateVietnamese(isoDate)}`);
      }
    }

    renderDateUI();
    renderPortionsUI();
    renderQuickPickGrid();
    renderMenuItemsList();
    updateTotalsAndCanvas();
  }

  function switchDate(isoDate) {
    if (!isoDate || isoDate === state.date) return;
    if (state.items.length > 0 || state.note.trim()) {
      scheduleAutoSave(true);
    }
    loadMenuForDate(isoDate, true);
  }

  dom.btnDateToday.addEventListener('click', () => switchDate(getTodayOffsetISO(0)));
  dom.btnDateTomorrow.addEventListener('click', () => switchDate(getTodayOffsetISO(1)));
  dom.btnDateNext2.addEventListener('click', () => switchDate(getTodayOffsetISO(2)));
  dom.menuDateInput.addEventListener('change', (e) => {
    if (e.target.value) switchDate(e.target.value);
  });

  function renderPortionsUI() {
    dom.defaultPortionsInput.value = state.defaultPortions;
    dom.dishPortionsInput.value = state.defaultPortions;
    dom.portionPresetBtns.forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.portions) === Number(state.defaultPortions));
    });
    updateAddCalcPreview();
  }

  function setDefaultPortions(newVal) {
    const clean = Math.max(1, Math.min(5000, Math.round(Number(newVal) || 1)));
    state.defaultPortions = clean;
    persistSettings();
    renderPortionsUI();
  }

  dom.btnPortionsMinus5.addEventListener('click', () => setDefaultPortions(state.defaultPortions - 5));
  dom.btnPortionsMinus1.addEventListener('click', () => setDefaultPortions(state.defaultPortions - 1));
  dom.btnPortionsPlus1.addEventListener('click', () => setDefaultPortions(state.defaultPortions + 1));
  dom.btnPortionsPlus5.addEventListener('click', () => setDefaultPortions(state.defaultPortions + 5));
  dom.defaultPortionsInput.addEventListener('change', (e) => setDefaultPortions(e.target.value));

  dom.portionPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setDefaultPortions(Number(btn.dataset.portions));
      showToast(`Số phần mặc định cho món mới: ${btn.dataset.portions} phần`);
    });
  });

  // -------- BƯỚC 2: THÊM MÓN & CHỌN NHANH --------
  function updateAddModeUI() {
    const m = state.addMode;
    dom.dishModeBtns.forEach((b) => b.classList.toggle('active', b.dataset.mode === m));
    dom.addWeightAmtGroup.hidden = m !== 'weight';
    dom.quickGramArea.hidden = m !== 'weight';
    dom.addCountAmtGroup.hidden = m !== 'count';
    dom.addCountUnitGroup.hidden = m !== 'count';
    dom.addPortionsGroup.hidden = m === 'note_only';
    updateAddCalcPreview();
  }

  function updateAddCalcPreview() {
    const grams = Number(dom.dishGramInput.value) || 200;
    const por = Number(dom.dishPortionsInput.value) || state.defaultPortions;
    const totalG = grams * por;
    dom.addCalcPreview.textContent = `→ ${window.CanTinExport.formatWeightMain(totalG)} (${por} phần)`;
  }

  dom.dishModeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.addMode = btn.dataset.mode;
      updateAddModeUI();
    });
  });

  function syncGramPresetHighlight() {
    const cur = Number(dom.dishGramInput.value);
    dom.gramPresetBtns.forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.gram) === cur);
    });
    updateAddCalcPreview();
  }

  dom.gramPresetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      dom.dishGramInput.value = btn.dataset.gram;
      syncGramPresetHighlight();
    });
  });

  dom.dishGramInput.addEventListener('input', syncGramPresetHighlight);
  dom.dishPortionsInput.addEventListener('input', updateAddCalcPreview);

  dom.catPillBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedAddCategory = btn.dataset.cat;
      dom.catPillBtns.forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  function addDishToMenu({ name, category, mode, amountPerPortion, unitLabel, portions }) {
    const cleanName = String(name || '').trim();
    if (!cleanName) {
      showToast('⚠️ Ba hãy nhập tên món ăn trước nhé!');
      dom.dishNameInput.focus();
      return false;
    }

    const cleanMode = mode === 'count' || mode === 'note_only' ? mode : 'weight';
    const cleanAmt =
      cleanMode === 'count'
        ? Math.max(0.5, Number(amountPerPortion) || 2)
        : Math.max(10, Math.round(Number(amountPerPortion) || 200));
    const cleanPor =
      cleanMode === 'note_only'
        ? 0
        : Math.max(1, Math.round(Number(portions) || state.defaultPortions));
    const cleanUnit = cleanMode === 'count' ? (String(unitLabel || 'trứng').trim() || 'trứng') : 'g';

    state.items.push({
      id: makeId('dish'),
      name: cleanName,
      category: category || 'Món mặn',
      mode: cleanMode,
      amountPerPortion: cleanAmt,
      unitLabel: cleanUnit,
      portions: cleanPor,
      note: ''
    });

    renderQuickPickGrid();
    renderMenuItemsList();
    updateTotalsAndCanvas();
    scheduleAutoSave(false);

    if (cleanMode === 'note_only') {
      showToast(`✅ Đã thêm món: ${cleanName}`);
    } else if (cleanMode === 'count') {
      showToast(`✅ Đã thêm: ${cleanName} (${round2(cleanAmt * cleanPor)} ${cleanUnit} — ${cleanPor} phần)`);
    } else {
      showToast(
        `✅ Đã thêm: ${cleanName} (${window.CanTinExport.formatWeightMain(cleanAmt * cleanPor)} — ${cleanPor} phần)`
      );
    }
    return true;
  }

  async function ensureInLibrary(dishObj) {
    const lower = dishObj.name.trim().toLowerCase();
    const exists = state.library.some((d) => d.name.trim().toLowerCase() === lower);
    if (exists) return;

    const entry = {
      id: makeId('lib'),
      name: dishObj.name.trim(),
      category: dishObj.category || 'Món mặn',
      mode: dishObj.mode || 'weight',
      amountPerPortion: dishObj.amountPerPortion || 200,
      unitLabel: dishObj.unitLabel || 'g'
    };

    state.library.unshift(entry);
    cacheAllLocally();
    renderQuickPickGrid();

    if (state.serverConnected) {
      try {
        const res = await apiRequest('/api/library', {
          method: 'POST',
          body: JSON.stringify(entry)
        });
        if (res && res.dish && res.dish.id) {
          entry.id = res.dish.id;
          cacheAllLocally();
        }
      } catch (e) {
        // giữ cục bộ
      }
    }
  }

  dom.addDishForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = dom.dishNameInput.value.trim();
    const mode = state.addMode;
    const category = state.selectedAddCategory;
    const amountPerPortion =
      mode === 'count'
        ? Number(dom.dishCountPerPortionInput.value) || 2
        : Number(dom.dishGramInput.value) || 200;
    const unitLabel = mode === 'count' ? dom.dishUnitLabelInput.value.trim() || 'trứng' : 'g';
    const portions = mode === 'note_only' ? 0 : Number(dom.dishPortionsInput.value) || state.defaultPortions;

    if (addDishToMenu({ name, category, mode, amountPerPortion, unitLabel, portions })) {
      if (dom.saveToLibraryCheck.checked) {
        ensureInLibrary({ name, category, mode, amountPerPortion, unitLabel });
      }
      dom.dishNameInput.value = '';
      dom.dishGramInput.value = '200';
      dom.dishPortionsInput.value = state.defaultPortions;
      syncGramPresetHighlight();
      dom.dishNameInput.focus();
    }
  });

  // Bộ lọc chọn nhanh món quen
  dom.quickPickFilters.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    state.quickPickFilter = btn.dataset.filter;
    dom.quickPickFilters.querySelectorAll('.filter-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    renderQuickPickGrid();
  });

  function getDishMetaLabel(dish) {
    if (dish.mode === 'note_only') return 'Chỉ ghi thực đơn';
    if (dish.mode === 'count') return `${dish.amountPerPortion || 2} ${dish.unitLabel || 'trứng'} / phần`;
    return `${dish.amountPerPortion || 200}g / phần`;
  }

  function renderQuickPickGrid() {
    const filtered =
      state.quickPickFilter === 'Tất cả'
        ? state.library
        : state.library.filter((d) => d.category === state.quickPickFilter);

    const addedNamesLower = new Set(state.items.map((it) => it.name.trim().toLowerCase()));

    if (filtered.length === 0) {
      dom.quickPickGrid.innerHTML = `<p style="color:#5C5549;font-weight:700;">Chưa có món nào thuộc nhóm này trong Kho Món Quen.</p>`;
      return;
    }

    dom.quickPickGrid.innerHTML = '';
    filtered.forEach((dish) => {
      const isAdded = addedNamesLower.has(dish.name.trim().toLowerCase());
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `quick-dish-btn${isAdded ? ' already-added' : ''}`;
      btn.innerHTML = `
        <span class="quick-dish-name">${escapeHtml(dish.name)}</span>
        <span class="quick-dish-meta">
          <span>${escapeHtml(getDishMetaLabel(dish))}</span>
          ${isAdded ? '<span class="added-tag">✓ Đã chọn</span>' : '<span>+ Bấm thêm</span>'}
        </span>
      `;
      btn.addEventListener('click', () => {
        addDishToMenu({
          name: dish.name,
          category: dish.category,
          mode: dish.mode || 'weight',
          amountPerPortion: dish.amountPerPortion || 200,
          unitLabel: dish.unitLabel || 'g',
          portions: state.defaultPortions
        });
      });
      dom.quickPickGrid.appendChild(btn);
    });
  }

  // -------- BƯỚC 3: DANH SÁCH THỰC ĐƠN ĐÃ CHỌN --------
  function getCategoryCssClass(category) {
    if (category === 'Món xào') return 'cat-xao';
    if (category === 'Món canh') return 'cat-canh';
    if (category === 'Món sáng / Kèm' || category === 'Khác') return 'cat-sang';
    return 'cat-man';
  }

  function formatWeightBanner(item) {
    const grams = Number(item.amountPerPortion) || 200;
    const por = Number(item.portions) || 0;
    const totalG = grams * por;
    return {
      left: `Định lượng ${window.CanTinExport.formatNumberVi(grams)}g / phần:`,
      right: `${window.CanTinExport.formatWeightMain(totalG)}  —  ${window.CanTinExport.formatNumberVi(por)} phần`
    };
  }

  function formatCountBanner(item) {
    const per = Number(item.amountPerPortion) || 2;
    const por = Number(item.portions) || 0;
    const unit = (item.unitLabel || 'trứng').trim() || 'trứng';
    return {
      left: `Định lượng ${window.CanTinExport.formatDecimalVi(per)} ${unit} / phần:`,
      right: `${window.CanTinExport.formatDecimalVi(per * por)} ${unit}  —  ${window.CanTinExport.formatNumberVi(por)} phần`
    };
  }

  function renderMenuItemsList() {
    dom.btnClearMenu.hidden = state.items.length === 0;
    const hasOtherSavedDay = state.menus.some((m) => m.date !== state.date && (m.items || []).length > 0);
    dom.btnCopyFromLatest.hidden = !(state.items.length === 0 && hasOtherSavedDay);

    if (state.items.length === 0) {
      dom.menuItemsContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🍲</div>
          <strong>Chưa có món nào cho ngày này</strong>
          <p>Ba hãy chọn nhanh món ở <strong>Bước 2</strong> hoặc bấm <strong>"Chép từ ngày gần nhất"</strong> để lên thực đơn nhanh hơn nhé!</p>
        </div>
      `;
      return;
    }

    dom.menuItemsContainer.innerHTML = '';

    state.items.forEach((item, index) => {
      const card = document.createElement('div');
      card.className = `dish-card ${getCategoryCssClass(item.category)}`;
      card.dataset.id = item.id;

      const itemMode = item.mode || 'weight';
      let bodyHtml = '';

      if (itemMode === 'note_only') {
        bodyHtml = `
          <div class="note-only-strip">
            <span class="note-only-text">📋 Món ghi thực đơn (chưa tính kg / số phần)</span>
            <button type="button" class="switch-mode-mini-btn btn-switch-to-weight">⚖️ Bật tính kg / phần</button>
          </div>
        `;
      } else if (itemMode === 'count') {
        const banner = formatCountBanner(item);
        bodyHtml = `
          <div class="dish-controls-grid">
            <div class="mini-control-box">
              <div class="unit-inline-row">
                <span class="mini-control-label">🥚 Định lượng / phần:</span>
                <input type="text" class="unit-inline-input input-item-unit" value="${escapeHtml(item.unitLabel || 'trứng')}" aria-label="Tên đơn vị" />
              </div>
              <div class="mini-stepper">
                <button type="button" class="mini-step-btn minus btn-amt-minus">−1</button>
                <input type="number" class="mini-num-input input-item-amt" value="${item.amountPerPortion}" min="1" max="100" step="1" inputmode="numeric" />
                <button type="button" class="mini-step-btn plus btn-amt-plus">+1</button>
              </div>
            </div>

            <div class="mini-control-box">
              <span class="mini-control-label">🍱 Số phần món này:</span>
              <div class="mini-stepper">
                <button type="button" class="mini-step-btn minus btn-por-minus">−5</button>
                <input type="number" class="mini-num-input input-item-portions" value="${item.portions}" min="0" max="5000" inputmode="numeric" />
                <button type="button" class="mini-step-btn plus btn-por-plus">+5</button>
              </div>
            </div>
          </div>

          <div class="dish-total-banner">
            <span class="dish-total-left">${banner.left}</span>
            <span class="dish-total-kg">${banner.right}</span>
          </div>
        `;
      } else {
        // Chế độ tính 2 chiều Số kg <-> Số phần (mặc định 200g/phần)
        const kgVal = round2(((Number(item.amountPerPortion) || 200) * (Number(item.portions) || 0)) / 1000);
        const banner = formatWeightBanner(item);
        bodyHtml = `
          <div class="dish-controls-grid three-cols">
            <div class="mini-control-box">
              <span class="mini-control-label">⚖️ Số kg mua:</span>
              <div class="mini-stepper">
                <button type="button" class="mini-step-btn minus btn-kg-minus">−1</button>
                <input type="number" class="mini-num-input input-item-kg" value="${kgVal}" min="0" max="1000" step="0.5" inputmode="decimal" aria-label="Số kg cần mua" />
                <button type="button" class="mini-step-btn plus btn-kg-plus">+1</button>
              </div>
            </div>

            <div class="mini-control-box">
              <span class="mini-control-label">🍱 Số phần ăn:</span>
              <div class="mini-stepper">
                <button type="button" class="mini-step-btn minus btn-por-minus">−5</button>
                <input type="number" class="mini-num-input input-item-portions" value="${item.portions}" min="0" max="5000" inputmode="numeric" aria-label="Số phần món này" />
                <button type="button" class="mini-step-btn plus btn-por-plus">+5</button>
              </div>
            </div>

            <div class="mini-control-box">
              <span class="mini-control-label">📏 Gram / 1 phần:</span>
              <div class="mini-stepper">
                <button type="button" class="mini-step-btn minus btn-gram-minus">−50</button>
                <input type="number" class="mini-num-input input-item-gram" value="${item.amountPerPortion}" min="10" max="5000" step="10" inputmode="numeric" aria-label="Gram mỗi phần" />
                <button type="button" class="mini-step-btn plus btn-gram-plus">+50</button>
              </div>
            </div>
          </div>

          <div class="dish-total-banner">
            <span class="dish-total-left">${banner.left}</span>
            <span class="dish-total-kg">${banner.right}</span>
          </div>
        `;
      }

      card.innerHTML = `
        <div class="dish-card-top">
          <div class="dish-title-wrap">
            <span class="dish-index">${index + 1}</span>
            <input type="text" class="dish-name-input" value="${escapeHtml(item.name)}" aria-label="Tên món số ${index + 1}" />
            <span class="dish-cat-badge">${escapeHtml(item.category || 'Món mặn')}</span>
          </div>
          <button type="button" class="dish-remove-btn">✕ Xóa</button>
        </div>
        ${bodyHtml}
        <input
          type="text"
          class="dish-note-input"
          value="${escapeHtml(item.note || '')}"
          placeholder="+ Ghi chú riêng cho món này (nếu cần)..."
          aria-label="Ghi chú riêng cho món ${escapeHtml(item.name)}"
        />
      `;

      // Gắn sự kiện chung
      const nameInput = card.querySelector('.dish-name-input');
      const noteInput = card.querySelector('.dish-note-input');

      nameInput.addEventListener('input', (e) => {
        item.name = e.target.value;
        renderQuickPickGrid();
        renderCanvasPreview();
        scheduleAutoSave(false);
      });

      noteInput.addEventListener('input', (e) => {
        item.note = e.target.value;
        renderCanvasPreview();
        scheduleAutoSave(false);
      });

      card.querySelector('.dish-remove-btn').addEventListener('click', () => {
        state.items = state.items.filter((x) => x.id !== item.id);
        renderQuickPickGrid();
        renderMenuItemsList();
        updateTotalsAndCanvas();
        scheduleAutoSave(false);
        showToast(`Đã bỏ món: ${item.name}`);
      });

      // Gắn sự kiện riêng theo kiểu món
      if (itemMode === 'note_only') {
        card.querySelector('.btn-switch-to-weight').addEventListener('click', () => {
          item.mode = 'weight';
          item.amountPerPortion = 200;
          item.unitLabel = 'g';
          item.portions = state.defaultPortions;
          renderMenuItemsList();
          updateTotalsAndCanvas();
          scheduleAutoSave(false);
          showToast(`Đã bật tính kg cho món: ${item.name}`);
        });
      } else if (itemMode === 'count') {
        const amtInput = card.querySelector('.input-item-amt');
        const unitInput = card.querySelector('.input-item-unit');
        const porInput = card.querySelector('.input-item-portions');
        const totalLeft = card.querySelector('.dish-total-left');
        const totalRight = card.querySelector('.dish-total-kg');

        function syncCountCard() {
          const b = formatCountBanner(item);
          totalLeft.textContent = b.left;
          totalRight.textContent = b.right;
          updateTotalsAndCanvas();
          scheduleAutoSave(false);
        }

        unitInput.addEventListener('input', (e) => {
          item.unitLabel = e.target.value;
          syncCountCard();
        });
        amtInput.addEventListener('input', (e) => {
          const v = Number(e.target.value);
          if (v > 0) {
            item.amountPerPortion = v;
            syncCountCard();
          }
        });
        card.querySelector('.btn-amt-minus').addEventListener('click', () => {
          item.amountPerPortion = Math.max(1, (Number(item.amountPerPortion) || 2) - 1);
          amtInput.value = item.amountPerPortion;
          syncCountCard();
        });
        card.querySelector('.btn-amt-plus').addEventListener('click', () => {
          item.amountPerPortion = Math.min(100, (Number(item.amountPerPortion) || 2) + 1);
          amtInput.value = item.amountPerPortion;
          syncCountCard();
        });
        porInput.addEventListener('input', (e) => {
          const v = Number(e.target.value);
          if (v >= 0) {
            item.portions = Math.min(5000, Math.round(v));
            syncCountCard();
          }
        });
        card.querySelector('.btn-por-minus').addEventListener('click', () => {
          item.portions = Math.max(0, (Number(item.portions) || 0) - 5);
          porInput.value = item.portions;
          syncCountCard();
        });
        card.querySelector('.btn-por-plus').addEventListener('click', () => {
          item.portions = Math.min(5000, (Number(item.portions) || 0) + 5);
          porInput.value = item.portions;
          syncCountCard();
        });
      } else {
        // Weight mode: liên kết 2 chiều Số kg <-> Số phần
        const kgInput = card.querySelector('.input-item-kg');
        const porInput = card.querySelector('.input-item-portions');
        const gramInput = card.querySelector('.input-item-gram');
        const totalLeft = card.querySelector('.dish-total-left');
        const totalRight = card.querySelector('.dish-total-kg');

        function syncWeightCard(skipField) {
          const grams = Number(item.amountPerPortion) || 200;
          const por = Number(item.portions) || 0;
          const kg = round2((grams * por) / 1000);
          if (skipField !== 'kg') kgInput.value = kg;
          if (skipField !== 'portions') porInput.value = por;
          if (skipField !== 'gram') gramInput.value = grams;

          const b = formatWeightBanner(item);
          totalLeft.textContent = b.left;
          totalRight.textContent = b.right;
          updateTotalsAndCanvas();
          scheduleAutoSave(false);
        }

        function setFromKg(kgValue, skipKgInput) {
          const cleanKg = Math.max(0, Math.min(1000, Number(kgValue) || 0));
          const grams = Number(item.amountPerPortion) || 200;
          item.portions = Math.max(0, Math.round((cleanKg * 1000) / grams));
          syncWeightCard(skipKgInput ? 'kg' : '');
        }

        kgInput.addEventListener('input', (e) => {
          if (e.target.value !== '') {
            setFromKg(e.target.value, true);
          }
        });
        kgInput.addEventListener('blur', () => syncWeightCard(''));

        card.querySelector('.btn-kg-minus').addEventListener('click', () => {
          const curKg = ((Number(item.amountPerPortion) || 200) * (Number(item.portions) || 0)) / 1000;
          setFromKg(Math.max(0, curKg - 1), false);
        });
        card.querySelector('.btn-kg-plus').addEventListener('click', () => {
          const curKg = ((Number(item.amountPerPortion) || 200) * (Number(item.portions) || 0)) / 1000;
          setFromKg(curKg + 1, false);
        });

        porInput.addEventListener('input', (e) => {
          if (e.target.value !== '') {
            item.portions = Math.max(0, Math.min(5000, Math.round(Number(e.target.value) || 0)));
            syncWeightCard('portions');
          }
        });
        porInput.addEventListener('blur', () => syncWeightCard(''));

        card.querySelector('.btn-por-minus').addEventListener('click', () => {
          item.portions = Math.max(0, (Number(item.portions) || 0) - 5);
          syncWeightCard('');
        });
        card.querySelector('.btn-por-plus').addEventListener('click', () => {
          item.portions = Math.min(5000, (Number(item.portions) || 0) + 5);
          syncWeightCard('');
        });

        gramInput.addEventListener('input', (e) => {
          const v = Number(e.target.value);
          if (v >= 10) {
            item.amountPerPortion = Math.min(5000, Math.round(v));
            syncWeightCard('gram');
          }
        });
        gramInput.addEventListener('blur', () => {
          if (!item.amountPerPortion || item.amountPerPortion < 10) item.amountPerPortion = 200;
          syncWeightCard('');
        });

        card.querySelector('.btn-gram-minus').addEventListener('click', () => {
          item.amountPerPortion = Math.max(10, (Number(item.amountPerPortion) || 200) - 50);
          syncWeightCard('');
        });
        card.querySelector('.btn-gram-plus').addEventListener('click', () => {
          item.amountPerPortion = Math.min(5000, (Number(item.amountPerPortion) || 200) + 50);
          syncWeightCard('');
        });
      }

      dom.menuItemsContainer.appendChild(card);
    });
  }

  dom.btnCopyFromLatest.addEventListener('click', () => {
    const latest = state.menus.find((m) => m.date !== state.date && (m.items || []).length > 0);
    if (!latest) return;
    state.items = latest.items.map((it) => ({ ...it, id: makeId('dish') }));
    state.note = latest.note || '';
    dom.shoppingNoteInput.value = state.note;
    renderQuickPickGrid();
    renderMenuItemsList();
    updateTotalsAndCanvas();
    scheduleAutoSave(true);
    showToast(`✅ Đã chép thực đơn từ ngày ${window.CanTinExport.formatDateShort(latest.date)}!`);
  });

  dom.btnClearMenu.addEventListener('click', () => {
    askConfirm(
      'Xóa tất cả món của ngày này?',
      'Ba có chắc muốn xóa hết các món đang hiển thị để lên lại từ đầu không?',
      'Đồng ý xóa hết',
      () => {
        state.items = [];
        state.note = '';
        dom.shoppingNoteInput.value = '';
        renderQuickPickGrid();
        renderMenuItemsList();
        updateTotalsAndCanvas();
        dom.downloadGuideBox.hidden = true;
        showToast('Đã xóa sạch thực đơn để lên mới');
      }
    );
  });

  // Ghi chú chung & Tên căn tin
  dom.shoppingNoteInput.addEventListener('input', (e) => {
    state.note = e.target.value;
    renderCanvasPreview();
    scheduleAutoSave(false);
  });

  dom.canteenNameInput.addEventListener('input', (e) => {
    const val = e.target.value.trim() || 'CĂN TIN CƠM TRƯA';
    state.canteenName = val;
    dom.headerCanteenTitle.textContent = val.toUpperCase();
    persistSettings();
    renderCanvasPreview();
  });

  // -------- TỔNG KẾT, FLOATING BAR & CANVAS --------
  let isExportSectionVisible = false;

  function updateFloatingBar() {
    const summary = window.CanTinExport.summarizeItems(state.items);
    const shouldShow = state.activeTab === 'planner' && state.items.length > 0 && !isExportSectionVisible;
    dom.floatingBar.hidden = !shouldShow;
    if (shouldShow) {
      const extra = summary.extraUnitsList.length > 0 ? ` + ${summary.extraUnitsList.join(' + ')}` : '';
      dom.floatingSummary.textContent = `${window.CanTinExport.formatNumberVi(summary.totalPortions)} phần • ${window.CanTinExport.formatWeightMain(summary.totalGrams)}${extra}`;
    }
  }

  if (typeof IntersectionObserver !== 'undefined' && dom.exportSection) {
    const observer = new IntersectionObserver(
      (entries) => {
        isExportSectionVisible = entries.some((entry) => entry.isIntersecting);
        updateFloatingBar();
      },
      { threshold: 0.12 }
    );
    observer.observe(dom.exportSection);
  }

  function renderCanvasPreview() {
    window.CanTinExport.renderToCanvas(dom.menuPreviewCanvas, {
      canteenName: state.canteenName,
      date: state.date,
      defaultPortions: state.defaultPortions,
      items: state.items,
      note: state.note,
      mode: state.exportMode
    });
  }

  function updateTotalsAndCanvas() {
    const summary = window.CanTinExport.summarizeItems(state.items);
    dom.summaryTotalPortions.textContent = `${window.CanTinExport.formatNumberVi(summary.totalPortions)} phần`;
    dom.summaryTotalWeight.textContent = window.CanTinExport.formatWeightMain(summary.totalGrams);
    dom.summaryDishCount.textContent = `${state.items.length} món`;

    if (summary.extraUnitsList.length > 0) {
      dom.summaryExtraUnits.hidden = false;
      dom.summaryExtraUnits.textContent = `+ ${summary.extraUnitsList.join(' + ')}`;
    } else {
      dom.summaryExtraUnits.hidden = true;
      dom.summaryExtraUnits.textContent = '';
    }

    updateFloatingBar();
    renderCanvasPreview();
  }

  dom.btnJumpToExport.addEventListener('click', () => {
    dom.exportSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // -------- BƯỚC 4: XUẤT ẢNH & LƯU DỮ LIỆU --------
  function setExportMode(mode) {
    state.exportMode = mode;
    dom.btnModeShopping.classList.toggle('active', mode === 'shopping');
    dom.btnModeMenu.classList.toggle('active', mode === 'menu');
    renderCanvasPreview();
  }

  dom.btnModeShopping.addEventListener('click', () => setExportMode('shopping'));
  dom.btnModeMenu.addEventListener('click', () => setExportMode('menu'));

  function updateHistoryBadge() {
    const count = state.menus.length;
    dom.historyCountBadge.hidden = count === 0;
    dom.historyCountBadge.textContent = String(count);
  }

  function getExportFilename(dateStr, mode) {
    const prefix = mode === 'menu' ? 'ThucDon' : 'PhieuDiCho';
    return `${prefix}_${window.CanTinExport.formatDateShort(dateStr)}.png`;
  }

  function canvasToPngBlob(canvas) {
    return new Promise((resolve) => {
      if (canvas.toBlob) {
        canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0);
      } else {
        resolve(null);
      }
    });
  }

  function triggerDownloadFromCanvas(canvas, filename) {
    canvasToPngBlob(canvas).then((blob) => {
      if (blob) {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
      } else {
        const link = document.createElement('a');
        link.href = canvas.toDataURL('image/png');
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    });
  }

  dom.btnDownloadImage.addEventListener('click', async () => {
    if (state.items.length === 0) {
      showToast('⚠️ Ba chưa thêm món ăn nào! Hãy chọn món ở Bước 2 trước nhé.');
      dom.dishNameInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    renderCanvasPreview();
    await scheduleAutoSave(true);
    const filename = getExportFilename(state.date, state.exportMode);
    triggerDownloadFromCanvas(dom.menuPreviewCanvas, filename);
    dom.downloadGuideBox.hidden = false;
    showToast(`📸 Đã tải ảnh: ${filename}`);
  });

  function checkNativeShareSupport() {
    try {
      if (navigator.share && navigator.canShare) {
        const testFile = new File(['x'], 'test.png', { type: 'image/png' });
        if (navigator.canShare({ files: [testFile] })) {
          dom.btnShareImage.hidden = false;
        }
      }
    } catch (e) {
      dom.btnShareImage.hidden = true;
    }
  }

  dom.btnShareImage.addEventListener('click', async () => {
    if (state.items.length === 0) {
      showToast('⚠️ Ba hãy thêm ít nhất 1 món ăn trước nhé!');
      return;
    }
    renderCanvasPreview();
    await scheduleAutoSave(true);
    const filename = getExportFilename(state.date, state.exportMode);
    const blob = await canvasToPngBlob(dom.menuPreviewCanvas);
    if (!blob) {
      triggerDownloadFromCanvas(dom.menuPreviewCanvas, filename);
      return;
    }
    try {
      const file = new File([blob], filename, { type: 'image/png' });
      await navigator.share({
        title: `Phiếu đi chợ ngày ${window.CanTinExport.formatDateShort(state.date)}`,
        text: `Gửi thực đơn & số ký cần mua ${window.CanTinExport.formatDateVietnamese(state.date)}`,
        files: [file]
      });
      showToast('✅ Đã mở hộp chia sẻ ảnh!');
    } catch (err) {
      if (err && err.name !== 'AbortError') {
        triggerDownloadFromCanvas(dom.menuPreviewCanvas, filename);
        showToast('📸 Đã tải ảnh về máy để ba gửi qua Zalo!');
      }
    }
  });

  dom.btnCopyImage.addEventListener('click', async () => {
    if (state.items.length === 0) {
      showToast('⚠️ Ba chưa thêm món ăn nào!');
      return;
    }
    renderCanvasPreview();
    await scheduleAutoSave(true);
    const blob = await canvasToPngBlob(dom.menuPreviewCanvas);
    if (!blob || !navigator.clipboard || typeof ClipboardItem === 'undefined') {
      showToast('💡 Trình duyệt không hỗ trợ sao chép ảnh — Ba bấm nút xanh "TẢI ẢNH VỀ MÁY" nhé!');
      return;
    }
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast('✅ Đã sao chép ảnh! Mở Zalo rồi bấm Dán (Ctrl+V / Cmd+V) là gửi được ngay!');
    } catch (e) {
      showToast('💡 Ba bấm nút xanh to "TẢI ẢNH VỀ MÁY" để gửi Zalo cho chắc nhé!');
    }
  });

  dom.btnSaveHistory.addEventListener('click', async () => {
    if (state.items.length === 0) {
      showToast('⚠️ Chưa có món ăn nào để lưu!');
      return;
    }
    await scheduleAutoSave(true);
    showToast('💾 Đã lưu thực đơn vào Lịch Sử & Rà Soát!');
  });

  // -------- TAB 2: KHO MÓN QUEN --------
  function syncLibFormMode() {
    const m = dom.libDishMode.value;
    dom.libAmountGroup.hidden = m === 'note_only';
    dom.libUnitGroup.hidden = m !== 'count';
    if (m === 'count') {
      dom.libAmountLabel.textContent = 'Số lượng / 1 phần:';
      dom.libDishAmount.value = '2';
    } else {
      dom.libAmountLabel.textContent = 'Gram / 1 phần:';
      dom.libDishAmount.value = '200';
    }
  }

  dom.libDishMode.addEventListener('change', syncLibFormMode);

  dom.libraryAddForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = dom.libDishName.value.trim();
    const mode = dom.libDishMode.value;
    const amount = mode === 'count' ? Number(dom.libDishAmount.value) || 2 : Number(dom.libDishAmount.value) || 200;
    const unitLabel = mode === 'count' ? dom.libDishUnit.value.trim() || 'trứng' : 'g';
    const category = dom.libDishCategory.value;

    if (!name) {
      showToast('⚠️ Ba hãy nhập tên món quen mới nhé!');
      dom.libDishName.focus();
      return;
    }

    const exists = state.library.some((d) => d.name.trim().toLowerCase() === name.toLowerCase());
    if (exists) {
      showToast('⚠️ Món này đã có sẵn trong Kho Món Quen rồi!');
      return;
    }

    await ensureInLibrary({ name, category, mode, amountPerPortion: amount, unitLabel });
    dom.libDishName.value = '';
    syncLibFormMode();
    renderLibraryTab();
    showToast(`✅ Đã lưu "${name}" vào Kho Món Quen!`);
  });

  dom.libraryFilters.addEventListener('click', (e) => {
    const btn = e.target.closest('.filter-btn');
    if (!btn) return;
    state.libraryFilter = btn.dataset.filter;
    dom.libraryFilters.querySelectorAll('.filter-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    renderLibraryTab();
  });

  function renderLibraryTab() {
    const list =
      state.libraryFilter === 'Tất cả'
        ? state.library
        : state.library.filter((d) => d.category === state.libraryFilter);

    if (list.length === 0) {
      dom.libraryListContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">🍲</div>
          <strong>Chưa có món nào trong mục này</strong>
          <p>Ba có thể thêm món mới ở khung phía trên.</p>
        </div>
      `;
      return;
    }

    dom.libraryListContainer.innerHTML = '';
    list.forEach((dish) => {
      const card = document.createElement('div');
      card.className = 'lib-card';
      card.innerHTML = `
        <div class="lib-card-top">
          <div>
            <div class="lib-card-name">${escapeHtml(dish.name)}</div>
            <div class="lib-card-meta">${escapeHtml(dish.category)} • ${escapeHtml(getDishMetaLabel(dish))}</div>
          </div>
        </div>
        <div class="lib-card-actions">
          <button type="button" class="lib-add-btn">+ Đưa vào thực đơn</button>
          <button type="button" class="lib-del-btn">🗑 Xóa</button>
        </div>
      `;

      card.querySelector('.lib-add-btn').addEventListener('click', () => {
        addDishToMenu({
          name: dish.name,
          category: dish.category,
          mode: dish.mode || 'weight',
          amountPerPortion: dish.amountPerPortion || 200,
          unitLabel: dish.unitLabel || 'g',
          portions: state.defaultPortions
        });
      });

      card.querySelector('.lib-del-btn').addEventListener('click', () => {
        askConfirm(
          'Xóa món khỏi Kho Món Quen?',
          `Ba có chắc muốn xóa món "${dish.name}" khỏi Kho Món Quen không?`,
          'Đồng ý xóa',
          async () => {
            state.library = state.library.filter((d) => d.id !== dish.id);
            cacheAllLocally();
            renderLibraryTab();
            renderQuickPickGrid();
            if (state.serverConnected) {
              apiRequest(`/api/library/${encodeURIComponent(dish.id)}`, { method: 'DELETE' }).catch(() => {});
            }
            showToast(`Đã xóa "${dish.name}" khỏi kho`);
          }
        );
      });

      dom.libraryListContainer.appendChild(card);
    });
  }

  // -------- TAB 3: LỊCH SỬ & RÀ SOÁT DỮ LIỆU --------
  function populateHistoryMonthOptions() {
    const monthsSet = new Set();
    state.menus.forEach((m) => {
      if (m.date && /^\d{4}-\d{2}/.test(m.date)) {
        monthsSet.add(m.date.slice(0, 7));
      }
    });
    const months = [...monthsSet].sort().reverse();
    const prev = state.historyMonth;
    dom.historyMonthFilter.innerHTML = '<option value="ALL">Tất cả các tháng</option>';
    months.forEach((ym) => {
      const [y, m] = ym.split('-');
      const opt = document.createElement('option');
      opt.value = ym;
      opt.textContent = `Tháng ${Number(m)}/${y}`;
      dom.historyMonthFilter.appendChild(opt);
    });
    dom.historyMonthFilter.value = months.includes(prev) ? prev : 'ALL';
    state.historyMonth = dom.historyMonthFilter.value;
  }

  dom.historyMonthFilter.addEventListener('change', (e) => {
    state.historyMonth = e.target.value;
    renderHistoryTab();
  });

  dom.historySearchInput.addEventListener('input', (e) => {
    state.historySearch = e.target.value.trim().toLowerCase();
    renderHistoryTab();
  });

  function getFilteredMenus() {
    return state.menus.filter((entry) => {
      if (state.historyMonth !== 'ALL' && !(entry.date || '').startsWith(state.historyMonth)) {
        return false;
      }
      if (state.historySearch) {
        const hit = (entry.items || []).some((it) =>
          (it.name || '').toLowerCase().includes(state.historySearch)
        );
        const noteHit = (entry.note || '').toLowerCase().includes(state.historySearch);
        return hit || noteHit;
      }
      return true;
    });
  }

  function renderHistoryTab() {
    const list = getFilteredMenus();

    let totalPortionsAll = 0;
    let totalGramsAll = 0;
    list.forEach((entry) => {
      const s = window.CanTinExport.summarizeItems(entry.items || []);
      totalPortionsAll += s.totalPortions;
      totalGramsAll += s.totalGrams;
    });

    dom.auditDayCount.textContent = `${list.length} ngày`;
    dom.auditTotalPortions.textContent = `${window.CanTinExport.formatNumberVi(totalPortionsAll)} phần`;
    dom.auditTotalKg.textContent = window.CanTinExport.formatWeightMain(totalGramsAll);

    if (list.length === 0) {
      dom.historyListContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">📊</div>
          <strong>Không tìm thấy thực đơn nào</strong>
          <p>Thử đổi bộ lọc tháng hoặc từ khóa tìm kiếm, hoặc lưu thực đơn mới ở Tab Lên Thực Đơn.</p>
        </div>
      `;
      return;
    }

    dom.historyListContainer.innerHTML = '';
    list.forEach((entry) => {
      const s = window.CanTinExport.summarizeItems(entry.items || []);
      const extraText = s.extraUnitsList.length > 0 ? ` + ${s.extraUnitsList.join(' + ')}` : '';

      const card = document.createElement('div');
      card.className = 'history-card';

      const chipsHtml = (entry.items || [])
        .map((it) => {
          if (it.mode === 'note_only') {
            return `<span class="history-dish-chip">${escapeHtml(it.name)}</span>`;
          }
          if (it.mode === 'count') {
            const totalCnt = round2((Number(it.amountPerPortion) || 2) * (Number(it.portions) || 0));
            return `<span class="history-dish-chip"><strong>${escapeHtml(it.name)}</strong>: ${totalCnt} ${escapeHtml(it.unitLabel || 'trứng')} (${it.portions} phần)</span>`;
          }
          const totalG = (Number(it.amountPerPortion) || 200) * (Number(it.portions) || 0);
          return `<span class="history-dish-chip"><strong>${escapeHtml(it.name)}</strong>: ${window.CanTinExport.formatWeightMain(totalG)} (${it.portions} phần)</span>`;
        })
        .join('');

      card.innerHTML = `
        <div class="history-head">
          <div class="history-date">${escapeHtml(window.CanTinExport.formatDateVietnamese(entry.date))}</div>
          <div class="history-stats">${window.CanTinExport.formatNumberVi(s.totalPortions)} phần • ${window.CanTinExport.formatWeightMain(s.totalGrams)}${escapeHtml(extraText)}</div>
        </div>
        <div class="history-dishes">${chipsHtml}</div>
        ${entry.note ? `<div style="font-size:var(--fs-sm);color:#78350F;font-weight:700;">Ghi chú: ${escapeHtml(entry.note)}</div>` : ''}
        <div class="history-actions">
          <button type="button" class="history-btn-open">✏️ Mở xem / sửa ngày này</button>
          <button type="button" class="history-btn-reuse">🔄 Chép sang hôm nay</button>
          <button type="button" class="history-btn-download">📸 Tải lại ảnh</button>
          <button type="button" class="history-btn-delete">🗑 Xóa</button>
        </div>
      `;

      card.querySelector('.history-btn-open').addEventListener('click', () => {
        loadMenuForDate(entry.date, false);
        switchTab('planner');
        showToast(`📂 Đã mở thực đơn ngày ${window.CanTinExport.formatDateShort(entry.date)}`);
      });

      card.querySelector('.history-btn-reuse').addEventListener('click', () => {
        const today = getTodayOffsetISO(0);
        state.date = today;
        state.items = (entry.items || []).map((it) => ({ ...it, id: makeId('dish') }));
        state.note = entry.note || '';
        dom.shoppingNoteInput.value = state.note;
        renderDateUI();
        renderQuickPickGrid();
        renderMenuItemsList();
        updateTotalsAndCanvas();
        scheduleAutoSave(true);
        switchTab('planner');
        showToast('✅ Đã chép thực đơn sang Hôm nay!');
      });

      card.querySelector('.history-btn-download').addEventListener('click', () => {
        const tempCanvas = document.createElement('canvas');
        window.CanTinExport.renderToCanvas(tempCanvas, {
          canteenName: entry.canteenName || state.canteenName,
          date: entry.date,
          defaultPortions: entry.defaultPortions,
          items: entry.items || [],
          note: entry.note || '',
          mode: 'shopping'
        });
        const filename = getExportFilename(entry.date, 'shopping');
        triggerDownloadFromCanvas(tempCanvas, filename);
        showToast(`📸 Đã tải lại ảnh: ${filename}`);
      });

      card.querySelector('.history-btn-delete').addEventListener('click', () => {
        askConfirm(
          'Xóa lịch sử ngày này?',
          `Ba có chắc muốn xóa dữ liệu thực đơn ${window.CanTinExport.formatDateVietnamese(entry.date)} không?`,
          'Đồng ý xóa',
          async () => {
            state.menus = state.menus.filter((m) => m.date !== entry.date);
            cacheAllLocally();
            updateHistoryBadge();
            populateHistoryMonthOptions();
            renderHistoryTab();
            if (state.serverConnected) {
              apiRequest(`/api/menus/${entry.date}`, { method: 'DELETE' }).catch(() => {});
            }
            showToast('Đã xóa dữ liệu ngày này');
          }
        );
      });

      dom.historyListContainer.appendChild(card);
    });
  }

  // Xuất file Excel CSV để rà soát
  dom.btnExportCsv.addEventListener('click', () => {
    const monthParam = state.historyMonth !== 'ALL' ? `?month=${encodeURIComponent(state.historyMonth)}` : '';
    if (state.serverConnected) {
      window.location.href = `/api/export/csv${monthParam}`;
      showToast('📥 Đang tải file Excel (CSV) rà soát...');
      return;
    }

    // Dự phòng xuất CSV trực tiếp trên trình duyệt nếu chạy offline
    const list = getFilteredMenus();
    const rows = [
      ['Ngày', 'STT', 'Tên món ăn', 'Loại món', 'Định lượng/phần', 'Số phần', 'Tổng cần mua', 'Ghi chú']
    ];
    list.forEach((menu) => {
      (menu.items || []).forEach((it, idx) => {
        let per = '';
        let total = '';
        let por = it.mode === 'note_only' ? '' : it.portions;
        if (it.mode === 'count') {
          per = `${it.amountPerPortion} ${it.unitLabel || 'trứng'}`;
          total = `${round2(it.amountPerPortion * it.portions)} ${it.unitLabel || 'trứng'}`;
        } else if (it.mode !== 'note_only') {
          per = `${it.amountPerPortion}g`;
          total = window.CanTinExport.formatWeightMain(it.amountPerPortion * it.portions);
        }
        rows.push([menu.date, idx + 1, it.name, it.category || '', per, por, total, it.note || menu.note || '']);
      });
    });

    const csvText =
      '\uFEFF' +
      rows
        .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
        .join('\r\n');
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RaSoat_ThucDon_CanTin.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast('📥 Đã tải file Excel (CSV) rà soát!');
  });

  // -------- KHỞI CHẠY & ĐỒNG BỘ DỮ LIỆU --------
  async function init() {
    updateAddModeUI();
    syncLibFormMode();
    checkNativeShareSupport();

    try {
      const data = await apiRequest('/api/bootstrap', { method: 'GET' });
      state.serverConnected = true;
      state.storageType = data.storage || 'local-file';
      state.canteenName = (data.settings && data.settings.canteenName) || 'CĂN TIN CƠM TRƯA';
      state.fontSize = (data.settings && data.settings.fontSize) || 'large';
      state.defaultPortions = Number(data.settings && data.settings.lastPortions) || 35;
      state.library = Array.isArray(data.library) && data.library.length > 0 ? data.library : FALLBACK_LIBRARY.slice();
      state.menus = Array.isArray(data.menus) ? data.menus : [];
      state.date = data.today || getTodayOffsetISO(0);
      cacheAllLocally();
    } catch (err) {
      // Dự phòng offline khi mở file trực tiếp
      state.serverConnected = false;
      state.storageType = 'offline';
      const localSettings = safeLoadJSON(STORAGE_KEYS.SETTINGS, {});
      state.canteenName = localSettings.canteenName || 'CĂN TIN CƠM TRƯA';
      state.fontSize = localSettings.fontSize || 'large';
      state.defaultPortions = Number(localSettings.lastPortions) || 35;
      state.library = safeLoadJSON(STORAGE_KEYS.LIBRARY, FALLBACK_LIBRARY.slice());
      const todayISO = getTodayOffsetISO(0);
      const savedMenus = safeLoadJSON(STORAGE_KEYS.MENUS, null);
      state.menus = Array.isArray(savedMenus) && savedMenus.length > 0 ? savedMenus : [buildFallbackSeedMenu(todayISO)];
      state.date = todayISO;
    }

    updateSyncPill();
    applyFontSize(state.fontSize, false);
    dom.canteenNameInput.value = state.canteenName;
    dom.headerCanteenTitle.textContent = state.canteenName.toUpperCase();
    updateHistoryBadge();
    loadMenuForDate(state.date, false);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => renderCanvasPreview());
    }
  }

  init();
})();
