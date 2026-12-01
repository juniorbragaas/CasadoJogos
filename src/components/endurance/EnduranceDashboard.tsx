import { Fuel, Gauge, AlertTriangle } from 'lucide-react';
import { EnduranceLiveHud, EnduranceSettings } from '../../types/enduranceTypes';

interface EnduranceDashboardProps {
  hud: EnduranceLiveHud;
  settings: EnduranceSettings;
  onShiftGear: (delta: -1 | 1) => void;
}

export function EnduranceDashboard({
  hud,
  settings,
  onShiftGear,
}: EnduranceDashboardProps) {
  const rpmPct = Math.max(
    0,
    Math.min(1, hud.rpm / Math.max(1000, hud.redlineRpm))
  );
  const speedPct = Math.max(
    0,
    Math.min(1, hud.speedKmh / Math.max(80, hud.maxSpeedKmh))
  );
  const isRedline = rpmPct > 0.86;
  const isLowFuel = hud.fuelPct < 20;

  // Semi-circular tachometer arc math
  const arcLen = 157; // PI * 50
  const rpmOffset = arcLen * (1 - rpmPct);

  return (
    <div
      data-testid="endurance-dashboard"
      className="w-full bg-[#090F1B] border-t border-slate-700/80 text-white px-2.5 sm:px-5 py-1.5 sm:py-2 shrink-0 select-none"
    >
      <div className="max-w-5xl mx-auto grid grid-cols-12 gap-2 sm:gap-4 items-center">
        {/* Left: RPM Tachometer Arc + Numeric RPM */}
        <div className="col-span-4 sm:col-span-3 flex items-center gap-2 sm:gap-3">
          <div className="relative w-16 h-10 sm:w-22 sm:h-13 shrink-0">
            <svg viewBox="0 0 120 70" className="w-full h-full overflow-visible">
              {/* Background arc */}
              <path
                d="M 10 60 A 50 50 0 0 1 110 60"
                fill="none"
                stroke="#1E293B"
                strokeWidth="10"
                strokeLinecap="round"
              />
              {/* Redline zone indicator */}
              <path
                d="M 96 25 A 50 50 0 0 1 110 60"
                fill="none"
                stroke="rgba(239, 68, 68, 0.35)"
                strokeWidth="10"
                strokeLinecap="round"
              />
              {/* Active RPM arc */}
              <path
                d="M 10 60 A 50 50 0 0 1 110 60"
                fill="none"
                stroke={isRedline ? '#EF4444' : rpmPct > 0.65 ? '#F59E0B' : '#38BDF8'}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={arcLen}
                strokeDashoffset={rpmOffset}
              />
            </svg>
            <div className="absolute inset-x-0 bottom-0 text-center font-mono text-[10px] sm:text-xs font-black tabular-nums leading-none">
              <span data-testid="endurance-rpm">{hud.rpm}</span>
            </div>
          </div>
          <div className="min-w-0 hidden xs:block sm:block">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              RPM Motor
            </div>
            <div className="font-mono text-[11px] text-slate-300 tabular-nums">
              Máx {(hud.redlineRpm / 1000).toFixed(1)}k
            </div>
          </div>
        </div>

        {/* Center: Speedometer (KM/H) + Gear Display (N, 1..6) */}
        <div className="col-span-4 sm:col-span-5 flex items-center justify-center gap-3 sm:gap-6">
          {/* Speed readout */}
          <div className="text-right">
            <div className="flex items-baseline justify-end gap-1">
              <span
                data-testid="endurance-speed-kmh"
                className="font-mono text-2xl sm:text-4xl font-black tabular-nums leading-none text-white"
              >
                {Math.round(hud.speedKmh)}
              </span>
              <span className="text-[10px] sm:text-xs font-bold text-slate-400">
                KM/H
              </span>
            </div>
            <div className="text-[9px] sm:text-[10px] font-mono text-slate-400 tabular-nums mt-0.5 whitespace-nowrap">
              Máx {hud.maxSpeedKmh} km/h
            </div>
          </div>

          {/* Gear indicator + Manual shift buttons if autoTransmission is OFF */}
          <div className="flex items-center gap-1.5">
            {!settings.autoTransmission && (
              <button
                type="button"
                onClick={() => onShiftGear(-1)}
                aria-label="Reduzir marcha"
                className="w-7 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-black cursor-pointer"
              >
                −
              </button>
            )}
            <div className="w-11 h-11 sm:w-13 sm:h-12 rounded-xl bg-slate-900 border-2 border-amber-400/80 flex flex-col items-center justify-center shadow-inner">
              <span className="text-[8px] font-bold uppercase text-amber-300 leading-none">
                Marcha
              </span>
              <span
                data-testid="endurance-gear"
                className="font-mono text-lg sm:text-2xl font-black leading-none text-amber-400 mt-0.5"
              >
                {hud.gear}
              </span>
            </div>
            {!settings.autoTransmission && (
              <button
                type="button"
                onClick={() => onShiftGear(1)}
                aria-label="Aumentar marcha"
                className="w-7 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-black cursor-pointer"
              >
                +
              </button>
            )}
          </div>
        </div>

        {/* Right: Throttle bar, Fuel gauge (optional), Skid / Grip status */}
        <div className="col-span-4 sm:col-span-4 flex flex-col gap-1.5">
          {/* Acceleration / Throttle bar */}
          <div className="flex items-center gap-2">
            <Gauge className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
            <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-400 transition-transform duration-75 origin-left"
                style={{ transform: `scaleX(${Math.max(0.02, hud.throttlePct / 100)})` }}
              />
            </div>
            <span className="font-mono text-[10px] text-slate-300 tabular-nums w-8 text-right">
              {Math.round(hud.throttlePct)}%
            </span>
          </div>

          {/* Optional Fuel Gauge + Skid Alert */}
          <div className="flex items-center gap-2">
            {settings.fuelGaugeEnabled ? (
              <>
                <Fuel
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isLowFuel ? 'text-rose-400' : 'text-amber-400'
                  }`}
                  aria-hidden="true"
                />
                <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-transform duration-150 origin-left ${
                      isLowFuel ? 'bg-rose-500' : 'bg-amber-400'
                    }`}
                    style={{ transform: `scaleX(${Math.max(0.02, hud.fuelPct / 100)})` }}
                  />
                </div>
                <span className="font-mono text-[10px] text-slate-300 tabular-nums w-8 text-right">
                  {Math.round(hud.fuelPct)}%
                </span>
              </>
            ) : (
              <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-transform duration-75 origin-left"
                  style={{ transform: `scaleX(${Math.max(0.02, speedPct)})` }}
                />
              </div>
            )}

            {hud.skidIntensity > 0.12 && (
              <span
                data-testid="endurance-skid-alert"
                className="inline-flex items-center gap-1 text-[10px] font-black text-amber-300 whitespace-nowrap"
              >
                <AlertTriangle className="w-3 h-3 text-amber-400" aria-hidden="true" />
                DERRAPAGEM
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
