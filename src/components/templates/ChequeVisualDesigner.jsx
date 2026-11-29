import React, { useState, useEffect, useRef } from 'react';
import {
  Save,
  Sliders,
  Eye,
  Upload,
  Image as ImageIcon,
  Trash2,
  Calendar,
  User,
  DollarSign
} from 'lucide-react';
import { toast } from 'sonner';

export default function ChequeVisualDesigner({ template, onSave, onDelete, onTestPrint, availablePrinters = [] }) {
  const [cfg, setCfg] = useState(template || {});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [selectedField, setSelectedField] = useState('payee');
  const [imageOpacity, setImageOpacity] = useState(cfg.background_opacity || 0.85);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (template) {
      setCfg(template);
      if (template.background_opacity) {
        setImageOpacity(template.background_opacity);
      }
    }
  }, [template]);

  const updateField = (key, value) => {
    setCfg((prev) => ({
      ...prev,
      [key]: value
    }));
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file (JPG, PNG, WebP)');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result;
      updateField('background_image', dataUrl);
      updateField('background_opacity', imageOpacity);
      toast.success('Cheque leaf picture uploaded for visual pre-print calibration!');
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    updateField('background_image', null);
    toast.info('Cheque leaf background image removed');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({ ...cfg, background_opacity: imageOpacity });
    } catch (err) {
      toast.error(err.message || 'Failed to save template');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!onDelete) return;
    setDeleting(true);
    try {
      await onDelete();
    } catch (err) {
      toast.error(err.message || 'Failed to delete template');
    } finally {
      setDeleting(false);
    }
  };

  // Preview scale: mm to pixels on screen (approx 3.6 px per mm)
  const pxPerMm = 3.6;
  const canvasWidthPx = Math.round((cfg.width_mm || 195) * pxPerMm);
  const canvasHeightPx = Math.round((cfg.height_mm || 90) * pxPerMm);

  return (
    <div className="space-y-6 select-none">
      {/* Top Banner & Quick Actions */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-[#0f2342] flex items-center space-x-2">
            <span>Cheque Leaf Layout Calibration</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-semibold">
              {cfg.name || 'Account Template'}
            </span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Calibrate print coordinates in millimeters (mm) to align with physical bank leaves.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          {onDelete && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-600" />
              <span>{deleting ? 'Deleting...' : 'Delete Template'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm shadow-blue-600/30 transition flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Template'}</span>
          </button>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 1. TOP SECTION: DIMENSIONS & COORDINATES CARDS (4-COLUMN GRID)        */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Leaf Dimensions & Offsets */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm space-y-3">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between">
            <span>Dimensions & Offsets</span>
            <Sliders className="w-3.5 h-3.5 text-blue-600" />
          </h4>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Width (mm)</label>
              <input
                type="number"
                step="0.5"
                value={cfg.width_mm || 195}
                onChange={(e) => updateField('width_mm', parseFloat(e.target.value) || 195)}
                className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Height (mm)</label>
              <input
                type="number"
                step="0.5"
                value={cfg.height_mm || 90}
                onChange={(e) => updateField('height_mm', parseFloat(e.target.value) || 90)}
                className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Offset X (mm)</label>
              <input
                type="number"
                step="0.5"
                value={cfg.offset_x_mm || 0}
                onChange={(e) => updateField('offset_x_mm', parseFloat(e.target.value) || 0)}
                className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Offset Y (mm)</label>
              <input
                type="number"
                step="0.5"
                value={cfg.offset_y_mm || 0}
                onChange={(e) => updateField('offset_y_mm', parseFloat(e.target.value) || 0)}
                className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-mono"
              />
            </div>
          </div>
        </div>

        {/* Card 2: Payee Coordinates */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm space-y-3">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between">
            <span>Payee Coordinates</span>
            <User className="w-3.5 h-3.5 text-indigo-600" />
          </h4>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">X (mm)</label>
              <input
                type="number"
                step="0.5"
                value={cfg.payee_x ?? 32}
                onChange={(e) => updateField('payee_x', parseFloat(e.target.value) || 0)}
                className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Y (mm)</label>
              <input
                type="number"
                step="0.5"
                value={cfg.payee_y ?? 24.5}
                onChange={(e) => updateField('payee_y', parseFloat(e.target.value) || 0)}
                className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-mono font-bold"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Max Width (mm)</label>
              <input
                type="number"
                step="1"
                value={cfg.payee_max_width || 140}
                onChange={(e) => updateField('payee_max_width', parseFloat(e.target.value) || 140)}
                className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-mono"
              />
            </div>
          </div>
        </div>

        {/* Card 3: Date Coordinates & Box Spacing */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm space-y-3">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between">
            <span>Date & Box Distance</span>
            <Calendar className="w-3.5 h-3.5 text-blue-600" />
          </h4>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Start X (mm)</label>
              <input
                type="number"
                step="0.5"
                value={cfg.date_x ?? 132}
                onChange={(e) => updateField('date_x', parseFloat(e.target.value) || 0)}
                className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Top Y (mm)</label>
              <input
                type="number"
                step="0.5"
                value={cfg.date_y ?? 16}
                onChange={(e) => updateField('date_y', parseFloat(e.target.value) || 0)}
                className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-mono font-bold"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Digit Box Distance (mm)</label>
              <input
                type="number"
                step="0.05"
                value={cfg.date_box_width ?? 5.15}
                onChange={(e) => updateField('date_box_width', parseFloat(e.target.value) || 5.15)}
                className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-mono font-bold text-blue-700"
              />
              <p className="text-[9px] text-slate-400 mt-0.5">Distance between single date digit boxes</p>
            </div>
          </div>
        </div>

        {/* Card 4: Amount Words & Digits */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm space-y-3">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center justify-between">
            <span>Amount Words & Digits</span>
            <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
          </h4>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Words X (mm)</label>
              <input
                type="number"
                step="0.5"
                value={cfg.amount_words_x ?? 30}
                onChange={(e) => updateField('amount_words_x', parseFloat(e.target.value) || 0)}
                className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Words Y (mm)</label>
              <input
                type="number"
                step="0.5"
                value={cfg.amount_words_y ?? 39}
                onChange={(e) => updateField('amount_words_y', parseFloat(e.target.value) || 0)}
                className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">PKR Digits X</label>
              <input
                type="number"
                step="0.5"
                value={cfg.amount_digits_x ?? 144}
                onChange={(e) => updateField('amount_digits_x', parseFloat(e.target.value) || 0)}
                className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">PKR Digits Y</label>
              <input
                type="number"
                step="0.5"
                value={cfg.amount_digits_y ?? 37}
                onChange={(e) => updateField('amount_digits_y', parseFloat(e.target.value) || 0)}
                className="w-full px-2.5 py-1 bg-slate-50 border border-slate-200 rounded text-xs font-mono font-bold"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 2. BOTTOM SECTION: FULL-WIDTH CHEQUE LEAF CANVAS (MATCHING PRE-PRINT) */}
      {/* ==================================================================== */}
      <div className="w-full space-y-4">
        <div className="w-full bg-slate-900/5 p-4 sm:p-6 rounded-2xl border border-slate-200 overflow-x-auto flex flex-col items-center">
          <div className="flex items-center justify-between w-full max-w-4xl mb-3 text-xs text-slate-500 font-medium">
            <span className="flex items-center space-x-1.5 font-bold text-slate-700">
              <Eye className="w-4 h-4 text-blue-600" />
              <span>Full-Width Cheque Leaf Canvas ({cfg.width_mm || 195}mm × {cfg.height_mm || 90}mm)</span>
            </span>
            <span className="text-[11px] text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200 font-semibold">
              Live Interactive Pre-Print Preview
            </span>
          </div>

          {/* The Cheque Leaf Rectangle - Full Size Centered */}
          <div className="w-full flex justify-center py-2">
            <div
              className="relative bg-white shadow-xl rounded-md border-2 border-dashed border-slate-300 transition-all select-none overflow-hidden shrink-0"
              style={{
                width: `${canvasWidthPx}px`,
                height: `${canvasHeightPx}px`
              }}
            >
              {/* Optional Custom Bank Cheque Leaf Image Background */}
              {cfg.background_image ? (
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    backgroundImage: `url(${cfg.background_image})`,
                    backgroundSize: '100% 100%',
                    backgroundPosition: 'center',
                    backgroundRepeat: 'no-repeat',
                    opacity: imageOpacity
                  }}
                />
              ) : (
                /* Default Watermark Layout Outline */
                <div className="absolute inset-0 p-3 pointer-events-none opacity-20 flex flex-col justify-between">
                  <div className="flex justify-between items-start text-[10px] font-mono text-slate-500">
                    <span>[BANK LEAF WATERMARK OUTLINE]</span>
                    <span>DATE: [ D D M M Y Y Y Y ]</span>
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    PAYEE: ____________________________________________________
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    RUPEES: ___________________________________________________
                  </div>
                  <div className="flex justify-between items-end text-[10px] font-mono text-slate-500">
                    <span>⑈012345⑈ 0240101⑈ 123456789⑈ 25</span>
                    <span>[SIGNATURE SPACE]</span>
                  </div>
                </div>
              )}

              {/* Variable Printed Elements */}

              {/* 1. Date Digits aligned into 8 physical discrete boxes: [D][D] [M][M] [Y][Y][Y][Y] */}
              <div
                onClick={() => setSelectedField('date')}
                className={`absolute cursor-pointer p-0.5 rounded border z-10 flex items-center ${
                  selectedField === 'date'
                    ? 'border-blue-600 bg-blue-50/80 shadow-xs ring-2 ring-blue-300'
                    : 'border-transparent hover:border-blue-400 hover:bg-blue-50/40'
                }`}
                style={{
                  left: `${(cfg.date_x + (cfg.offset_x_mm || 0)) * pxPerMm}px`,
                  top: `${(cfg.date_y + (cfg.offset_y_mm || 0)) * pxPerMm}px`,
                  fontFamily: cfg.font_family || 'Arial',
                  fontWeight: 700
                }}
              >
                {['2', '8', '1', '1', '2', '0', '2', '6'].map((digit, idx) => (
                  <span
                    key={idx}
                    className="inline-block text-center font-mono font-bold text-slate-900"
                    style={{
                      width: `${(cfg.date_box_width || 5.15) * pxPerMm}px`,
                      fontSize: `${(cfg.date_font_size || 13) * 1.05}px`,
                      lineHeight: '1'
                    }}
                  >
                    {digit}
                  </span>
                ))}
              </div>

              {/* 2. Payee */}
              <div
                onClick={() => setSelectedField('payee')}
                className={`absolute cursor-pointer p-0.5 rounded border z-10 ${
                  selectedField === 'payee'
                    ? 'border-blue-600 bg-blue-50/80 shadow-xs ring-2 ring-blue-300'
                    : 'border-transparent hover:border-blue-400 hover:bg-blue-50/40'
                }`}
                style={{
                  left: `${(cfg.payee_x + (cfg.offset_x_mm || 0)) * pxPerMm}px`,
                  top: `${(cfg.payee_y + (cfg.offset_y_mm || 0)) * pxPerMm}px`,
                  fontSize: `${(cfg.payee_font_size || 13.5) * 1.1}px`,
                  maxWidth: `${(cfg.payee_max_width || 140) * pxPerMm}px`,
                  fontFamily: cfg.font_family || 'Arial',
                  fontWeight: 700
                }}
              >
                M/S DALDA FOODS LIMITED
              </div>

              {/* 3. Amount in Words on Single Primary Line */}
              <div
                onClick={() => setSelectedField('words')}
                className={`absolute cursor-pointer p-0.5 rounded border z-10 whitespace-nowrap ${
                  selectedField === 'words'
                    ? 'border-blue-600 bg-blue-50/80 shadow-xs ring-2 ring-blue-300'
                    : 'border-transparent hover:border-blue-400 hover:bg-blue-50/40'
                }`}
                style={{
                  left: `${(cfg.amount_words_x + (cfg.offset_x_mm || 0)) * pxPerMm}px`,
                  top: `${(cfg.amount_words_y + (cfg.offset_y_mm || 0)) * pxPerMm}px`,
                  fontSize: `${(cfg.amount_words_font_size || 12.5) * 1.1}px`,
                  maxWidth: `${(cfg.amount_words_max_width || 155) * pxPerMm}px`,
                  fontFamily: cfg.font_family || 'Arial',
                  fontWeight: 600
                }}
              >
                Twelve Lakh Fifty Thousand Rupees Only
              </div>

              {/* 4. Amount in Digits */}
              <div
                onClick={() => setSelectedField('digits')}
                className={`absolute cursor-pointer p-0.5 rounded border z-10 ${
                  selectedField === 'digits'
                    ? 'border-blue-600 bg-blue-50/80 shadow-xs ring-2 ring-blue-300'
                    : 'border-transparent hover:border-blue-400 hover:bg-blue-50/40'
                }`}
                style={{
                  left: `${(cfg.amount_digits_x + (cfg.offset_x_mm || 0)) * pxPerMm}px`,
                  top: `${(cfg.amount_digits_y + (cfg.offset_y_mm || 0)) * pxPerMm}px`,
                  fontSize: `${(cfg.amount_digits_font_size || 14.5) * 1.1}px`,
                  fontFamily: cfg.font_family || 'Arial',
                  fontWeight: 700
                }}
              >
                = 1,250,000.00 /-
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 mt-2 text-center">
            Click on any field above or use the top coordinate inputs to adjust millimeter placements in real time.
          </p>
        </div>

        {/* Cheque Leaf Image Upload Card */}
        <div className="w-full bg-white p-4 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800">Bank Cheque Picture Backdrop</p>
              <p className="text-[11px] text-slate-500">
                Upload a photo of your bank's cheque leaf to calibrate coordinates visually.
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {cfg.background_image && (
              <div className="flex items-center space-x-2">
                <span className="text-[11px] text-slate-500">Opacity:</span>
                <input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.05"
                  value={imageOpacity}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setImageOpacity(val);
                    updateField('background_opacity', val);
                  }}
                  className="w-24 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                />
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  title="Remove background image"
                  className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg hover:bg-slate-100 transition"
                >
                  <Trash2 className="w-4 h-4 text-red-500" />
                </button>
              </div>
            )}

            {!cfg.background_image && (
              <>
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  id="cheque-img-upload"
                />
                <label
                  htmlFor="cheque-img-upload"
                  className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold border border-blue-200 transition cursor-pointer flex items-center space-x-1.5 shadow-2xs"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Leaf Picture</span>
                </label>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
