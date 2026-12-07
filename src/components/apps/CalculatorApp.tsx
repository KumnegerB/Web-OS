import React, { useCallback, useEffect, useState } from 'react';
import { Delete, History } from 'lucide-react';

export const CalculatorApp: React.FC = () => {
  const [display, setDisplay] = useState('0');
  const [expression, setExpression] = useState('');
  const [scientific, setScientific] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [resetNext, setResetNext] = useState(false);

  const appendDigit = useCallback(
    (d: string) => {
      if (resetNext) {
        setDisplay(d === '.' ? '0.' : d);
        setResetNext(false);
        return;
      }
      if (d === '.' && display.includes('.')) return;
      setDisplay((prev) => (prev === '0' && d !== '.' ? d : prev + d));
    },
    [display, resetNext],
  );

  const appendOp = useCallback(
    (op: string) => {
      setExpression((prev) => `${prev}${display} ${op} `);
      setResetNext(true);
    },
    [display],
  );

  const evaluate = useCallback(() => {
    const full = `${expression}${display}`.trim();
    if (!full) return;
    try {
      const sanitized = full.replace(/[^0-9+\-*/().%\s]/g, '');
      const result = Function(`"use strict"; return (${sanitized})`)() as number;
      const formatted = Number.isFinite(result)
        ? String(Number(result.toPrecision(12)))
        : 'Error';
      setHistory((prev) => [`${full} = ${formatted}`, ...prev.slice(0, 14)]);
      setDisplay(formatted);
      setExpression('');
      setResetNext(true);
    } catch {
      setDisplay('Error');
      setExpression('');
      setResetNext(true);
    }
  }, [display, expression]);

  const applyUnary = (fn: (x: number) => number, label: string) => {
    const num = parseFloat(display);
    if (Number.isNaN(num)) return;
    const res = fn(num);
    const formatted = Number.isFinite(res)
      ? String(Number(res.toPrecision(12)))
      : 'Error';
    setHistory((prev) => [`${label}(${num}) = ${formatted}`, ...prev.slice(0, 14)]);
    setDisplay(formatted);
    setResetNext(true);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (/^[0-9.]$/.test(e.key)) appendDigit(e.key);
      else if (['+', '-', '*', '/'].includes(e.key)) appendOp(e.key);
      else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        evaluate();
      } else if (e.key === 'Backspace') {
        setDisplay((prev) => (prev.length > 1 ? prev.slice(0, -1) : '0'));
      } else if (e.key === 'Escape') {
        setDisplay('0');
        setExpression('');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [appendDigit, appendOp, evaluate]);

  const btnBase =
    'flex items-center justify-center rounded-md text-sm font-medium transition-colors select-none cursor-pointer h-11';
  const numBtn = `${btnBase} bg-white dark:bg-[#323232] hover:bg-black/5 dark:hover:bg-[#3c3c3c] border border-black/6 dark:border-white/6`;
  const opBtn = `${btnBase} bg-black/4 dark:bg-[#272727] hover:bg-black/8 dark:hover:bg-[#323232] border border-black/6 dark:border-white/6`;

  return (
    <div className="flex h-full w-full flex-col p-3 gap-2 select-none">
      {/* Top Mode Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setScientific((s) => !s)}
          className="rounded-md px-2 py-1 text-xs font-semibold hover:bg-black/6 dark:hover:bg-white/10"
        >
          {scientific ? 'Scientific' : 'Standard'} ▾
        </button>

        <button
          type="button"
          onClick={() => setShowHistory((h) => !h)}
          title="History"
          className={`rounded-md p-1.5 ${
            showHistory ? 'bg-[#0067c0]/15 text-[#0067c0] dark:text-[#60cdff]' : 'hover:bg-black/6 dark:hover:bg-white/10'
          }`}
        >
          <History className="h-4 w-4" />
        </button>
      </div>

      {/* Display */}
      <div className="flex flex-col items-end justify-end px-2 py-2 min-h-[72px]">
        <div className="h-4 text-xs text-slate-500 dark:text-slate-400 truncate max-w-full">
          {expression}
        </div>
        <div className="text-3xl font-semibold tracking-tight tabular-nums truncate max-w-full">
          {display}
        </div>
      </div>

      {showHistory ? (
        <div className="flex-1 overflow-y-auto rounded-lg border border-black/8 dark:border-white/10 bg-black/3 dark:bg-black/20 p-2 space-y-1.5 text-xs">
          {history.length === 0 ? (
            <div className="text-center text-slate-400 py-8">No history yet</div>
          ) : (
            history.map((item, idx) => (
              <div
                key={idx}
                className="rounded px-2 py-1.5 text-right font-mono hover:bg-black/5 dark:hover:bg-white/5"
              >
                {item}
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="flex-1 flex flex-col justify-end gap-1.5">
          {scientific && (
            <div className="grid grid-cols-4 gap-1.5">
              <button type="button" onClick={() => applyUnary(Math.sin, 'sin')} className={opBtn}>
                sin
              </button>
              <button type="button" onClick={() => applyUnary(Math.cos, 'cos')} className={opBtn}>
                cos
              </button>
              <button type="button" onClick={() => applyUnary(Math.tan, 'tan')} className={opBtn}>
                tan
              </button>
              <button
                type="button"
                onClick={() => {
                  setDisplay(String(Math.PI));
                  setResetNext(true);
                }}
                className={opBtn}
              >
                π
              </button>
            </div>
          )}

          <div className="grid grid-cols-4 gap-1.5">
            <button type="button" onClick={() => applyUnary((x) => x / 100, '%')} className={opBtn}>
              %
            </button>
            <button
              type="button"
              onClick={() => {
                setDisplay('0');
                setExpression('');
              }}
              className={opBtn}
            >
              C
            </button>
            <button
              type="button"
              onClick={() => setDisplay((prev) => (prev.length > 1 ? prev.slice(0, -1) : '0'))}
              className={opBtn}
            >
              <Delete className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => appendOp('/')} className={opBtn}>
              ÷
            </button>

            <button type="button" onClick={() => applyUnary((x) => x * x, 'sq')} className={opBtn}>
              x²
            </button>
            <button type="button" onClick={() => applyUnary(Math.sqrt, '√')} className={opBtn}>
              √x
            </button>
            <button type="button" onClick={() => applyUnary((x) => -x, 'neg')} className={opBtn}>
              +/-
            </button>
            <button type="button" onClick={() => appendOp('*')} className={opBtn}>
              ×
            </button>

            {['7', '8', '9'].map((n) => (
              <button key={n} type="button" onClick={() => appendDigit(n)} className={numBtn}>
                {n}
              </button>
            ))}
            <button type="button" onClick={() => appendOp('-')} className={opBtn}>
              −
            </button>

            {['4', '5', '6'].map((n) => (
              <button key={n} type="button" onClick={() => appendDigit(n)} className={numBtn}>
                {n}
              </button>
            ))}
            <button type="button" onClick={() => appendOp('+')} className={opBtn}>
              +
            </button>

            {['1', '2', '3'].map((n) => (
              <button key={n} type="button" onClick={() => appendDigit(n)} className={numBtn}>
                {n}
              </button>
            ))}
            <button
              type="button"
              onClick={evaluate}
              className={`${btnBase} row-span-2 h-auto bg-[#0067c0] hover:bg-[#005a9e] text-white`}
            >
              =
            </button>

            <button
              type="button"
              onClick={() => appendDigit('0')}
              className={`${numBtn} col-span-2`}
            >
              0
            </button>
            <button type="button" onClick={() => appendDigit('.')} className={numBtn}>
              .
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
