import { useRef, useState } from 'react';
import { Upload, ShieldCheck, Trash2, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import {
  buildSchedulesFromLedgerCsv,
  saveLedgerImport,
  clearLedgerImport,
} from '../../data/ledgerImport';

export default function LedgerImport({ ledgerData, onChange }) {
  const fileRef = useRef(null);
  const [error, setError] = useState('');
  const [showHelp, setShowHelp] = useState(!ledgerData);

  async function handleFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    try {
      const data = buildSchedulesFromLedgerCsv(await file.text());
      saveLedgerImport(data);
      onChange(data);
      setShowHelp(false);
    } catch (err) {
      setError(err.message || 'Could not read that file.');
    }
  }

  function handleClear() {
    clearLedgerImport();
    onChange(null);
    setShowHelp(true);
  }

  const summary = ledgerData?.summary;

  return (
    <section
      className="rounded-2xl p-5"
      style={{ background: '#111827', border: '1px solid #1f2937' }}
    >
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl" style={{ background: '#10b98122', border: '1px solid #10b98144' }}>
            <ShieldCheck size={20} style={{ color: '#10b981' }} />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">
              {ledgerData ? 'Connected to your Ledger export' : 'Connect your Ledger'}
            </h2>
            {summary ? (
              <p className="text-xs text-gray-400 mt-1">
                {summary.purchaseCount} incoming transactions across{' '}
                {ledgerData.schedules.length} coins, valued in {summary.countervalueTicker}.
                {summary.skippedOutgoing > 0 && ` ${summary.skippedOutgoing} outgoing transactions are not counted as purchases.`}
                {summary.skippedNoValue > 0 && ` ${summary.skippedNoValue} transactions had no dollar value and were skipped.`}
              </p>
            ) : (
              <p className="text-xs text-gray-400 mt-1">
                Load the history file from Ledger Live to see your real purchases. Read-only: no device, seed phrase or private key needed.
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handleFile} />
          <button
            onClick={() => fileRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold"
            style={{ background: '#6366f1', color: 'white' }}
          >
            <Upload size={14} />
            {ledgerData ? 'Load a newer export' : 'Import Ledger Live CSV'}
          </button>
          {ledgerData && (
            <button
              onClick={handleClear}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium"
              style={{ background: '#1f2937', color: '#9ca3af', border: '1px solid #374151' }}
            >
              <Trash2 size={14} />
              Remove and show demo
            </button>
          )}
          <button
            onClick={() => setShowHelp(v => !v)}
            className="flex items-center gap-1 px-2 py-2 rounded-lg text-xs text-gray-400"
            aria-expanded={showHelp}
          >
            How to {showHelp ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-2 text-xs rounded-lg p-3" style={{ background: '#ef444422', color: '#fca5a5' }}>
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {showHelp && (
        <div className="mt-4 grid md:grid-cols-2 gap-4 text-xs text-gray-400">
          <ol className="list-decimal list-inside space-y-1">
            <li>Open Ledger Live on your computer.</li>
            <li>Go to <span className="text-gray-200">Settings → Accounts</span>.</li>
            <li>Click <span className="text-gray-200">Export operation history</span>, pick your accounts and save the CSV file.</li>
            <li>Come back here and click <span className="text-gray-200">Import Ledger Live CSV</span>.</li>
          </ol>
          <ul className="space-y-1">
            <li>• The file is read in your browser and is never uploaded anywhere.</li>
            <li>• Only dates, coins, amounts and dollar values are kept. Your xpub and transaction IDs are dropped.</li>
            <li>• Each incoming transaction counts as a purchase, valued at the price on that day.</li>
            <li>• Never type your 24-word recovery phrase into any website or app. Ledger will never ask for it.</li>
          </ul>
        </div>
      )}
    </section>
  );
}
