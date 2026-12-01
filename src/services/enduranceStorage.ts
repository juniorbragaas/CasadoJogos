import {
  EnduranceElementSpec,
  EndurancePlayerProfile,
  EnduranceRaceRecord,
  EnduranceScenarioSpec,
  EnduranceSettings,
  EnduranceVehicleSpec,
} from '../types/enduranceTypes';
import {
  DEFAULT_ENDURANCE_PROFILE,
  DEFAULT_ENDURANCE_SETTINGS,
} from '../utils/enduranceCatalog';

const KEYS = {
  profile: 'brinque_endurance_profile_v1',
  settings: 'brinque_endurance_settings_v1',
  vehicles: 'brinque_endurance_custom_vehicles_v1',
  scenarios: 'brinque_endurance_custom_scenarios_v1',
  elements: 'brinque_endurance_custom_elements_v1',
  history: 'brinque_endurance_history_v1',
} as const;

function safeRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadEnduranceProfile(): EndurancePlayerProfile {
  return {
    ...DEFAULT_ENDURANCE_PROFILE,
    ...safeRead<Partial<EndurancePlayerProfile>>(KEYS.profile, {}),
  };
}

export function saveEnduranceProfile(profile: EndurancePlayerProfile): void {
  safeWrite(KEYS.profile, profile);
}

export function loadEnduranceSettings(): EnduranceSettings {
  return {
    ...DEFAULT_ENDURANCE_SETTINGS,
    ...safeRead<Partial<EnduranceSettings>>(KEYS.settings, {}),
  };
}

export function saveEnduranceSettings(settings: EnduranceSettings): void {
  safeWrite(KEYS.settings, settings);
}

export function loadCustomVehicles(): EnduranceVehicleSpec[] {
  return safeRead<EnduranceVehicleSpec[]>(KEYS.vehicles, []);
}

export function saveCustomVehicles(items: EnduranceVehicleSpec[]): void {
  safeWrite(KEYS.vehicles, items);
}

export function loadCustomScenarios(): EnduranceScenarioSpec[] {
  return safeRead<EnduranceScenarioSpec[]>(KEYS.scenarios, []);
}

export function saveCustomScenarios(items: EnduranceScenarioSpec[]): void {
  safeWrite(KEYS.scenarios, items);
}

export function loadCustomElements(): EnduranceElementSpec[] {
  return safeRead<EnduranceElementSpec[]>(KEYS.elements, []);
}

export function saveCustomElements(items: EnduranceElementSpec[]): void {
  safeWrite(KEYS.elements, items);
}

export function loadEnduranceHistory(): EnduranceRaceRecord[] {
  return safeRead<EnduranceRaceRecord[]>(KEYS.history, []);
}

export function saveEnduranceHistory(records: EnduranceRaceRecord[]): void {
  safeWrite(KEYS.history, records.slice(0, 120));
}

const VALID_IMAGE_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
]);

/**
 * Validates and compresses user-uploaded PNG/JPG/WEBP images into lightweight data URLs
 * so custom avatars, vehicle sprites, scenario backgrounds, and element spritesheets
 * persist reliably in localStorage.
 */
export function processUploadedImageFile(
  file: File,
  maxWidth: number,
  maxHeight: number,
  preserveTransparency = true
): Promise<string> {
  return new Promise((resolve, reject) => {
    const extOk = /\.(png|jpe?g|webp)$/i.test(file.name);
    if (!VALID_IMAGE_TYPES.has(file.type) && !extOk) {
      reject(new Error('Formato inválido. Use PNG, JPG, JPEG ou WEBP.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo de imagem.'));
    reader.onload = () => {
      const src = String(reader.result ?? '');
      const img = new Image();
      img.onerror = () => reject(new Error('Não foi possível decodificar a imagem.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
        const w = Math.max(16, Math.round(img.width * scale));
        const h = Math.max(16, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const outType = preserveTransparency ? 'image/webp' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(outType, preserveTransparency ? 0.86 : 0.8);
        resolve(dataUrl);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}
