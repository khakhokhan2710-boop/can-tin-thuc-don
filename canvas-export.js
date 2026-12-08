/* ==========================================================
   CANVAS-EXPORT.JS — VẼ ẢNH PHIẾU THỰC ĐƠN & ĐI CHỢ SIÊU RÕ
   Hỗ trợ đủ 3 kiểu món: tính kg (200g/phần), tính trứng/cái, và món chỉ ghi tên
   ========================================================== */

window.CanTinExport = (function () {
  const FONT_FAMILY = '"Be Vietnam Pro", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';

  const WEEKDAYS_VI = [
    'Chủ Nhật',
    'Thứ Hai',
    'Thứ Ba',
    'Thứ Tư',
    'Thứ Năm',
    'Thứ Sáu',
    'Thứ Bảy'
  ];

  function parseDateParts(isoDateStr) {
    if (!isoDateStr || !/^\d{4}-\d{2}-\d{2}$/.test(isoDateStr)) {
      const now = new Date();
      return {
        year: now.getFullYear(),
        month: now.getMonth() + 1,
        day: now.getDate(),
        dateObj: now
      };
    }
    const [y, m, d] = isoDateStr.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    return { year: y, month: m, day: d, dateObj };
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatDateVietnamese(isoDateStr) {
    const { year, month, day, dateObj } = parseDateParts(isoDateStr);
    const weekday = WEEKDAYS_VI[dateObj.getDay()];
    return `${weekday}, ngày ${pad2(day)}/${pad2(month)}/${year}`;
  }

  function formatDateShort(isoDateStr) {
    const { year, month, day } = parseDateParts(isoDateStr);
    return `${pad2(day)}-${pad2(month)}-${year}`;
  }

  function formatNumberVi(n) {
    return Number(n || 0).toLocaleString('vi-VN');
  }

  function formatDecimalVi(n) {
    const rounded = Math.round((Number(n) || 0) * 100) / 100;
    return rounded.toString().replace('.', ',');
  }

  function formatWeightMain(totalGrams) {
    const g = Math.max(0, Math.round(Number(totalGrams) || 0));
    if (g < 1000) {
      return `${formatNumberVi(g)} g`;
    }
    return `${formatDecimalVi(g / 1000)} kg`;
  }

  function formatWeightSub(totalGrams) {
    const g = Math.max(0, Math.round(Number(totalGrams) || 0));
    if (g < 1000) {
      if (g > 0 && g % 100 === 0) return `${g / 100} lạng`;
      return '';
    }
    const kgWhole = Math.floor(g / 1000);
    const remGrams = g % 1000;
    if (remGrams === 0) return '';
    if (remGrams % 100 === 0) return `${kgWhole} ký ${remGrams / 100} lạng`;
    return `${formatNumberVi(g)} g`;
  }

  function summarizeItems(items) {
    let totalPortions = 0;
    let totalGrams = 0;
    const extraUnitsMap = {};

    (items || []).forEach((item) => {
      const mode = item.mode || 'weight';
      if (mode === 'note_only') return;

      const portions = Math.max(0, Math.round(Number(item.portions) || 0));
      const amt = Number(item.amountPerPortion ?? item.gramsPerPortion ?? (mode === 'count' ? 2 : 200)) || 0;

      totalPortions += portions;
      if (mode === 'count') {
        const unit = (item.unitLabel || 'cái').trim() || 'cái';
        extraUnitsMap[unit] = (extraUnitsMap[unit] || 0) + amt * portions;
      } else {
        totalGrams += amt * portions;
      }
    });

    const extraUnitsList = Object.entries(extraUnitsMap)
      .filter(([, total]) => total > 0)
      .map(([unit, total]) => `${formatDecimalVi(total)} ${unit}`);

    return {
      totalPortions,
      totalGrams: Math.round(totalGrams),
      extraUnitsList
    };
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth) {
    const raw = String(text || '').trim();
    if (!raw) return [];
    const paragraphs = raw.split(/\r?\n/);
    const result = [];

    paragraphs.forEach((para) => {
      const words = para.trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) return;
      let current = words[0];

      for (let i = 1; i < words.length; i++) {
        const test = current + ' ' + words[i];
        if (ctx.measureText(test).width <= maxWidth) {
          current = test;
        } else {
          result.push(current);
          current = words[i];
        }
      }
      result.push(current);
    });

    return result;
  }

  function getCategoryStyle(category) {
    switch (category) {
      case 'Món xào':
        return { bg: '#DCFCE7', border: '#4ADE80', text: '#14532D', label: 'Món xào' };
      case 'Món canh':
        return { bg: '#DBEAFE', border: '#60A5FA', text: '#1E3A8A', label: 'Món canh' };
      case 'Món sáng / Kèm':
      case 'Khác':
        return { bg: '#F3E8FF', border: '#C084FC', text: '#581C87', label: category };
      default:
        return { bg: '#FEF3C7', border: '#F59E0B', text: '#78350F', label: 'Món mặn' };
    }
  }

  function renderToCanvas(canvas, data) {
    const ctx = canvas.getContext('2d');
    const W = 1080;
    const PAD = 42;
    const INNER_W = W - PAD * 2;
    const mode = data.mode === 'menu' ? 'menu' : 'shopping';
    const items = Array.isArray(data.items) ? data.items : [];
    const canteenName = (data.canteenName || 'CĂN TIN CƠM TRƯA').trim().toUpperCase();
    const dateText = formatDateVietnamese(data.date).toUpperCase();
    const noteText = (data.note || '').trim();

    const summary = summarizeItems(items);
    const buySummaryParts = [];
    if (summary.totalGrams > 0 || summary.extraUnitsList.length === 0) {
      buySummaryParts.push(formatWeightMain(summary.totalGrams));
    }
    summary.extraUnitsList.forEach((u) => buySummaryParts.push(u));
    const buySummaryJoined = buySummaryParts.join('  +  ');

    // -------- ĐO CHIỀU CAO TRƯỚC KHI VẼ --------
    canvas.width = W;
    canvas.height = 100;

    const headerH = 178;
    const dateBoxH = 84;
    const summaryH = mode === 'shopping' ? 132 : 0;

    const nameColW = mode === 'shopping' ? 450 : 680;
    const rowLayouts = items.map((item) => {
      const itemMode = item.mode || 'weight';
      ctx.font = `800 30px ${FONT_FAMILY}`;
      const nameLines = wrapLines(ctx, item.name || 'Chưa đặt tên', nameColW);

      let noteLines = [];
      if (item.note && item.note.trim()) {
        ctx.font = `600 22px ${FONT_FAMILY}`;
        noteLines = wrapLines(ctx, `Ghi chú: ${item.note.trim()}`, nameColW);
      }

      const nameBlockH = Math.max(1, nameLines.length) * 38;
      const noteBlockH = noteLines.length > 0 ? noteLines.length * 28 + 6 : 0;
      const minH = itemMode === 'note_only' && noteLines.length === 0 ? 78 : 96;
      const rowH = Math.max(minH, 20 + nameBlockH + noteBlockH + 20);
      return { item, itemMode, nameLines, noteLines, rowH };
    });

    const tableHeaderH = 64;
    const rowsTotalH = rowLayouts.length > 0 ? rowLayouts.reduce((s, r) => s + r.rowH, 0) : 150;
    const grandTotalBarH = mode === 'shopping' && items.length > 0 ? 96 : 0;

    let noteBoxLines = [];
    let noteBoxH = 0;
    if (noteText && mode === 'shopping') {
      ctx.font = `700 26px ${FONT_FAMILY}`;
      noteBoxLines = wrapLines(ctx, noteText, INNER_W - 56);
      noteBoxH = 72 + noteBoxLines.length * 36 + 24;
    }

    const footerH = 76;
    const totalH =
      headerH +
      24 +
      dateBoxH +
      (summaryH > 0 ? 20 + summaryH : 0) +
      22 +
      tableHeaderH +
      rowsTotalH +
      (grandTotalBarH > 0 ? 16 + grandTotalBarH : 0) +
      (noteBoxH > 0 ? 22 + noteBoxH : 0) +
      20 +
      footerH;

    canvas.width = W;
    canvas.height = totalH;

    // -------- VẼ NỀN --------
    ctx.fillStyle = '#FAF7F0';
    ctx.fillRect(0, 0, W, totalH);

    ctx.strokeStyle = '#C9BFA9';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, W - 4, totalH - 4);

    // 1. HEADER
    const headerGrad = ctx.createLinearGradient(0, 0, W, headerH);
    if (mode === 'shopping') {
      headerGrad.addColorStop(0, '#7C2D12');
      headerGrad.addColorStop(0.55, '#9A3412');
      headerGrad.addColorStop(1, '#B45309');
    } else {
      headerGrad.addColorStop(0, '#14532D');
      headerGrad.addColorStop(0.6, '#166534');
      headerGrad.addColorStop(1, '#15803D');
    }
    ctx.fillStyle = headerGrad;
    ctx.fillRect(0, 0, W, headerH);

    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(0, headerH - 8, W, 8);

    ctx.fillStyle = '#FDE68A';
    ctx.font = `800 27px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(canteenName, W / 2, 50);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `900 46px ${FONT_FAMILY}`;
    ctx.fillText(mode === 'shopping' ? 'PHIẾU THỰC ĐƠN & ĐI CHỢ' : 'THỰC ĐƠN CƠM TRƯA', W / 2, 114);

    let y = headerH + 24;

    // 2. NGÀY THÁNG
    roundRectPath(ctx, PAD, y, INNER_W, dateBoxH, 16);
    ctx.fillStyle = '#FEF3C7';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#D97706';
    ctx.stroke();

    ctx.fillStyle = '#78350F';
    ctx.font = `900 36px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(dateText, W / 2, y + dateBoxH / 2 + 1);
    y += dateBoxH;

    // 3. TÓM TẮT (SỐ PHẦN + TỔNG KG / TRỨNG)
    if (mode === 'shopping') {
      y += 20;
      const gap = 18;
      const leftBoxW = 430;
      const rightBoxW = INNER_W - leftBoxW - gap;

      // Hộp trái: Tổng số phần
      roundRectPath(ctx, PAD, y, leftBoxW, summaryH, 16);
      ctx.fillStyle = '#FFFBEB';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#D97706';
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#92400E';
      ctx.font = `800 22px ${FONT_FAMILY}`;
      ctx.fillText('TỔNG SỐ PHẦN ĂN', PAD + 24, y + 34);

      ctx.fillStyle = '#78350F';
      ctx.font = `900 44px ${FONT_FAMILY}`;
      ctx.fillText(`${formatNumberVi(summary.totalPortions)} phần`, PAD + 24, y + 80);

      ctx.fillStyle = '#78350F';
      ctx.font = `700 20px ${FONT_FAMILY}`;
      ctx.fillText(`(${items.length} món trong thực đơn)`, PAD + 24, y + 114);

      // Hộp phải: Tổng mua
      const rightX = PAD + leftBoxW + gap;
      roundRectPath(ctx, rightX, y, rightBoxW, summaryH, 16);
      ctx.fillStyle = '#DCFCE7';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#15803D';
      ctx.stroke();

      ctx.fillStyle = '#166534';
      ctx.font = `800 22px ${FONT_FAMILY}`;
      ctx.fillText('TỔNG ĐỒ ĂN CẦN MUA', rightX + 24, y + 34);

      ctx.fillStyle = '#14532D';
      ctx.font = `900 42px ${FONT_FAMILY}`;
      ctx.fillText(formatWeightMain(summary.totalGrams), rightX + 24, y + 80);

      if (summary.extraUnitsList.length > 0) {
        ctx.fillStyle = '#166534';
        ctx.font = `800 24px ${FONT_FAMILY}`;
        ctx.fillText(`+ ${summary.extraUnitsList.join(' + ')}`, rightX + 24, y + 114);
      } else {
        ctx.fillStyle = '#166534';
        ctx.font = `700 20px ${FONT_FAMILY}`;
        ctx.fillText(`(${formatNumberVi(summary.totalGrams)} gram)`, rightX + 24, y + 114);
      }

      y += summaryH;
    }

    // 4. BẢNG DANH SÁCH MÓN
    y += 22;
    const tableTotalH = tableHeaderH + rowsTotalH;
    roundRectPath(ctx, PAD, y, INNER_W, tableTotalH, 16);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#B8AE99';
    ctx.stroke();

    ctx.save();
    roundRectPath(ctx, PAD, y, INNER_W, tableTotalH, 16);
    ctx.clip();

    ctx.fillStyle = '#181612';
    ctx.fillRect(PAD, y, INNER_W, tableHeaderH);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 24px ${FONT_FAMILY}`;
    ctx.textBaseline = 'middle';

    const colSttX = PAD + 44;
    const colNameX = PAD + 94;
    const colBuyRightX = PAD + 760;
    const colPortionRightX = PAD + INNER_W - 24;

    if (mode === 'shopping') {
      ctx.textAlign = 'center';
      ctx.fillText('STT', colSttX, y + tableHeaderH / 2);
      ctx.textAlign = 'left';
      ctx.fillText('TÊN MÓN ĂN', colNameX, y + tableHeaderH / 2);
      ctx.textAlign = 'right';
      ctx.fillText('SỐ LƯỢNG MUA', colBuyRightX, y + tableHeaderH / 2);
      ctx.fillText('SỐ PHẦN', colPortionRightX, y + tableHeaderH / 2);
    } else {
      ctx.textAlign = 'center';
      ctx.fillText('STT', colSttX, y + tableHeaderH / 2);
      ctx.textAlign = 'left';
      ctx.fillText('DANH SÁCH MÓN HÔM NAY', colNameX, y + tableHeaderH / 2);
      ctx.textAlign = 'right';
      ctx.fillText('LOẠI MÓN', colPortionRightX, y + tableHeaderH / 2);
    }

    let rowY = y + tableHeaderH;

    if (rowLayouts.length === 0) {
      ctx.fillStyle = '#6B6459';
      ctx.font = `700 30px ${FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.fillText('Chưa có món ăn nào — Hãy thêm món ở trên!', W / 2, rowY + 75);
      rowY += 150;
    } else {
      rowLayouts.forEach((layout, idx) => {
        const { item, itemMode, nameLines, noteLines, rowH } = layout;
        const midY = rowY + rowH / 2;

        ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#FBF8F1';
        ctx.fillRect(PAD, rowY, INNER_W, rowH);

        if (idx > 0) {
          ctx.strokeStyle = '#DDD5C4';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(PAD, rowY);
          ctx.lineTo(PAD + INNER_W, rowY);
          ctx.stroke();
        }

        // STT tròn
        ctx.beginPath();
        ctx.arc(colSttX, midY, 21, 0, Math.PI * 2);
        ctx.fillStyle = itemMode === 'note_only' && mode === 'shopping' ? '#6B6459' : '#181612';
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = `900 22px ${FONT_FAMILY}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(idx + 1), colSttX, midY + 1);

        // Tên món ăn + ghi chú riêng
        const totalTextH = nameLines.length * 38 + (noteLines.length > 0 ? noteLines.length * 28 + 4 : 0);
        let textY = rowY + (rowH - totalTextH) / 2 + 19;

        ctx.fillStyle = '#181612';
        ctx.font = `800 30px ${FONT_FAMILY}`;
        ctx.textAlign = 'left';
        nameLines.forEach((line) => {
          ctx.fillText(line, colNameX, textY);
          textY += 38;
        });

        if (noteLines.length > 0) {
          ctx.fillStyle = '#78350F';
          ctx.font = `600 22px ${FONT_FAMILY}`;
          noteLines.forEach((line) => {
            ctx.fillText(line, colNameX, textY);
            textY += 28;
          });
        }

        if (mode === 'shopping') {
          if (itemMode === 'note_only') {
            ctx.textAlign = 'right';
            ctx.fillStyle = '#9C9486';
            ctx.font = `700 28px ${FONT_FAMILY}`;
            ctx.fillText('—', colBuyRightX, midY);
            ctx.fillText('—', colPortionRightX, midY);
          } else if (itemMode === 'count') {
            const per = Number(item.amountPerPortion) || 2;
            const por = Number(item.portions) || 0;
            const unit = (item.unitLabel || 'trứng').trim() || 'trứng';
            const totalUnits = per * por;

            ctx.textAlign = 'right';
            ctx.fillStyle = '#14532D';
            ctx.font = `900 34px ${FONT_FAMILY}`;
            ctx.fillText(`${formatDecimalVi(totalUnits)} ${unit}`, colBuyRightX, midY - 14);

            ctx.fillStyle = '#5C5549';
            ctx.font = `700 20px ${FONT_FAMILY}`;
            ctx.fillText(`(${formatDecimalVi(per)} ${unit} / phần)`, colBuyRightX, midY + 20);

            ctx.fillStyle = '#181612';
            ctx.font = `900 32px ${FONT_FAMILY}`;
            ctx.fillText(`${formatNumberVi(por)} phần`, colPortionRightX, midY);
          } else {
            const grams = Number(item.amountPerPortion ?? item.gramsPerPortion ?? 200) || 200;
            const por = Number(item.portions) || 0;
            const totalG = grams * por;

            ctx.textAlign = 'right';
            ctx.fillStyle = '#14532D';
            ctx.font = `900 36px ${FONT_FAMILY}`;
            ctx.fillText(formatWeightMain(totalG), colBuyRightX, midY - 14);

            ctx.fillStyle = '#5C5549';
            ctx.font = `700 20px ${FONT_FAMILY}`;
            const subHint = formatWeightSub(totalG);
            ctx.fillText(subHint ? `${formatNumberVi(grams)}g/phần • ${subHint}` : `(${formatNumberVi(grams)}g / phần)`, colBuyRightX, midY + 20);

            ctx.fillStyle = '#181612';
            ctx.font = `900 32px ${FONT_FAMILY}`;
            ctx.fillText(`${formatNumberVi(por)} phần`, colPortionRightX, midY);
          }
        } else {
          // Chế độ thực đơn dán tường
          const catStyle = getCategoryStyle(item.category);
          ctx.font = `800 23px ${FONT_FAMILY}`;
          const tagW = ctx.measureText(catStyle.label).width + 34;
          const tagX = colPortionRightX - tagW;
          const tagY = midY - 21;
          roundRectPath(ctx, tagX, tagY, tagW, 42, 12);
          ctx.fillStyle = catStyle.bg;
          ctx.fill();
          ctx.strokeStyle = catStyle.border;
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = catStyle.text;
          ctx.textAlign = 'center';
          ctx.fillText(catStyle.label, tagX + tagW / 2, tagY + 22);
        }

        rowY += rowH;
      });
    }

    ctx.restore();
    y += tableTotalH;

    // 5. THANH TỔNG CỘNG (GIỐNG DÒNG GẠCH CHÂN 255 PHẦN CỦA BA)
    if (grandTotalBarH > 0) {
      y += 16;
      roundRectPath(ctx, PAD, y, INNER_W, grandTotalBarH, 16);
      ctx.fillStyle = '#14532D';
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `900 34px ${FONT_FAMILY}`;
      ctx.fillText(`TỔNG CỘNG: ${formatNumberVi(summary.totalPortions)} PHẦN`, PAD + 26, y + grandTotalBarH / 2);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#FEF08A';
      ctx.font = `900 38px ${FONT_FAMILY}`;
      ctx.fillText(buySummaryJoined, PAD + INNER_W - 26, y + grandTotalBarH / 2);

      y += grandTotalBarH;
    }

    // 6. HỘP GHI CHÚ
    if (noteBoxH > 0) {
      y += 22;
      roundRectPath(ctx, PAD, y, INNER_W, noteBoxH, 16);
      ctx.fillStyle = '#FEF3C7';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#D97706';
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#92400E';
      ctx.font = `900 25px ${FONT_FAMILY}`;
      ctx.fillText('GHI CHÚ DẶN NGƯỜI ĐI CHỢ:', PAD + 26, y + 34);

      ctx.fillStyle = '#181612';
      ctx.font = `700 26px ${FONT_FAMILY}`;
      let ny = y + 78;
      noteBoxLines.forEach((line) => {
        ctx.fillText(line, PAD + 26, ny);
        ny += 36;
      });

      y += noteBoxH;
    }

    // 7. CHÂN TRANG
    y += 20;
    const now = new Date();
    const timeLabel = `${pad2(now.getHours())}:${pad2(now.getMinutes())} ngày ${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()}`;
    ctx.fillStyle = '#6B6459';
    ctx.font = `600 21px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      mode === 'shopping'
        ? `Phiếu lập lúc ${timeLabel}  •  Mặc định 200g/phần`
        : `${canteenName}  •  Kính chúc quý khách dùng bữa ngon miệng!`,
      W / 2,
      y + 28
    );
  }

  return {
    formatDateVietnamese,
    formatDateShort,
    formatNumberVi,
    formatDecimalVi,
    formatWeightMain,
    formatWeightSub,
    summarizeItems,
    renderToCanvas
  };
})();
