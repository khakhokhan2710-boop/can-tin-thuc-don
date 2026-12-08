/* ==========================================================
   SERVER.JS — MÁY CHỦ WEB & API LƯU TRỮ DỮ LIỆU CĂN TIN
   Chạy tốt cả trên máy cá nhân lẫn khi deploy lên Railway
   ========================================================== */

const http = require('http');
const fs = require('fs');
const path = require('path');
const { createDatabase } = require('./db');

const PORT = Number(process.env.PORT) || 8765;
const HOST = '0.0.0.0';
const PUBLIC_FILES = {
  '/': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/index.html': { file: 'index.html', type: 'text/html; charset=utf-8' },
  '/styles.css': { file: 'styles.css', type: 'text/css; charset=utf-8' },
  '/canvas-export.js': { file: 'canvas-export.js', type: 'application/javascript; charset=utf-8' },
  '/app.js': { file: 'app.js', type: 'application/javascript; charset=utf-8' }
};

const db = createDatabase();

function sendJSON(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 2 * 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function csvEscape(val) {
  const str = String(val ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildMenusCsv(menus) {
  const header = [
    'Ngày',
    'STT',
    'Tên món ăn',
    'Loại món',
    'Kiểu tính',
    'Định lượng / phần',
    'Số phần',
    'Tổng cần mua',
    'Ghi chú món',
    'Ghi chú chung ngày'
  ];

  const rows = [header.map(csvEscape).join(',')];

  (menus || []).forEach((menu) => {
    const items = Array.isArray(menu.items) ? menu.items : [];
    items.forEach((it, idx) => {
      let typeLabel = 'Tính kg/gram';
      let perPortionLabel = `${it.amountPerPortion || 200}g`;
      let totalLabel = '';
      let portionsVal = it.portions || 0;

      if (it.mode === 'note_only') {
        typeLabel = 'Chỉ ghi thực đơn';
        perPortionLabel = '';
        totalLabel = '';
        portionsVal = '';
      } else if (it.mode === 'count') {
        typeLabel = `Tính theo ${it.unitLabel || 'cái'}`;
        perPortionLabel = `${it.amountPerPortion || 1} ${it.unitLabel || 'cái'}`;
        const totalCnt = Math.round((Number(it.amountPerPortion) || 0) * (Number(it.portions) || 0) * 100) / 100;
        totalLabel = `${totalCnt} ${it.unitLabel || 'cái'}`;
      } else {
        const totalG = (Number(it.amountPerPortion) || 0) * (Number(it.portions) || 0);
        totalLabel = totalG >= 1000 ? `${Math.round((totalG / 1000) * 100) / 100} kg` : `${totalG} g`;
      }

      rows.push(
        [
          menu.date,
          idx + 1,
          it.name,
          it.category || '',
          typeLabel,
          perPortionLabel,
          portionsVal,
          totalLabel,
          it.note || '',
          menu.note || ''
        ]
          .map(csvEscape)
          .join(',')
      );
    });
  });

  // Thêm UTF-8 BOM để mở trực tiếp bằng Microsoft Excel không bị lỗi font tiếng Việt
  return '\uFEFF' + rows.join('\r\n');
}

async function handleRequest(req, res) {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;

  try {
    // 1. Health check
    if (req.method === 'GET' && pathname === '/api/health') {
      return sendJSON(res, 200, { ok: true, storage: db.type, storageLabel: db.label });
    }

    // 2. Lấy toàn bộ dữ liệu khởi tạo
    if (req.method === 'GET' && pathname === '/api/bootstrap') {
      const payload = await db.getBootstrap();
      return sendJSON(res, 200, payload);
    }

    // 3. Lưu cài đặt (tên căn tin, cỡ chữ, số phần mặc định)
    if (req.method === 'PUT' && pathname === '/api/settings') {
      const body = await readJsonBody(req);
      const updated = await db.saveSettings(body);
      return sendJSON(res, 200, { ok: true, settings: updated });
    }

    // 4. Lưu / cập nhật thực đơn theo ngày
    const menuMatch = pathname.match(/^\/api\/menus\/(\d{4}-\d{2}-\d{2})$/);
    if (menuMatch) {
      const dateStr = menuMatch[1];
      if (req.method === 'PUT') {
        const body = await readJsonBody(req);
        const saved = await db.upsertMenu(dateStr, body);
        return sendJSON(res, 200, { ok: true, menu: saved });
      }
      if (req.method === 'DELETE') {
        await db.deleteMenu(dateStr);
        return sendJSON(res, 200, { ok: true });
      }
    }

    // 5. Thêm / xóa Kho Món Quen
    if (req.method === 'POST' && pathname === '/api/library') {
      const body = await readJsonBody(req);
      if (!body.name || !String(body.name).trim()) {
        return sendJSON(res, 400, { ok: false, error: 'Thiếu tên món ăn' });
      }
      const added = await db.addLibraryDish(body);
      return sendJSON(res, 200, { ok: true, dish: added });
    }

    const libMatch = pathname.match(/^\/api\/library\/([a-zA-Z0-9_-]+)$/);
    if (libMatch && req.method === 'DELETE') {
      await db.deleteLibraryDish(libMatch[1]);
      return sendJSON(res, 200, { ok: true });
    }

    // 6. Xuất CSV Excel để rà soát lịch sử
    if (req.method === 'GET' && pathname === '/api/export/csv') {
      const monthFilter = urlObj.searchParams.get('month') || '';
      let menus = await db.getAllMenus();
      if (/^\d{4}-\d{2}$/.test(monthFilter)) {
        menus = menus.filter((m) => (m.date || '').startsWith(monthFilter));
      }
      const csv = buildMenusCsv(menus);
      const suffix = monthFilter ? `_${monthFilter}` : '_TatCa';
      res.writeHead(200, {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="RaSoat_ThucDon_CanTin${suffix}.csv"`,
        'Cache-Control': 'no-store'
      });
      return res.end(csv);
    }

    // 7. Phục vụ tệp tĩnh của ứng dụng web
    if (req.method === 'GET' && PUBLIC_FILES[pathname]) {
      const target = PUBLIC_FILES[pathname];
      const filePath = path.join(__dirname, target.file);
      const content = fs.readFileSync(filePath);
      res.writeHead(200, {
        'Content-Type': target.type,
        'Cache-Control': 'no-store'
      });
      return res.end(content);
    }

    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Không tìm thấy trang yêu cầu');
  } catch (err) {
    console.error('[Server Error]', err);
    sendJSON(res, 500, { ok: false, error: err.message || 'Lỗi máy chủ' });
  }
}

db.init()
  .then(() => {
    const server = http.createServer(handleRequest);
    server.listen(PORT, HOST, () => {
      console.log(`🍚 Căn Tin Cơm Trưa đang chạy tại http://localhost:${PORT}`);
      console.log(`💾 Chế độ lưu dữ liệu: ${db.label} (${db.type})`);
    });
  })
  .catch((err) => {
    console.error('❌ Không thể khởi tạo cơ sở dữ liệu:', err);
    process.exit(1);
  });
