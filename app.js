/* ==========================================================
   APP.JS — PHIÊN BẢN THUẦN ĐIỆN THOẠI (MOBILE-FIRST)
   Gọn, sạch, dễ thao tác cho người lớn tuổi — đầy đủ tính năng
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

  function shiftISO(isoDate, deltaDays) {
    const [y, m, d] = isoDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + deltaDays);
    const yy = dt.getFullYear();
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const dd = String(dt.getDate()).padStart(2, '0');
    return `${yy}-${mm}-${dd}`;
  }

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
    fontSize: 'large', // 'large' | 'xlarge'
    canteenName: 'CĂN TIN CƠM TRƯA',
    date: getTodayOffsetISO(0),
    defaultPortions: 35,
    items: [],
    note: '',
    exportMode: 'shopping',
    addMode: 'weight',
    quickPickFilter: 'Tất cả',
    quickSearch: '',
    libraryFilter: 'Tất cả',
    historyMonth: 'ALL',
    historySearch: '',
    library: [],
    menus: [],
    editingItemId: null,
    editDraft: null
  };

  // -------- DOM --------
  const dom = {
    headerCanteenTitle: document.getElementById('headerCanteenTitle'),
    syncStatusText: document.getElementById('syncStatusText'),
    btnToggleFont: document.getElementById('btnToggleFont'),
    fontToggleLabel: document.getElementById('fontToggleLabel'),

    views: {
      planner: document.getElementById('view-planner'),
      export: document.getElementById('view-export'),
      library: document.getElementById('view-library'),
      history: document.getElementById('view-history')
    },
    navTabs: document.querySelectorAll('.nav-tab'),
    historyCountBadge: document.getElementById('historyCountBadge'),

    // Màn hình 1: Thực đơn
    btnPrevDay: document.getElementById('btnPrevDay'),
    btnNextDay: document.getElementById('btnNextDay'),
    menuDateInput: document.getElementById('menuDateInput'),
    menuDateReadable: document.getElementById('menuDateReadable'),
    dateRelativeHint: document.getElementById('dateRelativeHint'),
    summaryTotalPortions: document.getElementById('summaryTotalPortions'),
    summaryDishCount: document.getElementById('summaryDishCount'),
    summaryTotalWeight: document.getElementById('summaryTotalWeight'),
    summaryExtraUnits: document.getElementById('summaryExtraUnits'),
    btnOpenAddSheet: document.getElementById('btnOpenAddSheet'),
    btnGoToExport: document.getElementById('btnGoToExport'),
    btnCopyFromLatest: document.getElementById('btnCopyFromLatest'),
    btnClearMenu: document.getElementById('btnClearMenu'),
    menuItemsContainer: document.getElementById('menuItemsContainer'),

    // Màn hình 2: Xuất ảnh
    btnDownloadImage: document.getElementById('btnDownloadImage'),
    btnShareImage: document.getElementById('btnShareImage'),
    btnCopyImage: document.getElementById('btnCopyImage'),
    downloadGuideBox: document.getElementById('downloadGuideBox'),
    btnModeShopping: document.getElementById('btnModeShopping'),
    btnModeMenu: document.getElementById('btnModeMenu'),
    menuPreviewCanvas: document.getElementById('menuPreviewCanvas'),
    shoppingNoteInput: document.getElementById('shoppingNoteInput'),
    canteenNameInput: document.getElementById('canteenNameInput'),

    // Màn hình 3: Kho món quen
    libraryAddForm: document.getElementById('libraryAddForm'),
    libDishName: document.getElementById('libDishName'),
    libDishMode: document.getElementById('libDishMode'),
    libDishCategory: document.getElementById('libDishCategory'),
    libSpecRow: document.getElementById('libSpecRow'),
    libAmountGroup: document.getElementById('libAmountGroup'),
    libAmountLabel: document.getElementById('libAmountLabel'),
    libDishAmount: document.getElementById('libDishAmount'),
    libUnitGroup: document.getElementById('libUnitGroup'),
    libDishUnit: document.getElementById('libDishUnit'),
    libraryFilters: document.getElementById('libraryFilters'),
    libraryListContainer: document.getElementById('libraryListContainer'),

    // Màn hình 4: Lịch sử & Rà soát
    btnExportCsv: document.getElementById('btnExportCsv'),
    historyMonthFilter: document.getElementById('historyMonthFilter'),
    historySearchInput: document.getElementById('historySearchInput'),
    auditDayCount: document.getElementById('auditDayCount'),
    auditTotalPortions: document.getElementById('auditTotalPortions'),
    auditTotalKg: document.getElementById('auditTotalKg'),
    historyListContainer: document.getElementById('historyListContainer'),

    // Sheet Thêm Món
    addDishSheet: document.getElementById('addDishSheet'),
    btnCloseAddSheet: document.getElementById('btnCloseAddSheet'),
    btnAddTabQuick: document.getElementById('btnAddTabQuick'),
    btnAddTabCustom: document.getElementById('btnAddTabCustom'),
    addQuickPane: document.getElementById('addQuickPane'),
    quickSearchInput: document.getElementById('quickSearchInput'),
    quickPickFilters: document.getElementById('quickPickFilters'),
    quickPickGrid: document.getElementById('quickPickGrid'),
    addDishForm: document.getElementById('addDishForm'),
    dishNameInput: document.getElementById('dishNameInput'),
    modeChoices: document.querySelectorAll('.mode-choice'),
    addNumbersRow: document.getElementById('addNumbersRow'),
    addPortionsGroup: document.getElementById('addPortionsGroup'),
    dishPortionsInput: document.getElementById('dishPortionsInput'),
    addWeightAmtGroup: document.getElementById('addWeightAmtGroup'),
    dishGramInput: document.getElementById('dishGramInput'),
    addCountAmtGroup: document.getElementById('addCountAmtGroup'),
    dishCountPerPortionInput: document.getElementById('dishCountPerPortionInput'),
    addCountUnitGroup: document.getElementById('addCountUnitGroup'),
    dishUnitLabelInput: document.getElementById('dishUnitLabelInput'),
    quickGramArea: document.getElementById('quickGramArea'),
    gramMiniPills: document.querySelectorAll('.mini-pill'),
    addCalcPreview: document.getElementById('addCalcPreview'),
    dishCategorySelect: document.getElementById('dishCategorySelect'),
    saveToLibraryCheck: document.getElementById('saveToLibraryCheck'),

    // Sheet Sửa Món
    editDishSheet: document.getElementById('editDishSheet'),
    btnCloseEditSheet: document.getElementById('btnCloseEditSheet'),
    editDishName: document.getElementById('editDishName'),
    editModePills: document.querySelectorAll('.edit-mode-pill'),
    editWeightBox: document.getElementById('editWeightBox'),
    editKgMinus: document.getElementById('editKgMinus'),
    editKgInput: document.getElementById('editKgInput'),
    editKgPlus: document.getElementById('editKgPlus'),
    editPorMinus: document.getElementById('editPorMinus'),
    editPorInput: document.getElementById('editPorInput'),
    editPorPlus: document.getElementById('editPorPlus'),
    editGramMinus: document.getElementById('editGramMinus'),
    editGramInput: document.getElementById('editGramInput'),
    editGramPlus: document.getElementById('editGramPlus'),
    editWeightSummary: document.getElementById('editWeightSummary'),
    editCountBox: document.getElementById('editCountBox'),
    editCountPerInput: document.getElementById('editCountPerInput'),
    editCountUnitInput: document.getElementById('editCountUnitInput'),
    editCountPorMinus: document.getElementById('editCountPorMinus'),
    editCountPorInput: document.getElementById('editCountPorInput'),
    editCountPorPlus: document.getElementById('editCountPorPlus'),
    editCountSummary: document.getElementById('editCountSummary'),
    editNoteOnlyBox: document.getElementById('editNoteOnlyBox'),
    editDishNote: document.getElementById('editDishNote'),
    btnDeleteEditingDish: document.getElementById('btnDeleteEditingDish'),
    btnSaveEditingDish: document.getElementById('btnSaveEditingDish'),

    // Toast & Modal
    toastMessage: document.getElementById('toastMessage'),
    confirmModal: document.getElementById('confirmModal'),
    confirmModalTitle: document.getElementById('confirmModalTitle'),
    confirmModalDesc: document.getElementById('confirmModalDesc'),
    btnModalCancel: document.getElementById('btnModalCancel'),
    btnModalConfirm: document.getElementById('btnModalConfirm')
  };

  // -------- KẾT NỐI API + LƯU TỰ ĐỘNG --------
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

  function updateSyncStatus(customText) {
    if (customText) {
      dom.syncStatusText.textContent = customText;
      return;
    }
    if (state.serverConnected) {
      dom.syncStatusText.textContent =
        state.storageType === 'postgres' ? '🟢 Lưu đám mây tự động' : '🟢 Đã kết nối máy chủ';
    } else {
      dom.syncStatusText.textContent = '💾 Tự lưu trên điện thoại này';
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

    clearTimeout(saveTimer);
    const doSave = async () => {
      const latest = buildCurrentMenuRecord();
      if (latest.items.length > 0 || latest.note.trim()) {
        upsertMenuInState(latest);
      }
      if (state.serverConnected) {
        try {
          if (latest.items.length > 0 || latest.note.trim()) {
            await apiRequest(`/api/menus/${latest.date}`, {
              method: 'PUT',
              body: JSON.stringify(latest)
            });
          }
          const now = new Date();
          const hh = String(now.getHours()).padStart(2, '0');
          const mm = String(now.getMinutes()).padStart(2, '0');
          updateSyncStatus(`🟢 Đã lưu lúc ${hh}:${mm}`);
        } catch (err) {
          updateSyncStatus('💾 Đã lưu trên máy');
        }
      } else {
        updateSyncStatus('💾 Đã lưu trên điện thoại');
      }
    };

    if (immediate) return doSave();
    saveTimer = setTimeout(doSave, 400);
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
  function showToast(msg) {
    dom.toastMessage.textContent = msg;
    dom.toastMessage.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      dom.toastMessage.hidden = true;
    }, 2600);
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

  // -------- ĐỔI CỠ CHỮ (1 CHẠM) --------
  function applyFontSize(size, shouldSave) {
    state.fontSize = size === 'xlarge' ? 'xlarge' : 'large';
    document.body.classList.toggle('font-xlarge', state.fontSize === 'xlarge');
    dom.btnToggleFont.classList.toggle('is-xlarge', state.fontSize === 'xlarge');
    dom.fontToggleLabel.textContent = state.fontSize === 'xlarge' ? 'A− Chữ vừa' : 'A+ Rất to';
    if (shouldSave) persistSettings();
  }

  dom.btnToggleFont.addEventListener('click', () => {
    const next = state.fontSize === 'xlarge' ? 'large' : 'xlarge';
    applyFontSize(next, true);
    showToast(next === 'xlarge' ? 'Đã phóng chữ Rất To' : 'Đã về cỡ chữ To chuẩn');
  });

  // -------- CHUYỂN 4 TAB ĐÁY --------
  function switchTab(tabName) {
    state.activeTab = tabName;
    dom.navTabs.forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    Object.keys(dom.views).forEach((k) => {
      dom.views[k].hidden = k !== tabName;
    });

    if (tabName === 'export') {
      renderCanvasPreview();
    } else if (tabName === 'library') {
      renderLibraryTab();
    } else if (tabName === 'history') {
      populateHistoryMonthOptions();
      renderHistoryTab();
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  dom.navTabs.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  dom.btnGoToExport.addEventListener('click', () => {
    if (state.items.length === 0) {
      showToast('Ba hãy bấm "➕ Thêm Món" trước rồi mới tải ảnh nhé!');
      return;
    }
    switchTab('export');
  });

  // -------- MÀN HÌNH 1: NGÀY & THỰC ĐƠN --------
  function renderDateUI() {
    dom.menuDateInput.value = state.date;
    dom.menuDateReadable.textContent = window.CanTinExport.formatDateVietnamese(state.date).replace(', ngày ', ', ');

    const today = getTodayOffsetISO(0);
    const tomorrow = getTodayOffsetISO(1);
    const yesterday = getTodayOffsetISO(-1);

    if (state.date === today) {
      dom.dateRelativeHint.textContent = 'Hôm nay • Bấm đổi ngày';
    } else if (state.date === tomorrow) {
      dom.dateRelativeHint.textContent = 'Ngày mai • Bấm đổi ngày';
    } else if (state.date === yesterday) {
      dom.dateRelativeHint.textContent = 'Hôm qua • Bấm đổi ngày';
    } else {
      dom.dateRelativeHint.textContent = 'Bấm vào đây để đổi ngày';
    }
  }

  function loadMenuForDate(isoDate, announce) {
    state.date = isoDate;
    const saved = state.menus.find((m) => m.date === isoDate);
    if (saved) {
      state.items = (saved.items || []).map((it) => ({ ...it }));
      state.note = saved.note || '';
      state.defaultPortions = Number(saved.defaultPortions) || state.defaultPortions;
      dom.shoppingNoteInput.value = state.note;
      if (announce) showToast(`Đã mở thực đơn ngày ${window.CanTinExport.formatDateShort(isoDate)}`);
    } else {
      state.items = [];
      state.note = '';
      dom.shoppingNoteInput.value = '';
      if (announce) showToast(`Ngày ${window.CanTinExport.formatDateShort(isoDate)} chưa có món`);
    }
    dom.downloadGuideBox.hidden = true;
    renderDateUI();
    renderSummary();
    renderMenuList();
    if (state.activeTab === 'export') renderCanvasPreview();
  }

  function switchDate(isoDate) {
    if (!isoDate || isoDate === state.date) return;
    if (state.items.length > 0 || state.note.trim()) {
      scheduleAutoSave(true);
    }
    loadMenuForDate(isoDate, true);
  }

  dom.btnPrevDay.addEventListener('click', () => switchDate(shiftISO(state.date, -1)));
  dom.btnNextDay.addEventListener('click', () => switchDate(shiftISO(state.date, 1)));
  dom.menuDateInput.addEventListener('change', (e) => {
    if (e.target.value) switchDate(e.target.value);
  });

  function renderSummary() {
    const s = window.CanTinExport.summarizeItems(state.items);
    dom.summaryTotalPortions.textContent = `${window.CanTinExport.formatNumberVi(s.totalPortions)} phần`;
    dom.summaryDishCount.textContent = `${state.items.length} món ăn`;
    dom.summaryTotalWeight.textContent = window.CanTinExport.formatWeightMain(s.totalGrams);

    if (s.extraUnitsList.length > 0) {
      dom.summaryExtraUnits.textContent = `+ ${s.extraUnitsList.join(' + ')}`;
    } else {
      dom.summaryExtraUnits.textContent = 'Định lượng 200g / phần';
    }
  }

  function getDishBadgeText(item) {
    const m = item.mode || 'weight';
    if (m === 'note_only') return { text: 'Thực đơn', muted: true };
    if (m === 'count') {
      const total = round2((Number(item.amountPerPortion) || 2) * (Number(item.portions) || 0));
      return { text: `${window.CanTinExport.formatDecimalVi(total)} ${item.unitLabel || 'trứng'}`, muted: false };
    }
    const totalG = (Number(item.amountPerPortion) || 200) * (Number(item.portions) || 0);
    return { text: window.CanTinExport.formatWeightMain(totalG), muted: false };
  }

  function getCategoryClass(cat) {
    if (cat === 'Món xào') return 'cat-xao';
    if (cat === 'Món canh') return 'cat-canh';
    return '';
  }

  function renderMenuList() {
    dom.btnClearMenu.hidden = state.items.length === 0;
    const hasOtherDay = state.menus.some((m) => m.date !== state.date && (m.items || []).length > 0);
    dom.btnCopyFromLatest.hidden = !(state.items.length === 0 && hasOtherDay);

    if (state.items.length === 0) {
      dom.menuItemsContainer.innerHTML = `
        <div class="empty-box">
          <div class="empty-emoji">🍲</div>
          <strong>Chưa có món ăn cho ngày này</strong>
          <p>Ba bấm nút cam <strong>"➕ Thêm Món"</strong> ở trên để chọn nhanh món quen nhé!</p>
        </div>
      `;
      return;
    }

    dom.menuItemsContainer.innerHTML = '';

    state.items.forEach((item, index) => {
      const m = item.mode || 'weight';
      const badge = getDishBadgeText(item);
      const card = document.createElement('div');
      card.className = `dish-row-card ${m === 'note_only' ? 'is-note' : getCategoryClass(item.category)}`;

      if (m === 'note_only') {
        card.innerHTML = `
          <div class="dish-row-top note-compact-row">
            <div class="dish-row-name-wrap">
              <span class="dish-num">${index + 1}.</span>
              <span class="dish-name">${escapeHtml(item.name)}</span>
            </div>
            <button type="button" class="edit-row-btn brand-tint btn-open-edit">Sửa</button>
          </div>
          ${item.note ? `<div class="dish-note-line">📝 ${escapeHtml(item.note)}</div>` : ''}
        `;
      } else {
        card.innerHTML = `
          <div class="dish-row-top">
            <div class="dish-row-name-wrap">
              <span class="dish-num">${index + 1}.</span>
              <span class="dish-name">${escapeHtml(item.name)}</span>
            </div>
            <span class="dish-amount-badge">${escapeHtml(badge.text)}</span>
          </div>
          ${item.note ? `<div class="dish-note-line">📝 ${escapeHtml(item.note)}</div>` : ''}
          <div class="dish-row-bottom">
            <div class="inline-stepper">
              <button type="button" class="q-btn minus btn-quick-minus" aria-label="Giảm 5 phần">−</button>
              <button type="button" class="q-portion-pill btn-open-edit" aria-label="Chỉnh chi tiết số phần và kg">${item.portions} phần</button>
              <button type="button" class="q-btn plus btn-quick-plus" aria-label="Tăng 5 phần">+</button>
            </div>
            <button type="button" class="edit-row-btn btn-open-edit">✏️ Sửa</button>
          </div>
        `;
      }

      const minusBtn = card.querySelector('.btn-quick-minus');
      const plusBtn = card.querySelector('.btn-quick-plus');
      if (minusBtn) {
        minusBtn.addEventListener('click', () => {
          item.portions = Math.max(0, (Number(item.portions) || 0) - 5);
          renderSummary();
          renderMenuList();
          scheduleAutoSave(false);
        });
      }
      if (plusBtn) {
        plusBtn.addEventListener('click', () => {
          item.portions = Math.min(5000, (Number(item.portions) || 0) + 5);
          renderSummary();
          renderMenuList();
          scheduleAutoSave(false);
        });
      }

      card.querySelectorAll('.btn-open-edit').forEach((btn) => {
        btn.addEventListener('click', () => openEditSheet(item.id));
      });

      dom.menuItemsContainer.appendChild(card);
    });
  }

  dom.btnCopyFromLatest.addEventListener('click', () => {
    const latest = state.menus.find((m) => m.date !== state.date && (m.items || []).length > 0);
    if (!latest) return;
    state.items = latest.items.map((it) => ({ ...it, id: makeId('dish') }));
    state.note = latest.note || '';
    dom.shoppingNoteInput.value = state.note;
    renderSummary();
    renderMenuList();
    scheduleAutoSave(true);
    showToast(`Đã chép thực đơn từ ngày ${window.CanTinExport.formatDateShort(latest.date)}`);
  });

  dom.btnClearMenu.addEventListener('click', () => {
    askConfirm(
      'Xóa hết món hôm nay?',
      'Ba có chắc muốn xóa tất cả món trong ngày này để lên lại từ đầu không?',
      'Xóa hết',
      () => {
        state.items = [];
        state.note = '';
        dom.shoppingNoteInput.value = '';
        renderSummary();
        renderMenuList();
        scheduleAutoSave(false);
        showToast('Đã xóa sạch danh sách món');
      }
    );
  });

  // -------- BẢNG TRƯỢT 1: THÊM MÓN --------
  function openAddSheet(startOnCustom) {
    dom.addDishSheet.hidden = false;
    setAddSheetTab(startOnCustom ? 'custom' : 'quick');
    dom.quickSearchInput.value = '';
    state.quickSearch = '';
    dom.dishPortionsInput.value = state.defaultPortions;
    renderQuickPickList();
    updateAddCalcPreview();
  }

  function closeAddSheet() {
    dom.addDishSheet.hidden = true;
  }

  function setAddSheetTab(which) {
    const isQuick = which === 'quick';
    dom.btnAddTabQuick.classList.toggle('active', isQuick);
    dom.btnAddTabCustom.classList.toggle('active', !isQuick);
    dom.addQuickPane.hidden = !isQuick;
    dom.addDishForm.hidden = isQuick;
    if (!isQuick) {
      setTimeout(() => dom.dishNameInput.focus(), 60);
    }
  }

  dom.btnOpenAddSheet.addEventListener('click', () => openAddSheet(false));
  dom.btnCloseAddSheet.addEventListener('click', closeAddSheet);
  dom.addDishSheet.addEventListener('click', (e) => {
    if (e.target === dom.addDishSheet) closeAddSheet();
  });
  dom.btnAddTabQuick.addEventListener('click', () => setAddSheetTab('quick'));
  dom.btnAddTabCustom.addEventListener('click', () => setAddSheetTab('custom'));

  function getDishMetaShort(dish) {
    if (dish.mode === 'note_only') return 'Chỉ ghi tên món';
    if (dish.mode === 'count') return `${dish.amountPerPortion || 2} ${dish.unitLabel || 'trứng'} / phần`;
    return `${dish.amountPerPortion || 200}g / phần`;
  }

  function addDishToCurrentMenu(dishSpec) {
    const cleanName = String(dishSpec.name || '').trim();
    if (!cleanName) {
      showToast('Ba hãy nhập tên món ăn trước nhé!');
      return false;
    }
    const mode = dishSpec.mode === 'count' || dishSpec.mode === 'note_only' ? dishSpec.mode : 'weight';
    const amt =
      mode === 'count'
        ? Math.max(0.5, Number(dishSpec.amountPerPortion) || 2)
        : Math.max(10, Math.round(Number(dishSpec.amountPerPortion) || 200));
    const por =
      mode === 'note_only'
        ? 0
        : Math.max(1, Math.round(Number(dishSpec.portions) || state.defaultPortions));
    const unit = mode === 'count' ? (String(dishSpec.unitLabel || 'trứng').trim() || 'trứng') : 'g';

    state.items.push({
      id: makeId('dish'),
      name: cleanName,
      category: dishSpec.category || 'Món mặn',
      mode,
      amountPerPortion: amt,
      unitLabel: unit,
      portions: por,
      note: ''
    });

    renderSummary();
    renderMenuList();
    renderQuickPickList();
    scheduleAutoSave(false);
    showToast(`✓ Đã thêm: ${cleanName}`);
    return true;
  }

  async function ensureInLibrary(dishObj) {
    const lower = dishObj.name.trim().toLowerCase();
    if (state.library.some((d) => d.name.trim().toLowerCase() === lower)) return;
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
    if (state.serverConnected) {
      try {
        const res = await apiRequest('/api/library', { method: 'POST', body: JSON.stringify(entry) });
        if (res && res.dish && res.dish.id) {
          entry.id = res.dish.id;
          cacheAllLocally();
        }
      } catch (e) {
        // ignore
      }
    }
  }

  function renderQuickPickList() {
    const q = state.quickSearch.trim().toLowerCase();
    const list = state.library.filter((d) => {
      if (state.quickPickFilter !== 'Tất cả' && d.category !== state.quickPickFilter) return false;
      if (q && !d.name.toLowerCase().includes(q)) return false;
      return true;
    });

    const addedNames = new Set(state.items.map((it) => it.name.trim().toLowerCase()));

    if (list.length === 0) {
      dom.quickPickGrid.innerHTML = `<div class="empty-box"><p>Không tìm thấy món quen nào. Bấm <strong>"✏️ Gõ món mới"</strong> ở trên để tự thêm nhé!</p></div>`;
      return;
    }

    dom.quickPickGrid.innerHTML = '';
    list.forEach((dish) => {
      const isAdded = addedNames.has(dish.name.trim().toLowerCase());
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `quick-item-btn${isAdded ? ' added' : ''}`;
      btn.innerHTML = `
        <div>
          <div class="quick-item-title">${escapeHtml(dish.name)}</div>
          <div class="quick-item-sub">${escapeHtml(dish.category)} • ${escapeHtml(getDishMetaShort(dish))}</div>
        </div>
        <span class="quick-item-action">${isAdded ? '✓ Đã có' : '+ Thêm'}</span>
      `;
      btn.addEventListener('click', () => {
        addDishToCurrentMenu({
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

  dom.quickSearchInput.addEventListener('input', (e) => {
    state.quickSearch = e.target.value;
    renderQuickPickList();
  });

  dom.quickPickFilters.addEventListener('click', (e) => {
    const btn = e.target.closest('.chip-btn');
    if (!btn) return;
    state.quickPickFilter = btn.dataset.filter;
    dom.quickPickFilters.querySelectorAll('.chip-btn').forEach((b) => b.classList.toggle('active', b === btn));
    renderQuickPickList();
  });

  // Form gõ món mới trong Sheet
  function updateAddModeUI() {
    const m = state.addMode;
    dom.modeChoices.forEach((b) => b.classList.toggle('active', b.dataset.mode === m));
    dom.addNumbersRow.hidden = m === 'note_only';
    dom.addWeightAmtGroup.hidden = m !== 'weight';
    dom.quickGramArea.hidden = m !== 'weight';
    dom.addCountAmtGroup.hidden = m !== 'count';
    dom.addCountUnitGroup.hidden = m !== 'count';
    updateAddCalcPreview();
  }

  function updateAddCalcPreview() {
    const g = Number(dom.dishGramInput.value) || 200;
    const p = Number(dom.dishPortionsInput.value) || state.defaultPortions;
    dom.addCalcPreview.textContent = `= ${window.CanTinExport.formatWeightMain(g * p)}`;
    dom.gramMiniPills.forEach((btn) => btn.classList.toggle('active', Number(btn.dataset.gram) === g));
  }

  dom.modeChoices.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.addMode = btn.dataset.mode;
      updateAddModeUI();
    });
  });

  dom.gramMiniPills.forEach((btn) => {
    btn.addEventListener('click', () => {
      dom.dishGramInput.value = btn.dataset.gram;
      updateAddCalcPreview();
    });
  });

  dom.dishGramInput.addEventListener('input', updateAddCalcPreview);
  dom.dishPortionsInput.addEventListener('input', updateAddCalcPreview);

  dom.addDishForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = dom.dishNameInput.value.trim();
    const mode = state.addMode;
    const category = dom.dishCategorySelect.value;
    const amountPerPortion =
      mode === 'count'
        ? Number(dom.dishCountPerPortionInput.value) || 2
        : Number(dom.dishGramInput.value) || 200;
    const unitLabel = mode === 'count' ? dom.dishUnitLabelInput.value.trim() || 'trứng' : 'g';
    const portions = mode === 'note_only' ? 0 : Number(dom.dishPortionsInput.value) || state.defaultPortions;

    if (addDishToCurrentMenu({ name, category, mode, amountPerPortion, unitLabel, portions })) {
      if (dom.saveToLibraryCheck.checked) {
        ensureInLibrary({ name, category, mode, amountPerPortion, unitLabel });
      }
      dom.dishNameInput.value = '';
      dom.dishGramInput.value = '200';
      updateAddCalcPreview();
      closeAddSheet();
    }
  });

  // -------- BẢNG TRƯỢT 2: SỬA CHI TIẾT 1 MÓN (2 CHIỀU KG <-> PHẦN) --------
  function openEditSheet(itemId) {
    const item = state.items.find((x) => x.id === itemId);
    if (!item) return;

    state.editingItemId = itemId;
    state.editDraft = {
      name: item.name,
      mode: item.mode || 'weight',
      amountPerPortion: Number(item.amountPerPortion) || (item.mode === 'count' ? 2 : 200),
      unitLabel: item.unitLabel || (item.mode === 'count' ? 'trứng' : 'g'),
      portions: Number(item.portions) || 0,
      note: item.note || ''
    };

    dom.editDishName.value = state.editDraft.name;
    dom.editDishNote.value = state.editDraft.note;
    syncEditSheetUI('');
    dom.editDishSheet.hidden = false;
  }

  function closeEditSheet() {
    dom.editDishSheet.hidden = true;
    state.editingItemId = null;
    state.editDraft = null;
  }

  function syncEditSheetUI(skipField) {
    const d = state.editDraft;
    if (!d) return;

    dom.editModePills.forEach((p) => p.classList.toggle('active', p.dataset.mode === d.mode));
    dom.editWeightBox.hidden = d.mode !== 'weight';
    dom.editCountBox.hidden = d.mode !== 'count';
    dom.editNoteOnlyBox.hidden = d.mode !== 'note_only';

    if (d.mode === 'weight') {
      const g = Number(d.amountPerPortion) || 200;
      const p = Number(d.portions) || 0;
      const kg = round2((g * p) / 1000);
      if (skipField !== 'kg') dom.editKgInput.value = kg;
      if (skipField !== 'por') dom.editPorInput.value = p;
      if (skipField !== 'gram') dom.editGramInput.value = g;
      dom.editWeightSummary.textContent = `${window.CanTinExport.formatWeightMain(g * p)}  —  ${window.CanTinExport.formatNumberVi(p)} phần`;
    } else if (d.mode === 'count') {
      const per = Number(d.amountPerPortion) || 2;
      const p = Number(d.portions) || 0;
      const unit = (d.unitLabel || 'trứng').trim() || 'trứng';
      if (skipField !== 'cper') dom.editCountPerInput.value = per;
      if (skipField !== 'cunit') dom.editCountUnitInput.value = d.unitLabel || 'trứng';
      if (skipField !== 'cpor') dom.editCountPorInput.value = p;
      dom.editCountSummary.textContent = `${window.CanTinExport.formatDecimalVi(per * p)} ${unit}  —  ${window.CanTinExport.formatNumberVi(p)} phần`;
    }
  }

  dom.btnCloseEditSheet.addEventListener('click', closeEditSheet);
  dom.editDishSheet.addEventListener('click', (e) => {
    if (e.target === dom.editDishSheet) closeEditSheet();
  });

  dom.editModePills.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!state.editDraft) return;
      const nextMode = btn.dataset.mode;
      state.editDraft.mode = nextMode;
      if (nextMode === 'weight') {
        if (!state.editDraft.amountPerPortion || state.editDraft.amountPerPortion < 10) {
          state.editDraft.amountPerPortion = 200;
        }
        state.editDraft.unitLabel = 'g';
        if (!state.editDraft.portions) state.editDraft.portions = state.defaultPortions;
      } else if (nextMode === 'count') {
        if (!state.editDraft.amountPerPortion || state.editDraft.amountPerPortion > 20) {
          state.editDraft.amountPerPortion = 2;
        }
        if (!state.editDraft.unitLabel || state.editDraft.unitLabel === 'g') {
          state.editDraft.unitLabel = 'trứng';
        }
        if (!state.editDraft.portions) state.editDraft.portions = state.defaultPortions;
      }
      syncEditSheetUI('');
    });
  });

  // Tính 2 chiều kg <-> phần trong Sheet Sửa
  function setEditFromKg(kgVal, skipKg) {
    if (!state.editDraft) return;
    const cleanKg = Math.max(0, Math.min(1000, Number(kgVal) || 0));
    const g = Number(state.editDraft.amountPerPortion) || 200;
    state.editDraft.portions = Math.max(0, Math.round((cleanKg * 1000) / g));
    syncEditSheetUI(skipKg ? 'kg' : '');
  }

  dom.editKgInput.addEventListener('input', (e) => {
    if (e.target.value !== '') setEditFromKg(e.target.value, true);
  });
  dom.editKgMinus.addEventListener('click', () => {
    const curKg = ((Number(state.editDraft.amountPerPortion) || 200) * (Number(state.editDraft.portions) || 0)) / 1000;
    setEditFromKg(Math.max(0, curKg - 1), false);
  });
  dom.editKgPlus.addEventListener('click', () => {
    const curKg = ((Number(state.editDraft.amountPerPortion) || 200) * (Number(state.editDraft.portions) || 0)) / 1000;
    setEditFromKg(curKg + 1, false);
  });

  dom.editPorInput.addEventListener('input', (e) => {
    if (!state.editDraft || e.target.value === '') return;
    state.editDraft.portions = Math.max(0, Math.min(5000, Math.round(Number(e.target.value) || 0)));
    syncEditSheetUI('por');
  });
  dom.editPorMinus.addEventListener('click', () => {
    state.editDraft.portions = Math.max(0, (Number(state.editDraft.portions) || 0) - 5);
    syncEditSheetUI('');
  });
  dom.editPorPlus.addEventListener('click', () => {
    state.editDraft.portions = Math.min(5000, (Number(state.editDraft.portions) || 0) + 5);
    syncEditSheetUI('');
  });

  dom.editGramInput.addEventListener('input', (e) => {
    if (!state.editDraft) return;
    const v = Number(e.target.value);
    if (v >= 10) {
      state.editDraft.amountPerPortion = Math.min(5000, Math.round(v));
      syncEditSheetUI('gram');
    }
  });
  dom.editGramMinus.addEventListener('click', () => {
    state.editDraft.amountPerPortion = Math.max(10, (Number(state.editDraft.amountPerPortion) || 200) - 50);
    syncEditSheetUI('');
  });
  dom.editGramPlus.addEventListener('click', () => {
    state.editDraft.amountPerPortion = Math.min(5000, (Number(state.editDraft.amountPerPortion) || 200) + 50);
    syncEditSheetUI('');
  });

  // Trứng / cái trong Sheet Sửa
  dom.editCountPerInput.addEventListener('input', (e) => {
    const v = Number(e.target.value);
    if (v > 0) {
      state.editDraft.amountPerPortion = v;
      syncEditSheetUI('cper');
    }
  });
  dom.editCountUnitInput.addEventListener('input', (e) => {
    state.editDraft.unitLabel = e.target.value;
    syncEditSheetUI('cunit');
  });
  dom.editCountPorInput.addEventListener('input', (e) => {
    if (e.target.value === '') return;
    state.editDraft.portions = Math.max(0, Math.min(5000, Math.round(Number(e.target.value) || 0)));
    syncEditSheetUI('cpor');
  });
  dom.editCountPorMinus.addEventListener('click', () => {
    state.editDraft.portions = Math.max(0, (Number(state.editDraft.portions) || 0) - 5);
    syncEditSheetUI('');
  });
  dom.editCountPorPlus.addEventListener('click', () => {
    state.editDraft.portions = Math.min(5000, (Number(state.editDraft.portions) || 0) + 5);
    syncEditSheetUI('');
  });

  dom.btnSaveEditingDish.addEventListener('click', () => {
    const item = state.items.find((x) => x.id === state.editingItemId);
    if (!item || !state.editDraft) return;
    const newName = dom.editDishName.value.trim();
    if (!newName) {
      showToast('Tên món không được để trống nhé!');
      return;
    }
    item.name = newName;
    item.mode = state.editDraft.mode;
    item.amountPerPortion = state.editDraft.amountPerPortion;
    item.unitLabel = state.editDraft.unitLabel;
    item.portions = item.mode === 'note_only' ? 0 : state.editDraft.portions;
    item.note = dom.editDishNote.value.trim();

    closeEditSheet();
    renderSummary();
    renderMenuList();
    scheduleAutoSave(false);
    showToast(`✓ Đã cập nhật: ${item.name}`);
  });

  dom.btnDeleteEditingDish.addEventListener('click', () => {
    const item = state.items.find((x) => x.id === state.editingItemId);
    if (!item) return;
    askConfirm(
      'Xóa món này?',
      `Ba có chắc muốn bỏ món "${item.name}" khỏi thực đơn hôm nay không?`,
      'Đồng ý xóa',
      () => {
        state.items = state.items.filter((x) => x.id !== item.id);
        closeEditSheet();
        renderSummary();
        renderMenuList();
        scheduleAutoSave(false);
        showToast(`Đã bỏ món: ${item.name}`);
      }
    );
  });

  // -------- MÀN HÌNH 2: XUẤT ẢNH GỬI ĐI CHỢ --------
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

  dom.btnModeShopping.addEventListener('click', () => {
    state.exportMode = 'shopping';
    dom.btnModeShopping.classList.add('active');
    dom.btnModeMenu.classList.remove('active');
    renderCanvasPreview();
  });

  dom.btnModeMenu.addEventListener('click', () => {
    state.exportMode = 'menu';
    dom.btnModeMenu.classList.add('active');
    dom.btnModeShopping.classList.remove('active');
    renderCanvasPreview();
  });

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
      showToast('Chưa có món nào để tải ảnh!');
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
    if (state.items.length === 0) return;
    renderCanvasPreview();
    await scheduleAutoSave(true);
    const filename = getExportFilename(state.date, state.exportMode);
    const blob = await canvasToPngBlob(dom.menuPreviewCanvas);
    if (!blob) return triggerDownloadFromCanvas(dom.menuPreviewCanvas, filename);
    try {
      const file = new File([blob], filename, { type: 'image/png' });
      await navigator.share({
        title: `Phiếu đi chợ ngày ${window.CanTinExport.formatDateShort(state.date)}`,
        files: [file]
      });
    } catch (err) {
      if (err && err.name !== 'AbortError') {
        triggerDownloadFromCanvas(dom.menuPreviewCanvas, filename);
      }
    }
  });

  dom.btnCopyImage.addEventListener('click', async () => {
    if (state.items.length === 0) return;
    renderCanvasPreview();
    await scheduleAutoSave(true);
    const blob = await canvasToPngBlob(dom.menuPreviewCanvas);
    if (!blob || !navigator.clipboard || typeof ClipboardItem === 'undefined') {
      showToast('Ba bấm nút xanh to "TẢI ẢNH VỀ MÁY" để gửi Zalo nhé!');
      return;
    }
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast('✅ Đã sao chép ảnh! Dán thẳng vào Zalo là gửi được.');
    } catch (e) {
      showToast('Ba bấm nút xanh to "TẢI ẢNH VỀ MÁY" để gửi Zalo nhé!');
    }
  });

  // -------- MÀN HÌNH 3: KHO MÓN QUEN --------
  function syncLibFormMode() {
    const m = dom.libDishMode.value;
    dom.libSpecRow.hidden = m === 'note_only';
    dom.libUnitGroup.hidden = m !== 'count';
    if (m === 'count') {
      dom.libAmountLabel.textContent = 'Số lượng/phần:';
      dom.libDishAmount.value = '2';
    } else {
      dom.libAmountLabel.textContent = 'Gram/phần:';
      dom.libDishAmount.value = '200';
    }
  }

  dom.libDishMode.addEventListener('change', syncLibFormMode);

  dom.libraryAddForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = dom.libDishName.value.trim();
    const mode = dom.libDishMode.value;
    const amt = mode === 'count' ? Number(dom.libDishAmount.value) || 2 : Number(dom.libDishAmount.value) || 200;
    const unit = mode === 'count' ? dom.libDishUnit.value.trim() || 'trứng' : 'g';
    const cat = dom.libDishCategory.value;

    if (!name) {
      showToast('Ba hãy nhập tên món quen mới nhé!');
      return;
    }
    if (state.library.some((d) => d.name.trim().toLowerCase() === name.toLowerCase())) {
      showToast('Món này đã có sẵn trong Kho rồi!');
      return;
    }

    await ensureInLibrary({ name, category: cat, mode, amountPerPortion: amt, unitLabel: unit });
    dom.libDishName.value = '';
    syncLibFormMode();
    renderLibraryTab();
    showToast(`✓ Đã lưu "${name}" vào Kho`);
  });

  dom.libraryFilters.addEventListener('click', (e) => {
    const btn = e.target.closest('.chip-btn');
    if (!btn) return;
    state.libraryFilter = btn.dataset.filter;
    dom.libraryFilters.querySelectorAll('.chip-btn').forEach((b) => b.classList.toggle('active', b === btn));
    renderLibraryTab();
  });

  function renderLibraryTab() {
    const list =
      state.libraryFilter === 'Tất cả'
        ? state.library
        : state.library.filter((d) => d.category === state.libraryFilter);

    if (list.length === 0) {
      dom.libraryListContainer.innerHTML = `<div class="empty-box"><p>Chưa có món nào trong mục này.</p></div>`;
      return;
    }

    dom.libraryListContainer.innerHTML = '';
    list.forEach((dish) => {
      const row = document.createElement('div');
      row.className = 'lib-row';
      row.innerHTML = `
        <div class="lib-row-info">
          <div class="lib-row-name">${escapeHtml(dish.name)}</div>
          <div class="lib-row-sub">${escapeHtml(dish.category)} • ${escapeHtml(getDishMetaShort(dish))}</div>
        </div>
        <div class="lib-row-btns">
          <button type="button" class="lib-plus-btn">+ Thêm</button>
          <button type="button" class="lib-del-btn">Xóa</button>
        </div>
      `;

      row.querySelector('.lib-plus-btn').addEventListener('click', () => {
        addDishToCurrentMenu({
          name: dish.name,
          category: dish.category,
          mode: dish.mode || 'weight',
          amountPerPortion: dish.amountPerPortion || 200,
          unitLabel: dish.unitLabel || 'g',
          portions: state.defaultPortions
        });
      });

      row.querySelector('.lib-del-btn').addEventListener('click', () => {
        askConfirm('Xóa món quen?', `Bỏ "${dish.name}" khỏi Kho Món Quen?`, 'Xóa', () => {
          state.library = state.library.filter((d) => d.id !== dish.id);
          cacheAllLocally();
          renderLibraryTab();
          if (state.serverConnected) {
            apiRequest(`/api/library/${encodeURIComponent(dish.id)}`, { method: 'DELETE' }).catch(() => {});
          }
          showToast(`Đã xóa "${dish.name}"`);
        });
      });

      dom.libraryListContainer.appendChild(row);
    });
  }

  // -------- MÀN HÌNH 4: LỊCH SỬ & RÀ SOÁT --------
  function updateHistoryBadge() {
    const c = state.menus.length;
    dom.historyCountBadge.hidden = c === 0;
    dom.historyCountBadge.textContent = String(c);
  }

  function populateHistoryMonthOptions() {
    const months = [...new Set(state.menus.map((m) => (m.date || '').slice(0, 7)).filter((x) => /^\d{4}-\d{2}$/.test(x)))].sort().reverse();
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
      if (state.historyMonth !== 'ALL' && !(entry.date || '').startsWith(state.historyMonth)) return false;
      if (state.historySearch) {
        const hit = (entry.items || []).some((it) => (it.name || '').toLowerCase().includes(state.historySearch));
        const noteHit = (entry.note || '').toLowerCase().includes(state.historySearch);
        return hit || noteHit;
      }
      return true;
    });
  }

  function renderHistoryTab() {
    const list = getFilteredMenus();
    let totalPor = 0;
    let totalG = 0;
    list.forEach((e) => {
      const s = window.CanTinExport.summarizeItems(e.items || []);
      totalPor += s.totalPortions;
      totalG += s.totalGrams;
    });

    dom.auditDayCount.textContent = String(list.length);
    dom.auditTotalPortions.textContent = window.CanTinExport.formatNumberVi(totalPor);
    dom.auditTotalKg.textContent = window.CanTinExport.formatWeightMain(totalG);

    if (list.length === 0) {
      dom.historyListContainer.innerHTML = `<div class="empty-box"><p>Chưa tìm thấy thực đơn nào phù hợp.</p></div>`;
      return;
    }

    dom.historyListContainer.innerHTML = '';
    list.forEach((entry) => {
      const s = window.CanTinExport.summarizeItems(entry.items || []);
      const extra = s.extraUnitsList.length > 0 ? ` + ${s.extraUnitsList.join(' + ')}` : '';
      const dishSummary = (entry.items || [])
        .map((it) => {
          if (it.mode === 'note_only') return it.name;
          if (it.mode === 'count') {
            return `${it.name} (${round2((it.amountPerPortion || 2) * (it.portions || 0))} ${it.unitLabel || 'trứng'})`;
          }
          return `${it.name} (${window.CanTinExport.formatWeightMain((it.amountPerPortion || 200) * (it.portions || 0))})`;
        })
        .join(', ');

      const card = document.createElement('div');
      card.className = 'hist-card';
      card.innerHTML = `
        <div class="hist-head">
          <span class="hist-date">${escapeHtml(window.CanTinExport.formatDateVietnamese(entry.date).replace(', ngày ', ', '))}</span>
          <span class="hist-totals">${window.CanTinExport.formatNumberVi(s.totalPortions)} phần • ${window.CanTinExport.formatWeightMain(s.totalGrams)}${escapeHtml(extra)}</span>
        </div>
        <div class="hist-dishes-text">${escapeHtml(dishSummary)}</div>
        <div class="hist-actions">
          <button type="button" class="hist-btn open">✏️ Mở xem / sửa</button>
          <button type="button" class="hist-btn photo">📸 Tải ảnh ngày này</button>
          <button type="button" class="hist-btn copy">🔄 Chép sang hôm nay</button>
          <button type="button" class="hist-btn del">🗑 Xóa ngày này</button>
        </div>
      `;

      card.querySelector('.hist-btn.open').addEventListener('click', () => {
        loadMenuForDate(entry.date, false);
        switchTab('planner');
        showToast(`Đã mở ngày ${window.CanTinExport.formatDateShort(entry.date)}`);
      });

      card.querySelector('.hist-btn.photo').addEventListener('click', () => {
        const c = document.createElement('canvas');
        window.CanTinExport.renderToCanvas(c, {
          canteenName: entry.canteenName || state.canteenName,
          date: entry.date,
          defaultPortions: entry.defaultPortions,
          items: entry.items || [],
          note: entry.note || '',
          mode: 'shopping'
        });
        triggerDownloadFromCanvas(c, getExportFilename(entry.date, 'shopping'));
        showToast(`📸 Đã tải ảnh ngày ${window.CanTinExport.formatDateShort(entry.date)}`);
      });

      card.querySelector('.hist-btn.copy').addEventListener('click', () => {
        state.date = getTodayOffsetISO(0);
        state.items = (entry.items || []).map((it) => ({ ...it, id: makeId('dish') }));
        state.note = entry.note || '';
        dom.shoppingNoteInput.value = state.note;
        renderDateUI();
        renderSummary();
        renderMenuList();
        scheduleAutoSave(true);
        switchTab('planner');
        showToast('✓ Đã chép thực đơn sang Hôm nay!');
      });

      card.querySelector('.hist-btn.del').addEventListener('click', () => {
        askConfirm(
          'Xóa lịch sử ngày này?',
          `Xóa thực đơn ngày ${window.CanTinExport.formatDateShort(entry.date)} khỏi dữ liệu?`,
          'Đồng ý xóa',
          () => {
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

  dom.btnExportCsv.addEventListener('click', () => {
    const monthParam = state.historyMonth !== 'ALL' ? `?month=${encodeURIComponent(state.historyMonth)}` : '';
    if (state.serverConnected) {
      window.location.href = `/api/export/csv${monthParam}`;
      showToast('📥 Đang tải file Excel rà soát...');
      return;
    }

    const list = getFilteredMenus();
    const rows = [['Ngày', 'STT', 'Tên món ăn', 'Loại món', 'Định lượng/phần', 'Số phần', 'Tổng cần mua', 'Ghi chú']];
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
      rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'RaSoat_ThucDon_CanTin.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast('📥 Đã tải file Excel rà soát!');
  });

  // -------- KHỞI CHẠY --------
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
      const todayISO = data.today || getTodayOffsetISO(0);
      if (state.menus.length === 0) {
        state.menus = [buildFallbackSeedMenu(todayISO)];
      }
      const hasToday = state.menus.some((m) => m.date === todayISO);
      state.date = hasToday ? todayISO : (state.menus[0] ? state.menus[0].date : todayISO);
      cacheAllLocally();
    } catch (err) {
      state.serverConnected = false;
      state.storageType = 'offline';
      const localSettings = safeLoadJSON(STORAGE_KEYS.SETTINGS, {});
      state.canteenName = localSettings.canteenName || 'CĂN TIN CƠM TRƯA';
      state.fontSize = localSettings.fontSize || 'large';
      state.defaultPortions = Number(localSettings.lastPortions) || 35;
      state.library = safeLoadJSON(STORAGE_KEYS.LIBRARY, FALLBACK_LIBRARY.slice());
      const todayISO = getTodayOffsetISO(0);
      const savedMenus = safeLoadJSON(STORAGE_KEYS.MENUS, null);
      if (Array.isArray(savedMenus) && savedMenus.length > 0) {
        state.menus = savedMenus;
      } else {
        state.menus = [buildFallbackSeedMenu(todayISO)];
      }
      // Nếu mở lần đầu hôm nay mà hôm qua có thực đơn mẫu (hoặc hôm nay có), mở hôm nay; nếu hôm nay trống mà chỉ có 1 bản mẫu cũ ngày hôm qua -> mở ngày đó cho dễ thấy!
      const hasToday = state.menus.some((m) => m.date === todayISO);
      state.date = hasToday ? todayISO : (state.menus[0] ? state.menus[0].date : todayISO);
    }

    updateSyncStatus();
    applyFontSize(state.fontSize, false);
    dom.canteenNameInput.value = state.canteenName;
    dom.headerCanteenTitle.textContent = state.canteenName.toUpperCase();
    updateHistoryBadge();
    loadMenuForDate(state.date, false);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (state.activeTab === 'export') renderCanvasPreview();
      });
    }
  }

  init();
})();
