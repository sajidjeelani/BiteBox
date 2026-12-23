import { useEffect, useMemo, useState } from 'react';
import {
  X,
  Printer,
  Copy,
  Download,
  Check,
  SlidersHorizontal,
  BookOpen,
  Smartphone,
} from 'lucide-react';

const STORAGE_KEY = 'bitebox_thermal_settings_v1';

const DEFAULT_SETTINGS = {
  paperWidth: '58', // '58' | '76' | '80'
  mode: 'modern', // 'modern' | 'classic'
  fontSize: 'normal', // 'small' | 'normal' | 'large'
  sideMarginMm: 3, // prevents right-edge clipping on older 58mm printers
  feedLines: 4, // blank lines before auto-cutter / tear bar
  copies: 1, // 1 or 2 (Customer + Kitchen)
  showPhone: true,
  showAddress: true,
  showOptions: true,
  showNotes: true,
  showPayment: true,
};

function getCols(width) {
  if (width === '80') return 46;
  if (width === '76') return 40;
  return 32; // safest printable width for old & mobile 58mm printers
}

function padPair(left, right, width) {
  const l = String(left ?? '');
  const r = String(right ?? '');
  if (l.length + r.length + 1 <= width) {
    return l + ' '.repeat(width - l.length - r.length) + r;
  }
  const maxLeft = Math.max(4, width - r.length - 1);
  return `${l.slice(0, maxLeft)} ${r}`;
}

function centerText(text, width) {
  const t = String(text ?? '').trim();
  if (t.length >= width) return t.slice(0, width);
  const pad = Math.floor((width - t.length) / 2);
  return ' '.repeat(pad) + t;
}

function buildPlainTextReceipt(order, settings) {
  const cols = getCols(settings.paperWidth);
  const sep = '-'.repeat(cols);
  const eq = '='.repeat(cols);
  const rest = order.restaurant_info || {};
  const bb = order.bitebox_contact || {};
  const lines = [];

  lines.push(centerText(rest.name || 'BiteBox Partner', cols));
  if (rest.phone) lines.push(centerText(rest.phone, cols));
  if (rest.area) lines.push(centerText(rest.area, cols));
  lines.push(eq);
  lines.push(centerText(`ORDER #${order.order_number}`, cols));
  lines.push(centerText(new Date(order.placed_at).toLocaleString(), cols));
  lines.push(
    centerText(
      `*** ${order.delivery_mode === 'own_delivery' ? 'Own Delivery' : 'Delivery'} ***`,
      cols
    )
  );
  lines.push(sep);

  lines.push(`Customer: ${order.customer_name || '-'}`);
  if (settings.showPhone && order.delivery_phone) {
    lines.push(`Phone: ${order.delivery_phone}`);
  }
  if (settings.showAddress && order.delivery_address) {
    lines.push(`Addr: ${order.delivery_address}`);
  }
  lines.push(sep);

  for (const item of order.items || []) {
    const qtyName = `${item.quantity}x ${item.item_name}`;
    const price = `Rs.${Math.round(Number(item.total_price)).toLocaleString()}`;
    lines.push(padPair(qtyName, price, cols));

    if (
      settings.showOptions &&
      Array.isArray(item.selected_options) &&
      item.selected_options.length > 0
    ) {
      const optNames = item.selected_options
        .map((o) => o.option_name || o.name)
        .filter(Boolean)
        .join(', ');
      if (optNames) lines.push(`  - ${optNames}`);
    }
    if (settings.showNotes && item.special_instructions) {
      lines.push(`  * ${item.special_instructions}`);
    }
  }

  lines.push(sep);
  lines.push(padPair('Subtotal', `Rs.${Math.round(order.subtotal).toLocaleString()}`, cols));
  lines.push(
    padPair('Delivery Fee', `Rs.${Math.round(order.delivery_fee).toLocaleString()}`, cols)
  );
  if (Number(order.discount_amount) > 0) {
    lines.push(
      padPair('Discount', `-Rs.${Math.round(order.discount_amount).toLocaleString()}`, cols)
    );
  }
  lines.push(eq);
  lines.push(
    padPair('TOTAL', `Rs.${Math.round(order.total_amount).toLocaleString()}`, cols)
  );
  lines.push(eq);

  if (settings.showPayment) {
    lines.push(
      centerText(
        `Payment: ${String(order.payment_method || 'COD').toUpperCase()} (${String(
          order.payment_status || 'pending'
        ).toUpperCase()})`,
        cols
      )
    );
  }
  if (order.estimated_prep_minutes) {
    lines.push(centerText(`Est. Prep: ${order.estimated_prep_minutes} mins`, cols));
  }
  lines.push(sep);
  lines.push(centerText(bb.footer_note || 'Thank you for ordering!', cols));
  lines.push('');
  // Dynamic BiteBox contact details in small footer lines
  lines.push(centerText(`${bb.name || 'BiteBox'} - ${bb.tagline || 'Food Delivery'}`, cols));
  if (bb.phone) lines.push(centerText(`Tel: ${bb.phone}`, cols));
  if (bb.email) lines.push(centerText(bb.email, cols));
  if (bb.website) lines.push(centerText(bb.website, cols));
  if (bb.address) lines.push(centerText(bb.address, cols));

  for (let i = 0; i < Number(settings.feedLines || 0); i += 1) {
    lines.push('');
  }

  return lines.join('\n');
}

function buildPrintableHtml(order, settings, plainText) {
  const widthMm = Number(settings.paperWidth || 58);
  const marginMm = Number(settings.sideMarginMm ?? 3);
  const safeContentWidth = Math.max(40, widthMm - marginMm * 2);
  const baseFontPx =
    settings.fontSize === 'small' ? 10 : settings.fontSize === 'large' ? 13 : 11;
  const copies = Number(settings.copies || 1);
  const rest = order.restaurant_info || {};
  const bb = order.bitebox_contact || {};

  const renderCopy = (label) => {
    if (settings.mode === 'classic') {
      return `
        <div class="copy">
          ${copies > 1 ? `<div class="copy-tag">*** ${label} ***</div>` : ''}
          <pre class="classic">${plainText.replace(/</g, '&lt;')}</pre>
        </div>
      `;
    }

    const itemsHtml = (order.items || [])
      .map((item) => {
        const opts =
          settings.showOptions &&
          Array.isArray(item.selected_options) &&
          item.selected_options.length > 0
            ? `<div class="sub">- ${item.selected_options
                .map((o) => o.option_name || o.name)
                .filter(Boolean)
                .join(', ')}</div>`
            : '';
        const note =
          settings.showNotes && item.special_instructions
            ? `<div class="sub">* ${item.special_instructions}</div>`
            : '';
        return `
          <div class="item-row">
            <div class="item-left">
              <strong>${item.quantity}x ${item.item_name}</strong>
              ${opts}
              ${note}
            </div>
            <div class="item-right">Rs.${Math.round(Number(item.total_price)).toLocaleString()}</div>
          </div>
        `;
      })
      .join('');

    return `
      <div class="copy">
        ${copies > 1 ? `<div class="copy-tag">${label}</div>` : ''}
        <div class="center bold title">${rest.name || 'BiteBox Partner'}</div>
        ${rest.phone ? `<div class="center small">${rest.phone}</div>` : ''}
        ${rest.area ? `<div class="center small">${rest.area}</div>` : ''}
        <div class="line"></div>
        <div class="center bold order-no">#${order.order_number}</div>
        <div class="center small">${new Date(order.placed_at).toLocaleString()}</div>
        <div class="center small bold">*** ${
          order.delivery_mode === 'own_delivery' ? 'Own Delivery' : 'Delivery'
        } ***</div>
        <div class="line"></div>
        <div class="small"><strong>Customer:</strong> ${order.customer_name || '-'}</div>
        ${
          settings.showPhone && order.delivery_phone
            ? `<div class="small"><strong>Phone:</strong> ${order.delivery_phone}</div>`
            : ''
        }
        ${
          settings.showAddress && order.delivery_address
            ? `<div class="small wrap"><strong>Addr:</strong> ${order.delivery_address}</div>`
            : ''
        }
        <div class="line"></div>
        ${itemsHtml}
        <div class="line"></div>
        <div class="pair"><span>Subtotal</span><span>Rs.${Math.round(order.subtotal).toLocaleString()}</span></div>
        <div class="pair"><span>Delivery Fee</span><span>Rs.${Math.round(order.delivery_fee).toLocaleString()}</span></div>
        ${
          Number(order.discount_amount) > 0
            ? `<div class="pair"><span>Discount</span><span>-Rs.${Math.round(order.discount_amount).toLocaleString()}</span></div>`
            : ''
        }
        <div class="line-strong"></div>
        <div class="pair total"><span>Total</span><span>Rs.${Math.round(order.total_amount).toLocaleString()}</span></div>
        <div class="line-strong"></div>
        ${
          settings.showPayment
            ? `<div class="center small">Payment: ${String(order.payment_method || 'COD').toUpperCase()} (${String(
                order.payment_status || 'pending'
              ).toUpperCase()})</div>`
            : ''
        }
        ${
          order.estimated_prep_minutes
            ? `<div class="center small">Est. Prep: ${order.estimated_prep_minutes} mins</div>`
            : ''
        }
        <div class="center bold thanks">${bb.footer_note || 'Thank you for ordering!'}</div>
        <div class="line"></div>
        <div class="center footer-meta">
          <div><strong>${bb.name || 'BiteBox'}</strong> • ${bb.tagline || '0% Commission Food Delivery'}</div>
          <div>${[bb.phone, bb.email].filter(Boolean).join(' • ')}</div>
          <div>${[bb.website, bb.address].filter(Boolean).join(' • ')}</div>
        </div>
        <div style="height:${Number(settings.feedLines || 4) * 5}mm;"></div>
      </div>
    `;
  };

  const body =
    copies === 2
      ? renderCopy('CUSTOMER COPY') + `<div class="cut"></div>` + renderCopy('KITCHEN COPY')
      : renderCopy('CUSTOMER COPY');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Receipt #${order.order_number}</title>
<style>
  @page { size: ${widthMm}mm auto; margin: 0; }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: ${widthMm}mm;
    background: #fff;
    color: #000;
    font-family: Arial, Helvetica, sans-serif;
    font-size: ${baseFontPx}px;
    line-height: 1.32;
  }
  .copy {
    width: ${safeContentWidth}mm;
    margin: 0 auto;
    padding: 3mm 0 2mm;
    overflow: hidden;
  }
  .copy-tag { text-align:center; font-size:${Math.max(8, baseFontPx - 2)}px; font-weight:700; letter-spacing:.08em; margin-bottom:2mm; border:1px dashed #000; padding:1mm; }
  .center { text-align: center; }
  .bold { font-weight: 800; }
  .title { font-size: ${baseFontPx + 3}px; }
  .order-no { font-size: ${baseFontPx + 5}px; letter-spacing: 0.5px; }
  .small { font-size: ${Math.max(8, baseFontPx - 1)}px; }
  .wrap { word-break: break-word; overflow-wrap: anywhere; }
  .line { border-top: 1px dashed #000; margin: 2mm 0; }
  .line-strong { border-top: 2px solid #000; margin: 2mm 0; }
  /* Fixed grid gap eliminates horizontal collision on narrow 58mm printers */
  .item-row {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 2.5mm;
    margin: 1.5mm 0;
  }
  .item-left { flex: 1 1 auto; min-width: 0; word-break: break-word; overflow-wrap: anywhere; }
  .item-right { flex: 0 0 auto; white-space: nowrap; text-align: right; font-weight: 700; font-variant-numeric: tabular-nums; }
  .sub { font-size: ${Math.max(8, baseFontPx - 1.5)}px; color: #111; margin-left: 2mm; }
  .pair {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 2.5mm;
    margin: 0.8mm 0;
  }
  .pair span:first-child { flex: 1 1 auto; min-width: 0; }
  .pair span:last-child { flex: 0 0 auto; white-space: nowrap; text-align: right; font-variant-numeric: tabular-nums; }
  .total { font-size: ${baseFontPx + 2}px; font-weight: 900; }
  .thanks { margin-top: 2.5mm; font-size: ${baseFontPx + 1}px; }
  .footer-meta { font-size: 7.8px; line-height: 1.35; color: #111; word-break: break-word; }
  .classic {
    font-family: 'Courier New', Courier, monospace;
    font-size: ${widthMm === 80 ? '10.5px' : widthMm === 76 ? '10px' : '9.5px'};
    line-height: 1.25;
    white-space: pre;
    margin: 0;
  }
  .cut { border-top: 1px dashed #666; margin: 4mm 0; page-break-after: always; }
</style>
</head>
<body>${body}</body>
</html>`;
}

export default function ThermalReceiptModal({ order, onClose }) {
  const [settings, setSettings] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      return saved ? { ...DEFAULT_SETTINGS, ...saved } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });
  const [tab, setTab] = useState('settings'); // 'settings' | 'guide'
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  const plainText = useMemo(
    () => (order ? buildPlainTextReceipt(order, settings) : ''),
    [order, settings]
  );

  if (!order) return null;

  const rest = order.restaurant_info || {};
  const bb = order.bitebox_contact || {};

  const handlePrint = () => {
    const html = buildPrintableHtml(order, settings, plainText);
    const win = window.open('', '_blank', 'width=420,height=720');
    if (!win) return;
    win.document.open();
    win.document.write(html);
    win.document.close();
    setTimeout(() => {
      win.focus();
      win.print();
    }, 250);
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(plainText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadTxt = () => {
    const blob = new Blob([plainText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `receipt-${order.order_number}-${settings.paperWidth}mm.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const update = (patch) => setSettings((prev) => ({ ...prev, ...patch }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-xs sm:p-5">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-orange-400">
              <Printer className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Thermal Receipt — #{order.order_number}
              </h3>
              <p className="text-[11px] text-slate-500">
                Compatible with 58mm, 76mm & 80mm USB, LAN, old ESC/POS & mobile Bluetooth printers
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid flex-1 overflow-y-auto md:grid-cols-2">
          {/* Left: Settings & Guidelines */}
          <div className="border-b border-slate-200 p-5 md:border-b-0 md:border-r">
            <div className="mb-4 inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => setTab('settings')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                  tab === 'settings' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Printer Settings
              </button>
              <button
                type="button"
                onClick={() => setTab('guide')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold ${
                  tab === 'guide' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                Setup Guidelines
              </button>
            </div>

            {tab === 'settings' ? (
              <div className="space-y-4 text-xs">
                <div>
                  <label className="mb-1.5 block font-bold text-slate-700">Paper Width</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: '58', label: '58mm', sub: 'Old / Mobile' },
                      { id: '76', label: '76mm', sub: 'Legacy POS' },
                      { id: '80', label: '80mm', sub: 'Modern POS' },
                    ].map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => update({ paperWidth: w.id })}
                        className={`rounded-xl border p-2.5 text-center transition ${
                          settings.paperWidth === w.id
                            ? 'border-orange-500 bg-orange-50 text-orange-700'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="font-extrabold">{w.label}</div>
                        <div className="text-[10px] text-slate-500">{w.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block font-bold text-slate-700">Printer Compatibility Mode</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => update({ mode: 'modern' })}
                      className={`rounded-xl border p-2.5 text-left ${
                        settings.mode === 'modern'
                          ? 'border-orange-500 bg-orange-50'
                          : 'border-slate-200'
                      }`}
                    >
                      <div className="font-extrabold text-slate-900">Modern Crisp</div>
                      <div className="text-[10px] text-slate-500">
                        Flexible layout, zero overlap
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => update({ mode: 'classic' })}
                      className={`rounded-xl border p-2.5 text-left ${
                        settings.mode === 'classic'
                          ? 'border-orange-500 bg-orange-50'
                          : 'border-slate-200'
                      }`}
                    >
                      <div className="font-extrabold text-slate-900">Classic ESC/POS</div>
                      <div className="text-[10px] text-slate-500">
                        32/46-col monospace for old printers
                      </div>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Font Size</label>
                    <select
                      value={settings.fontSize}
                      onChange={(e) => update({ fontSize: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold"
                    >
                      <option value="small">Small (Compact)</option>
                      <option value="normal">Normal (Recommended)</option>
                      <option value="large">Large (Easy Read)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">Copies</label>
                    <select
                      value={settings.copies}
                      onChange={(e) => update({ copies: Number(e.target.value) })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold"
                    >
                      <option value={1}>1 Copy (Customer)</option>
                      <option value={2}>2 Copies (Customer + Kitchen)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">
                      Side Safe Margin ({settings.sideMarginMm}mm)
                    </label>
                    <input
                      type="range"
                      min="0"
                      max="6"
                      step="1"
                      value={settings.sideMarginMm}
                      onChange={(e) => update({ sideMarginMm: Number(e.target.value) })}
                      className="w-full accent-orange-500"
                    />
                    <p className="text-[10px] text-slate-400">
                      Increase if right edge clips on old printers
                    </p>
                  </div>
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">
                      Bottom Feed ({settings.feedLines} lines)
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="8"
                      step="1"
                      value={settings.feedLines}
                      onChange={(e) => update({ feedLines: Number(e.target.value) })}
                      className="w-full accent-orange-500"
                    />
                    <p className="text-[10px] text-slate-400">
                      Stops cutter from slicing footer contact
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 pt-1">
                  {[
                    ['showPhone', 'Customer Phone'],
                    ['showAddress', 'Address'],
                    ['showOptions', 'Sizes/Add-ons'],
                    ['showNotes', 'Notes'],
                    ['showPayment', 'Payment Info'],
                  ].map(([key, label]) => (
                    <label key={key} className="flex items-center gap-1.5 font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(settings[key])}
                        onChange={(e) => update({ [key]: e.target.checked })}
                        className="accent-orange-500"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs text-slate-700">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="font-extrabold text-slate-900">1. Modern 80mm USB / LAN Printers</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px]">
                    <li>Select <strong>80mm</strong> + <strong>Modern Crisp</strong>.</li>
                    <li>In Chrome/Edge print dialog: set <strong>Margins: None</strong>, <strong>Scale: 100%</strong>, and uncheck <strong>Headers and footers</strong>.</li>
                    <li>Turn on <em>Auto-Cut</em> in Windows printer preferences if supported.</li>
                  </ul>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                  <p className="font-extrabold text-amber-900">2. Older 58mm / 76mm Printers (Fixes Overlap & Clipping)</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px]">
                    <li>Choose <strong>58mm</strong> (or <strong>76mm</strong>) and switch to <strong>Classic ESC/POS</strong>.</li>
                    <li>Raise <strong>Side Safe Margin</strong> to <strong>3–5mm</strong> if the last digits clip on the right.</li>
                    <li>Increase <strong>Bottom Feed</strong> to <strong>4–6 lines</strong> so the tear bar never cuts BiteBox contact info.</li>
                  </ul>
                </div>
                <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3">
                  <p className="flex items-center gap-1.5 font-extrabold text-blue-900">
                    <Smartphone className="h-3.5 w-3.5" />
                    3. Mobile Phone Bluetooth Printing (Android / iPhone)
                  </p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-[11px]">
                    <li>Pair your 58mm Bluetooth thermal printer in phone settings.</li>
                    <li>On <strong>Android</strong>: tap <strong>Download .TXT</strong> or <strong>Copy Text</strong> and print via <strong>RawBT</strong>, <strong>ESC/POS Print Service</strong>, or your printer's app.</li>
                    <li>On <strong>iPhone / Wi-Fi printers</strong>: tap <strong>Print Receipt</strong> and pick your AirPrint / Wi-Fi thermal printer.</li>
                  </ul>
                </div>
              </div>
            )}
          </div>

          {/* Right: Live Thermal Receipt Preview */}
          <div className="flex flex-col items-center justify-start bg-slate-100 p-5">
            <p className="mb-2.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Live Preview ({settings.paperWidth}mm • {settings.mode === 'classic' ? 'ESC/POS Text' : 'Modern Crisp'})
            </p>
            <div
              className="w-full rounded-sm border border-slate-300 bg-white text-black shadow-md"
              style={{
                maxWidth: settings.paperWidth === '80' ? '310px' : settings.paperWidth === '76' ? '285px' : '240px',
                padding: `14px ${Math.max(8, settings.sideMarginMm * 3)}px`,
              }}
            >
              {settings.mode === 'classic' ? (
                <pre className="overflow-x-auto whitespace-pre font-mono text-[10px] leading-snug">
                  {plainText}
                </pre>
              ) : (
                <div className="space-y-1.5 text-[11px] leading-snug">
                  <div className="text-center">
                    <div className="text-sm font-extrabold">{rest.name || 'BiteBox Partner'}</div>
                    {rest.phone && <div className="text-[10px] text-slate-600">{rest.phone}</div>}
                    {rest.area && <div className="text-[10px] text-slate-600">{rest.area}</div>}
                  </div>
                  <div className="border-t border-dashed border-black pt-1.5 text-center">
                    <div className="text-base font-black tracking-wide">#{order.order_number}</div>
                    <div className="text-[10px] text-slate-600">
                      {new Date(order.placed_at).toLocaleString()}
                    </div>
                    <div className="text-[10px] font-bold">
                      *** {order.delivery_mode === 'own_delivery' ? 'Own Delivery' : 'Delivery'} ***
                    </div>
                  </div>
                  <div className="border-t border-dashed border-black pt-1.5 text-[10px]">
                    <div><strong>Customer:</strong> {order.customer_name}</div>
                    {settings.showPhone && <div><strong>Phone:</strong> {order.delivery_phone}</div>}
                    {settings.showAddress && <div className="break-words"><strong>Addr:</strong> {order.delivery_address}</div>}
                  </div>
                  <div className="border-t border-dashed border-black pt-1.5 space-y-1">
                    {(order.items || []).map((item) => (
                      <div key={item.id} className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1 break-words">
                          <span className="font-bold">
                            {item.quantity}x {item.item_name}
                          </span>
                          {settings.showOptions &&
                            Array.isArray(item.selected_options) &&
                            item.selected_options.length > 0 && (
                              <div className="ml-2 text-[9px] text-slate-600">
                                - {item.selected_options.map((o) => o.option_name || o.name).join(', ')}
                              </div>
                            )}
                          {settings.showNotes && item.special_instructions && (
                            <div className="ml-2 text-[9px] italic">
                              * {item.special_instructions}
                            </div>
                          )}
                        </div>
                        <span className="shrink-0 whitespace-nowrap font-bold tabular-nums">
                          Rs.{Math.round(Number(item.total_price)).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-dashed border-black pt-1.5 text-[10px] space-y-0.5">
                    <div className="flex justify-between gap-2">
                      <span>Subtotal</span>
                      <span className="shrink-0 whitespace-nowrap tabular-nums">
                        Rs.{Math.round(order.subtotal).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span>Delivery Fee</span>
                      <span className="shrink-0 whitespace-nowrap tabular-nums">
                        Rs.{Math.round(order.delivery_fee).toLocaleString()}
                      </span>
                    </div>
                    {Number(order.discount_amount) > 0 && (
                      <div className="flex justify-between gap-2">
                        <span>Discount</span>
                        <span className="shrink-0 whitespace-nowrap tabular-nums">
                          -Rs.{Math.round(order.discount_amount).toLocaleString()}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="border-y-2 border-black py-1.5 flex justify-between items-baseline gap-2 font-black text-xs">
                    <span>Total</span>
                    <span className="shrink-0 whitespace-nowrap tabular-nums">
                      Rs.{Math.round(order.total_amount).toLocaleString()}
                    </span>
                  </div>
                  {settings.showPayment && (
                    <div className="text-center text-[10px]">
                      Payment: {String(order.payment_method || 'COD').toUpperCase()} ({String(order.payment_status || 'pending').toUpperCase()})
                    </div>
                  )}
                  <div className="pt-1 text-center text-xs font-extrabold">
                    {bb.footer_note || 'Thank you for ordering!'}
                  </div>
                  {/* Dynamic BiteBox Contact Details Footer */}
                  <div className="border-t border-dashed border-black pt-1.5 text-center text-[8.5px] leading-tight text-slate-700">
                    <div className="font-bold">
                      {bb.name || 'BiteBox'} • {bb.tagline || '0% Commission Food Delivery'}
                    </div>
                    <div>{[bb.phone, bb.email].filter(Boolean).join(' • ')}</div>
                    <div>{[bb.website, bb.address].filter(Boolean).join(' • ')}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyText}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied!' : 'Copy Text (Mobile)'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download .TXT</span>
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-5 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              <Printer className="h-4 w-4 text-orange-400" />
              <span>Print Thermal Receipt</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
