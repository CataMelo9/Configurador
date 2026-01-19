import React, { useMemo, useState } from "react";

/**
 * Configurador Digital Hach – Controlador + Turbidez + Cloro (v1)
 * Alcance: construido EXCLUSIVAMENTE con la información de este chat.
 * Objetivo: Guiar paso a paso (sin mostrar fases) para armar BOM y P/N completos.
 * Estilo: intuitivo, consecutivo, con recomendaciones contextuales.
 * Nota: No pide letras/códigos al usuario; traduce sus necesidades a P/N según las reglas provistas.
 */

// —————————————————————————————————————————————————————————————————————
// UTILIDADES
// —————————————————————————————————————————————————————————————————————

const pretty = (x?: string | number | null) => (x === undefined || x === null || x === "" ? "—" : String(x));
const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x));

// Validaciones amigables
const toast = (msg: string) => {
  alert(msg);
};

// —————————————————————————————————————————————————————————————————————
// TIPOS DE DATOS
// —————————————————————————————————————————————————————————————————————

type Parametro = "TURBIDEZ" | "CLORO";

type SensorBase = {
  id: string;
  tipo: Parametro;
  nombre: string; // alias amigable
};

// TURBIDEZ — variantes

type TurbApp = "POTABLE_LIMPIA" | "ALTA_TURBIDEZ_TSS" | "AGUA_DE_MAR";

type TU5Diag = 0 | 1 | 2 | 3; // 0 Ninguno, 1 SystemCheck, 2 RFID, 3 Ambos

type TurbidezConfig =
  | {
      familia: "ULTRATURB";
      app: TurbApp;
      // P/N LPV415.99.x2001   (x = 0,1,8,2,3)
      cableIntegral: 0 | 1 | 8 | 2 | 3; // sin cable, 0.35 m, 1 m, 5 m, 10 m
      accesorios: {
        bubbleTrap4668000: boolean;
        soporteLZV488: boolean;
      };
      consumibles: {
        cvm06: boolean; // LZV414.00.00000 0.6 NTU
        cvm15: boolean; // LZV414.00.10000 1.5 NTU
        cvm6: boolean; // LZV414.00.20000 6 NTU
        cvm15NTU: boolean; // LZV414.00.30000 15 NTU
        cvm25: boolean; // LZV414.00.40000 25 NTU
        wiperLZV275: boolean;
        kitLZP816: boolean;
        desecanteLZX303: boolean;
        desecanteLZX304: boolean;
      };
      servicios: {
        commissioning: boolean; // S-XCOMM-ULTURB
        warranty: boolean; // S-WPSP1-ORB410 (ver nota en prompt)
        fieldPlus: boolean; // S-FIEP1-ULTURB
        premiumPlus: boolean; // S-PREP1-ULTURB
        central: boolean; // S-CENP1-ULTURB
      };
    }
  | {
      familia: "SS7";
      app: TurbApp;
      // Base fija LPV431.99.00002
      cables: {
        ext5796000_7_7m: boolean; // 7.7 m específico SS7
        ext1m_6122400: boolean;
        ext5m_LZX848: boolean;
        ext10m_LZX849: boolean;
      };
      accesorios: {
        bubbleTrap4668000: boolean;
        formazin246149: boolean;
        flowmeter4028400: boolean;
        lamp4503400: boolean;
        piping4669100: boolean;
        kitStd2351300: boolean;
      };
      servicios: {
        commissioning: boolean; // S-XCOMM-SS7
        warranty: boolean; // S-WPSP1-SS7
        fieldPlus: boolean; // S-FIEP1-SS7
        premiumPlus: boolean; // S-PREP1-SS7
      };
    }
  | {
      familia: "TU5";
      app: TurbApp;
      // LXV445.99.[P1][P2][P3][P4][P5]
      // P1: 2 (Flow) o 5 (Flow+Cleaning)
      instrumentP1: 2 | 5;
      // P2: 0 ninguno, 1 SystemCheck, 2 RFID, 3 ambos
      diagP2: TU5Diag;
      // P3: 1 TU5300, 2 TU5400
      modeloP3: 1 | 2;
      // P4: 1 EPA, 2 ISO
      regulacionP4: 1 | 2;
      // P5: 2 (Hach)
      marcaP5: 2;
      accesorios: {
        btLZY828: boolean;
        kitLQV160: boolean;
        tapaLZY904: boolean; // solo si NO se selecciona LQV160
      };
      estandares: {
        stRFID_LZY835: boolean;
        stNoRFID_LZY898: boolean;
        desecanteLZY876: boolean;
        tuberiaLZY911: boolean;
      };
      cables: {
        c1m_6122400: boolean;
        c5m_LZX848: boolean;
        c10m_LZX849: boolean;
        c15m_LZX850: boolean;
        c20m_LZX851: boolean;
        c30m_LZX852: boolean;
        c50m_LZX853: boolean;
      };
      servicios: {
        commissioningConACM: boolean; // S-XCOMM-TU5+ACM
        commissioningSinACM: boolean; // S-XCOMM-TU53/54
        warrantyConACM: boolean; // S-WPSP1-TU5+ACM
        warrantySinACM: boolean; // S-WPSP1-TU53/54
        premiumConACM: boolean; // S-PREP1-TU5+ACM
        fieldConACM: boolean; // S-FIEP1-TU5+ACM
      };
      condiciones: {
        feMnMayor005: boolean; // recomendación limpiar
        muestraConColor: boolean; // regula EPA/ISO
      };
    }
  | {
      familia: "SOLITAX";
      app: TurbApp;
      // LXV423.99.[P1][P2][P3]00
      carcasaP1: 0 | 1; // 0 SS316, 1 PVC (t-line sólo PVC)
      limpiezaP2: 0 | 2; // 0 con wiper, 2 sin wiper
      modeloP3: 0 | 1 | 2; // 0 t-line, 1 ts-line, 2 hs-line
      montaje: {
        rim10_LZY714_53120: boolean;
        rim24_LZY714_52120: boolean;
        extTubo1m_LZY714_00030: boolean;
      };
      cables: {
        c5m_LZX848: boolean;
        c10m_LZX849: boolean;
        c20m_LZX851: boolean;
        c50m_LZX853: boolean;
      };
      consumibles: {
        wiperStd_LZX050: boolean;
        wiperViton_LZX578: boolean;
      };
      calibracion: {
        formazin_LCW813: boolean;
        cilindro_5737600: boolean;
      };
      servicios: {
        commissioning: boolean; // S-XCOMM-SOLITAX
        warranty: boolean; // S-WPSP1-SOLITAX
        central: boolean; // S-CENP1-SOLITAX
      };
    };

// CLORO — variantes

type CloroTecnologia = "CL10" | "CL17" | "CL17_ULR";

type CloroConfig =
  | {
      tecnologia: "CL10";
      // LXV45X.98.[P1][P2]022  → SUPOSICIÓN (declarada en UI): X=A si Free, X=B si Total
      p1: "A" | "B"; // A Free, B Total
      p2: 1 | 2 | 3; // 1 Sin pH, 2 Combo pH, 3 pHD
      accesorios: {
        acidLZY051: boolean;
        regulador9159900: boolean;
        buffer401_2283449: boolean;
        buffer700_2283549: boolean;
        buffer1001_2283649: boolean;
      };
      consumibles: {
        clf_gel9160600: boolean;
        clf_mem8633100: boolean;
        clt_mem9180900: boolean;
        clt_gel9181400: boolean;
        phd_puente_SB_R1SV: boolean; // si pHD
        phd_equitrans_25M1A1025_115: boolean; // si pHD
      };
      cables: {
        c5_LZX848: boolean;
        c10_LZX849: boolean;
        c15_LZX850: boolean;
        c20_LZX851: boolean;
        c30_LZX852: boolean;
        c50_LZX853: boolean;
      };
      servicios: {
        commissioning: boolean; // S-XCOMM-CLF-CLT
        warranty: boolean; // S-WPSP1-CLF-CLT
        fieldPlus: boolean; // S-FIEP1-CLF-CLT
        premiumPlus: boolean; // S-PREP1-CLF-CLT
      };
    }
  | {
      tecnologia: "CL17" | "CL17_ULR";
      // P/N base (kit instalación)
      pnBase: "8574400" | "8574500" | "9790400" | "9790500"; // según tabla
      reactivos: {
        libre2556900: boolean; // solo CL17 estándar
        total2557000: boolean; // solo CL17 estándar
        ulr9791100: boolean; // solo ULR
      };
      accesorios: {
        tubos8560400: boolean;
        limpiezaCelda8573100: boolean;
        verificacion8568200: boolean;
      };
      cables: {
        c1_6122400: boolean;
        c7_7_5796000: boolean;
        c15_5796100: boolean;
      };
      servicios: {
        commissioning: boolean; // S-XCOMM-CL17SC
        warranty: boolean; // S-WPSP2-CL17SC / S-WPSP2-ULRCL17SC
        fieldPlus: boolean; // S-FIEP2-CL17SC / S-FIEP2-ULRCL17SC
        premiumPlus: boolean; // S-PREP2-CL17SC
      };
    };

// CONTROLADORES

type ControladorKind = "SC4500" | "SC1000" | "MULTI_SC4500";

// SC4500: LXV525.99[P1][P2][P3][P4][P5]1
interface SC4500Config {
  energiaP1: "A" | "E" | "Z"; // A sin cable, E US plug, Z 24VDC
  softwareP2: "1"; // fijo
  redP3: "1" | "2" | "3" | "5" | "6" | "7" | "A" | "B" | "C" | "D" | "F" | "G" | "H";
  entrada1P4: 0 | 1 | 2 | 4 | 5 | 6 | 7; // tipos
  entrada2P5: 0 | 1 | 2 | 4 | 5 | 6 | 7; // tipos (regla: P4 >= P5)
  accesorios: {
    poste_LXZ524_00036: boolean;
    uvRoof_LXZ524_00005: boolean;
    uvOnly_LXZ524_00004: boolean;
  };
  servicios: {
    commissioning: boolean; // S-XCOMM-SC4500
    warranty: boolean; // S-WPSP1-SC4500
    fieldPlus: boolean; // S-FIEP1-SC4500
    premiumPlus: boolean; // S-PREP1-SC4500
  };
}

// SC1000
interface SC1000Config {
  display: {
    gsm: boolean; // Pos 4 (0/1)
    modbusTCP: boolean; // Pos 3 (0/1)
  };
  probe: {
    p1: 0 | 1 | "Z"; // energia
    p4: 2 | 3 | 4; // 4/6/8 conectores
    p3: 0 | 1 | 3 | 8; // I/O
    p2: 0 | "R" | "A" | "B" | "E" | "F" | "G"; // relés/redes
  };
  accesorios: {
    poste_LZX957: boolean;
    techo_LZX958: boolean;
  };
  servicios: {
    commissioning: boolean; // S-XCOMM-SC1000
    warranty: boolean; // S-WPSP1-SC1000
    fieldPlus: boolean; // S-FIEP1-SC1000
    premiumPlus: boolean; // S-PREP1-SC1000
    central: boolean; // S-CENP1-SC1000
  };
}

// —————————————————————————————————————————————————————————————————————
// COMPONENTE PRINCIPAL
// —————————————————————————————————————————————————————————————————————

export default function ConfiguradorHach() {
  // Paso 0: sensores (el usuario agrega sensores uno a uno, intuitivamente)
  const [sensores, setSensores] = useState<SensorBase[]>([]);

  // Datos específicos por sensor (indice por id)
  const [turbidezMap, setTurbidezMap] = useState<Record<string, TurbidezConfig | undefined>>({});
  const [cloroMap, setCloroMap] = useState<Record<string, CloroConfig | undefined>>({});

  // Preferencia de centralización (solo si ≥3 sensores)
  const [centralizar, setCentralizar] = useState<boolean | null>(null);

  // Necesidades de comunicación generales del proyecto (intuitivo → el usuario marca qué necesita)
  const [needsComms, setNeedsComms] = useState({
    mA: false,
    profibus: false,
    modbusRS: false,
    modbusTCP: false,
    profinet: false,
    ethernetIP: false,
    lan: true, // suposición amable: casi siempre útil tener LAN
  });

  // Config de Controladores
  const [sc4500, setSC4500] = useState<SC4500Config>({
    energiaP1: "A",
    softwareP2: "1",
    redP3: "A", // LAN por defecto
    entrada1P4: 5,
    entrada2P5: 5,
    accesorios: { poste_LXZ524_00036: false, uvRoof_LXZ524_00005: false, uvOnly_LXZ524_00004: false },
    servicios: { commissioning: false, warranty: false, fieldPlus: false, premiumPlus: false },
  });
  const [sc1000, setSC1000] = useState<SC1000Config>({
    display: { gsm: false, modbusTCP: false },
    probe: { p1: 0, p4: 2, p3: 0, p2: 0 },
    accesorios: { poste_LZX957: false, techo_LZX958: false },
    servicios: { commissioning: false, warranty: false, fieldPlus: false, premiumPlus: false, central: false },
  });

  // Paso actual de la UI (sin revelar “fases”) – flujo lineal
  const [step, setStep] = useState<number>(0);

  const totalSensores = sensores.length;

  // Cálculo de estrategia de controladores según reglas
  const estrategiaControlador: ControladorKind = useMemo(() => {
    if (totalSensores <= 2) return "SC4500";
    if (centralizar === true) return "SC1000";
    if (centralizar === false) return "MULTI_SC4500";
    return "SC4500"; // mientras decide
  }, [totalSensores, centralizar]);

  // Capacidad anunciada
  const capacidadSC4500 = 2;
  const capacidadSC1000 = useMemo(() => {
    // p4: 2 (4), 3 (6), 4 (8)
    return sc1000.probe.p4 === 2 ? 4 : sc1000.probe.p4 === 3 ? 6 : 8;
  }, [sc1000.probe.p4]);

  // ——————————————————————————————————
  // AYUDAS: construcción de P/N
  // ——————————————————————————————————

  const buildPN_SC4500 = (cfg: SC4500Config) => `LXV525.99${cfg.energiaP1}${cfg.softwareP2}${cfg.redP3}${cfg.entrada1P4}${cfg.entrada2P5}1`;
  const buildPN_SC1000_Display = (gsm: boolean, modbusTCP: boolean) => `LXV402.99.0${gsm ? 1 : 0}${modbusTCP ? 1 : 0}001`;
  const buildPN_SC1000_Probe = (p1: 0 | 1 | "Z", p2: 0 | "R" | "A" | "B" | "E" | "F" | "G", p3: 0 | 1 | 3 | 8, p4: 2 | 3 | 4) => `LXV400.99.${p1}${p2}${p3}${p4}1`;

  const buildPN_ULTRATURB = (x: 0 | 1 | 8 | 2 | 3) => `LPV415.99.${x}2001`;
  const PN_SS7 = "LPV431.99.00002";
  const buildPN_TU5 = (p1: 2 | 5, p2: TU5Diag, p3: 1 | 2, p4: 1 | 2, p5: 2) => `LXV445.99.${p1}${p2}${p3}${p4}${p5}`;
  const buildPN_SOLITAX = (p1: 0 | 1, p2: 0 | 2, p3: 0 | 1 | 2) => `LXV423.99.${p1}${p2}${p3}00`;

  // CL10: SUPOSICIÓN explícita (según patrón del prompt): X=A si p1=A (Free), X=B si p1=B (Total)
  const buildPN_CL10 = (p1: "A" | "B", p2: 1 | 2 | 3) => `LXV45${p1 === "A" ? "A" : "B"}.98.${p1}${p2}022`;

  // CL17/ULR – la selección ya viene como P/N base en la tabla

  // ——————————————————————————————————
  // VALIDACIONES
  // ——————————————————————————————————

  const controladorOK = useMemo(() => {
    if (estrategiaControlador === "SC4500") {
      return totalSensores <= capacidadSC4500;
    }
    if (estrategiaControlador === "SC1000") {
      return totalSensores <= capacidadSC1000;
    }
    if (estrategiaControlador === "MULTI_SC4500") {
      const necesarios = Math.ceil(totalSensores / capacidadSC4500);
      return necesarios >= 1; // siempre true, se fracciona en múltiplos de 2
    }
    return true;
  }, [estrategiaControlador, totalSensores, capacidadSC1000]);

  // ——————————————————————————————————
  // MANEJADORES
  // ——————————————————————————————————

  const addSensor = (tipo: Parametro) => {
    const id = Math.random().toString(36).slice(2, 8);
    const nuevo: SensorBase = { id, tipo, nombre: tipo === "TURBIDEZ" ? `Turbidez #${sensores.filter(s => s.tipo === "TURBIDEZ").length + 1}` : `Cloro #${sensores.filter(s => s.tipo === "CLORO").length + 1}` };
    setSensores(prev => [...prev, nuevo]);
  };

  const removeSensor = (id: string) => {
    setSensores(prev => prev.filter(s => s.id !== id));
    setTurbidezMap(prev => ({ ...prev, [id]: undefined }));
    setCloroMap(prev => ({ ...prev, [id]: undefined }));
  };

  const setTurConfig = (id: string, cfg: TurbidezConfig) => setTurbidezMap(prev => ({ ...prev, [id]: cfg }));
  const setClConfig = (id: string, cfg: CloroConfig) => setCloroMap(prev => ({ ...prev, [id]: cfg }));

  // ——————————————————————————————————
  // UI SUBCOMPONENTES
  // ——————————————————————————————————

  const Card: React.FC<{ title?: string; children: React.ReactNode; foot?: React.ReactNode }> = ({ title, children, foot }) => (
    <div className="rounded-2xl shadow p-5 bg-white border border-gray-200">
      {title && <h3 className="text-lg font-semibold mb-3">{title}</h3>}
      <div className="space-y-3">{children}</div>
      {foot && <div className="mt-4 pt-3 border-t border-gray-100">{foot}</div>}
    </div>
  );

  const Toggle: React.FC<{ label: string; checked: boolean; onChange: (v: boolean) => void; helper?: string }> = ({ label, checked, onChange, helper }) => (
    <label className="flex items-start gap-3 cursor-pointer select-none">
      <input type="checkbox" className="mt-1 h-5 w-5" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span>
        <span className="font-medium">{label}</span>
        {helper && <div className="text-sm text-gray-500">{helper}</div>}
      </span>
    </label>
  );

  const RadioRow: React.FC<{ label: string; value: string; onChange: (v: string) => void; options: { value: string; label: string; helper?: string }[] }> = ({ label, value, onChange, options }) => (
    <div>
      <div className="font-medium mb-2">{label}</div>
      <div className="grid md:grid-cols-2 gap-2">
        {options.map(o => (
          <label key={o.value} className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer ${value === o.value ? "border-black" : "border-gray-200"}`}>
            <input type="radio" name={label} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span>
              <div className="font-medium">{o.label}</div>
              {o.helper && <div className="text-sm text-gray-500">{o.helper}</div>}
            </span>
          </label>
        ))}
      </div>
    </div>
  );

  // ——————————————————————————————————
  // WIZARDS POR SENSOR
  // ——————————————————————————————————

  const TurbidezWizard: React.FC<{ sensor: SensorBase }> = ({ sensor }) => {
    const current = turbidezMap[sensor.id];

    const setLocal = (partial: Partial<TurbidezConfig>) => {
      if (!current) return;
      setTurConfig(sensor.id, { ...current, ...partial } as TurbidezConfig);
    };

    if (!current) {
      // pantalla 1: seleccionar aplicación
      const [sel, setSel] = useState<TurbApp | null>(null);
      return (
        <Card title={`${sensor.nombre} – Selección de aplicación`}>
          <RadioRow
            label="¿Qué describe mejor tu muestra/lugar de medición?"
            value={sel ?? ""}
            onChange={v => setSel(v as TurbApp)}
            options={[
              { value: "POTABLE_LIMPIA", label: "Agua potable/proceso limpia (<40 NTU)", helper: "Salida de filtros, efluente tratado, baja turbidez" },
              { value: "ALTA_TURBIDEZ_TSS", label: "Aguas residuales/superficiales (alta turbidez o TSS)", helper: "Lodos, sólidos, grasas, aceite" },
              { value: "AGUA_DE_MAR", label: "Agua de mar o alta salinidad (bypass)", helper: "Seawater, alta conductividad" },
            ]}
          />
          <div className="flex gap-3">
            <button
              className="px-4 py-2 rounded-xl bg-black text-white"
              onClick={() => {
                if (!sel) return toast("Selecciona una opción para continuar.");
                if (sel === "AGUA_DE_MAR") {
                  setTurConfig(sensor.id, {
                    familia: "ULTRATURB",
                    app: sel,
                    cableIntegral: 2, // sugerencia amable 5 m por defecto
                    accesorios: { bubbleTrap4668000: true, soporteLZV488: false },
                    consumibles: { cvm06: false, cvm15: false, cvm6: true, cvm15NTU: false, cvm25: false, wiperLZV275: false, kitLZP816: false, desecanteLZX303: false, desecanteLZX304: false },
                    servicios: { commissioning: false, warranty: false, fieldPlus: false, premiumPlus: false, central: false },
                  });
                } else if (sel === "POTABLE_LIMPIA") {
                  // Por defecto: TU5300 (si no ultra-precisión), EPA si no hay color
                  setTurConfig(sensor.id, {
                    familia: "TU5",
                    app: sel,
                    instrumentP1: 2,
                    diagP2: 1, // SystemCheck recomendado
                    modeloP3: 1, // TU5300
                    regulacionP4: 1, // EPA
                    marcaP5: 2,
                    accesorios: { btLZY828: true, kitLQV160: false, tapaLZY904: false },
                    estandares: { stRFID_LZY835: false, stNoRFID_LZY898: true, desecanteLZY876: true, tuberiaLZY911: true },
                    cables: { c1m_6122400: false, c5m_LZX848: true, c10m_LZX849: false, c15m_LZX850: false, c20m_LZX851: false, c30m_LZX852: false, c50m_LZX853: false },
                    servicios: { commissioningConACM: false, commissioningSinACM: true, warrantyConACM: false, warrantySinACM: true, premiumConACM: false, fieldConACM: false },
                    condiciones: { feMnMayor005: false, muestraConColor: false },
                  });
                } else {
                  // ALTA_TURBIDEZ_TSS → por defecto SOLITAX inmersión ts-line con wiper
                  setTurConfig(sensor.id, {
                    familia: "SOLITAX",
                    app: sel,
                    carcasaP1: 0,
                    limpiezaP2: 0,
                    modeloP3: 1, // ts-line (hasta 50 g/L)
                    montaje: { rim10_LZY714_53120: true, rim24_LZY714_52120: false, extTubo1m_LZY714_00030: false },
                    cables: { c5m_LZX848: false, c10m_LZX849: true, c20m_LZX851: false, c50m_LZX853: false },
                    consumibles: { wiperStd_LZX050: true, wiperViton_LZX578: false },
                    calibracion: { formazin_LCW813: true, cilindro_5737600: true },
                    servicios: { commissioning: false, warranty: false, central: false },
                  });
                }
              }}
            >
              Continuar
            </button>
          </div>
        </Card>
      );
    }

    // Render según familia seleccionada
    if (current.familia === "ULTRATURB") {
      const c = current;
      const totalCable = 2 + (c.cableIntegral === 0 ? 0 : c.cableIntegral === 1 ? 0.35 : c.cableIntegral === 8 ? 1 : c.cableIntegral === 2 ? 5 : 10);
      return (
        <Card title={`${sensor.nombre} – ULTRATURB plus seawater sc`}>
          <div className="text-sm text-gray-600">P/N base por longitud de cable integral: LPV415.99.<b>x</b>2001</div>
          <RadioRow
            label="¿Qué longitud de cable integral prefieres?"
            value={String(c.cableIntegral)}
            onChange={v => setLocal({ cableIntegral: Number(v) as any })}
            options={[
              { value: "0", label: "Sin cable (x=0)" },
              { value: "1", label: "0.35 m (x=1)" },
              { value: "8", label: "1 m (x=8)" },
              { value: "2", label: "5 m (x=2) — recomendado" },
              { value: "3", label: "10 m (x=3)" },
            ]}
          />
          <div className="text-sm text-gray-600">Accesorios de bypass y verificación</div>
          <div className="grid md:grid-cols-2 gap-3">
            <Toggle label="Trampa de burbujas / Regulador de cabeza (4668000)" checked={c.accesorios.bubbleTrap4668000} onChange={v => setLocal({ accesorios: { ...c.accesorios, bubbleTrap4668000: v } })} />
            <Toggle label="Soporte de montaje (LZV488)" checked={c.accesorios.soporteLZV488} onChange={v => setLocal({ accesorios: { ...c.accesorios, soporteLZV488: v } })} />
          </div>
          <div className="text-sm text-gray-600">Módulos de calibración seca (CVM)</div>
          <div className="grid md:grid-cols-2 gap-3">
            <Toggle label="0.6 NTU (LZV414.00.00000)" checked={c.consumibles.cvm06} onChange={v => setLocal({ consumibles: { ...c.consumibles, cvm06: v } })} />
            <Toggle label="1.5 NTU (LZV414.00.10000)" checked={c.consumibles.cvm15} onChange={v => setLocal({ consumibles: { ...c.consumibles, cvm15: v } })} />
            <Toggle label="6 NTU (LZV414.00.20000)" checked={c.consumibles.cvm6} onChange={v => setLocal({ consumibles: { ...c.consumibles, cvm6: v } })} />
            <Toggle label="15 NTU (LZV414.00.30000)" checked={c.consumibles.cvm15NTU} onChange={v => setLocal({ consumibles: { ...c.consumibles, cvm15NTU: v } })} />
            <Toggle label="25 NTU (LZV414.00.40000)" checked={c.consumibles.cvm25} onChange={v => setLocal({ consumibles: { ...c.consumibles, cvm25: v } })} />
            <Toggle label="Cuchillas limpiadoras (LZV275)" checked={c.consumibles.wiperLZV275} onChange={v => setLocal({ consumibles: { ...c.consumibles, wiperLZV275: v } })} />
            <Toggle label="Kit accesorios (LZP816)" checked={c.consumibles.kitLZP816} onChange={v => setLocal({ consumibles: { ...c.consumibles, kitLZP816: v } })} />
            <Toggle label="Desecante 0.5U (LZX303)" checked={c.consumibles.desecanteLZX303} onChange={v => setLocal({ consumibles: { ...c.consumibles, desecanteLZX303: v } })} />
            <Toggle label="Desecante 4U (LZX304)" checked={c.consumibles.desecanteLZX304} onChange={v => setLocal({ consumibles: { ...c.consumibles, desecanteLZX304: v } })} />
          </div>
          <div className="text-sm text-gray-600">Servicios (opcional)</div>
          <div className="grid md:grid-cols-2 gap-3">
            <Toggle label="Commissioning (S-XCOMM-ULTURB)" checked={c.servicios.commissioning} onChange={v => setLocal({ servicios: { ...c.servicios, commissioning: v } })} />
            <Toggle label="Warranty PLUS (S-WPSP1-ORB410)* ver nota" checked={c.servicios.warranty} onChange={v => setLocal({ servicios: { ...c.servicios, warranty: v } })} />
            <Toggle label="Field Plus (S-FIEP1-ULTURB)" checked={c.servicios.fieldPlus} onChange={v => setLocal({ servicios: { ...c.servicios, fieldPlus: v } })} />
            <Toggle label="Premium Plus (S-PREP1-ULTURB)" checked={c.servicios.premiumPlus} onChange={v => setLocal({ servicios: { ...c.servicios, premiumPlus: v } })} />
            <Toggle label="Central Service (S-CENP1-ULTURB)" checked={c.servicios.central} onChange={v => setLocal({ servicios: { ...c.servicios, central: v } })} />
          </div>
          <div className="text-sm text-gray-600">Recomendación: garantizar flujo sin burbujas. Longitud integral seleccionada ≈ {totalCable} m totales (incluye 2 m internos del instrumento).</div>
        </Card>
      );
    }

    if (current.familia === "SS7") {
      const c = current;
      return (
        <Card title={`${sensor.nombre} – Surface Scatter 7 sc (LPV431.99.00002)`}>
          <div className="text-sm text-gray-600">Cable total máximo entre sensor y controlador: 10 m. El sensor incluye 2 m; el cable 5796000 (7.7 m) es específico para SS7 y casi alcanza el límite.</div>
          <div className="grid md:grid-cols-2 gap-3">
            <Toggle label="Cable 7.7 m específico (5796000)" checked={c.cables.ext5796000_7_7m} onChange={v => setLocal({ cables: { ...c.cables, ext5796000_7_7m: v } })} />
            <Toggle label="Extensión 1 m (6122400)" checked={c.cables.ext1m_6122400} onChange={v => setLocal({ cables: { ...c.cables, ext1m_6122400: v } })} />
            <Toggle label="Extensión 5 m (LZX848)" checked={c.cables.ext5m_LZX848} onChange={v => setLocal({ cables: { ...c.cables, ext5m_LZX848: v } })} />
            <Toggle label="Extensión 10 m (LZX849)" checked={c.cables.ext10m_LZX849} onChange={v => setLocal({ cables: { ...c.cables, ext10m_LZX849: v } })} />
          </div>
          <div className="text-sm text-gray-600">Accesorios de instalación y acondicionamiento</div>
          <div className="grid md:grid-cols-2 gap-3">
            <Toggle label="Trampa de burbujas (4668000)" checked={c.accesorios.bubbleTrap4668000} onChange={v => setLocal({ accesorios: { ...c.accesorios, bubbleTrap4668000: v } })} />
            <Toggle label="Formazin 4000 NTU, 500 mL (246149)" checked={c.accesorios.formazin246149} onChange={v => setLocal({ accesorios: { ...c.accesorios, formazin246149: v } })} />
            <Toggle label="Medidor de flujo 100–1600 mL/min (4028400)" checked={c.accesorios.flowmeter4028400} onChange={v => setLocal({ accesorios: { ...c.accesorios, flowmeter4028400: v } })} />
            <Toggle label="Conjunto de lámpara (4503400)" checked={c.accesorios.lamp4503400} onChange={v => setLocal({ accesorios: { ...c.accesorios, lamp4503400: v } })} />
            <Toggle label="Kit tubería (4669100)" checked={c.accesorios.piping4669100} onChange={v => setLocal({ accesorios: { ...c.accesorios, piping4669100: v } })} />
            <Toggle label="Kit estandarización (2351300)" checked={c.accesorios.kitStd2351300} onChange={v => setLocal({ accesorios: { ...c.accesorios, kitStd2351300: v } })} />
          </div>
          <div className="text-sm text-gray-600">Servicios opcionales</div>
          <div className="grid md:grid-cols-2 gap-3">
            <Toggle label="Commissioning (S-XCOMM-SS7)" checked={c.servicios.commissioning} onChange={v => setLocal({ servicios: { ...c.servicios, commissioning: v } })} />
            <Toggle label="Warranty PLUS (S-WPSP1-SS7)" checked={c.servicios.warranty} onChange={v => setLocal({ servicios: { ...c.servicios, warranty: v } })} />
            <Toggle label="Field Plus (S-FIEP1-SS7)" checked={c.servicios.fieldPlus} onChange={v => setLocal({ servicios: { ...c.servicios, fieldPlus: v } })} />
            <Toggle label="Premium Plus (S-PREP1-SS7)" checked={c.servicios.premiumPlus} onChange={v => setLocal({ servicios: { ...c.servicios, premiumPlus: v } })} />
          </div>
        </Card>
      );
    }

    if (current.familia === "TU5") {
      const c = current;
      const pn = buildPN_TU5(c.instrumentP1, c.diagP2, c.modeloP3, c.regulacionP4, c.marcaP5);
      const usaACM = c.instrumentP1 === 5;
      return (
        <Card title={`${sensor.nombre} – TU5 sc`}>
          <div className="text-sm text-gray-600">¿Qué priorizas en esta medición? Te traducimos la necesidad a P/N sin pedirte códigos.</div>
          <RadioRow
            label="Precisión requerida"
            value={String(c.modeloP3)}
            onChange={v => setLocal({ modeloP3: Number(v) as any })}
            options={[
              { value: "1", label: "TU5300 (0.002 FNU) – baja a media turbidez" },
              { value: "2", label: "TU5400 (0.0001 FNU) – ultra bajo nivel" },
            ]}
          />
          <RadioRow
            label="Condición de muestra / mantenimiento"
            value={String(c.instrumentP1)}
            onChange={v => setLocal({ instrumentP1: Number(v) as any })}
            options={[
              { value: "2", label: "Con sensor de flujo – limpieza manual" },
              { value: "5", label: "Con flujo y limpieza automática (ACM) – recomendado si Fe+Mn > 0.05 ppm" },
            ]}
          />
          <div className="grid md:grid-cols-2 gap-3">
            <Toggle label="System Check (Prognosys)" checked={c.diagP2 === 1 || c.diagP2 === 3} onChange={v => setLocal({ diagP2: v ? (c.diagP2 === 2 ? 3 : 1) : (c.diagP2 === 3 ? 2 : 0) })} helper="Recomendado si hay delta T°, Fe/Mn o ambiente agresivo" />
            <Toggle label="RFID (comparación con TU5200 lab)" checked={c.diagP2 === 2 || c.diagP2 === 3} onChange={v => setLocal({ diagP2: v ? (c.diagP2 === 1 ? 3 : 2) : (c.diagP2 === 3 ? 1 : 0) })} />
          </div>
          <RadioRow
            label="¿La muestra tiene color visible?"
            value={String(c.condiciones.muestraConColor)}
            onChange={v => setLocal({ regulacionP4: v === "true" ? 2 : 1, condiciones: { ...c.condiciones, muestraConColor: v === "true" } })}
            options={[
              { value: "false", label: "No → EPA (1) recomendado" },
              { value: "true", label: "Sí → ISO (2) recomendado" },
            ]}
          />
          <div className="text-sm text-gray-600">Accesorios BYPASS</div>
          <div className="grid md:grid-cols-2 gap-3">
            <Toggle label="Trampa de burbujas (LZY828.99.00002)" checked={c.accesorios.btLZY828} onChange={v => setLocal({ accesorios: { ...c.accesorios, btLZY828: v } })} />
            <Toggle label="Kit mantenimiento post-filtro (LQV160.99.00002)" checked={c.accesorios.kitLQV160} onChange={v => setLocal({ accesorios: { ...c.accesorios, kitLQV160: v, tapaLZY904: c.accesorios.tapaLZY904 && !v ? true : false } })} />
            <Toggle label="Tapa de calibración (LZY904.98.00002)" checked={c.accesorios.tapaLZY904} onChange={v => setLocal({ accesorios: { ...c.accesorios, tapaLZY904: v } })} helper="Elegir sólo si NO se seleccionó LQV160" />
          </div>
          <div className="text-sm text-gray-600">Estándares/consumibles</div>
          <div className="grid md:grid-cols-2 gap-3">
            <Toggle label="StablCal con RFID (LZY835)" checked={c.estandares.stRFID_LZY835} onChange={v => setLocal({ estandares: { ...c.estandares, stRFID_LZY835: v } })} />
            <Toggle label="StablCal sin RFID (LZY898)" checked={c.estandares.stNoRFID_LZY898} onChange={v => setLocal({ estandares: { ...c.estandares, stNoRFID_LZY898: v } })} />
            <Toggle label="Desecante (LZY876)" checked={c.estandares.desecanteLZY876} onChange={v => setLocal({ estandares: { ...c.estandares, desecanteLZY876: v } })} />
            <Toggle label="Set de tubería (LZY911)" checked={c.estandares.tuberiaLZY911} onChange={v => setLocal({ estandares: { ...c.estandares, tuberiaLZY911: v } })} />
          </div>
          <div className="text-sm text-gray-600">Cables de extensión SC {usaACM ? "(máx. 1.5 m si hay ACM/Flow)" : "(máx. 50 m si no hay ACM/Flow)"}</div>
          <div className="grid md:grid-cols-3 gap-3">
            <Toggle label="1 m (6122400)" checked={c.cables.c1m_6122400} onChange={v => setLocal({ cables: { ...c.cables, c1m_6122400: v } })} />
            <Toggle label="5 m (LZX848)" checked={c.cables.c5m_LZX848} onChange={v => setLocal({ cables: { ...c.cables, c5m_LZX848: v } })} />
            <Toggle label="10 m (LZX849)" checked={c.cables.c10m_LZX849} onChange={v => setLocal({ cables: { ...c.cables, c10m_LZX849: v } })} />
            <Toggle label="15 m (LZX850)" checked={c.cables.c15m_LZX850} onChange={v => setLocal({ cables: { ...c.cables, c15m_LZX850: v } })} />
            <Toggle label="20 m (LZX851)" checked={c.cables.c20m_LZX851} onChange={v => setLocal({ cables: { ...c.cables, c20m_LZX851: v } })} />
            <Toggle label="30 m (LZX852)" checked={c.cables.c30m_LZX852} onChange={v => setLocal({ cables: { ...c.cables, c30m_LZX852: v } })} />
            <Toggle label="50 m (LZX853)" checked={c.cables.c50m_LZX853} onChange={v => setLocal({ cables: { ...c.cables, c50m_LZX853: v } })} />
          </div>
          <div className="text-sm text-gray-600">Servicios</div>
          <div className="grid md:grid-cols-2 gap-3">
            <Toggle label="Commissioning con ACM (S-XCOMM-TU5+ACM)" checked={c.servicios.commissioningConACM} onChange={v => setLocal({ servicios: { ...c.servicios, commissioningConACM: v, commissioningSinACM: v ? false : c.servicios.commissioningSinACM } })} />
            <Toggle label="Commissioning sin ACM (S-XCOMM-TU53/54)" checked={c.servicios.commissioningSinACM} onChange={v => setLocal({ servicios: { ...c.servicios, commissioningSinACM: v, commissioningConACM: v ? false : c.servicios.commissioningConACM } })} />
            <Toggle label="Warranty con ACM (S-WPSP1-TU5+ACM)" checked={c.servicios.warrantyConACM} onChange={v => setLocal({ servicios: { ...c.servicios, warrantyConACM: v, warrantySinACM: v ? false : c.servicios.warrantySinACM } })} />
            <Toggle label="Warranty sin ACM (S-WPSP1-TU53/54)" checked={c.servicios.warrantySinACM} onChange={v => setLocal({ servicios: { ...c.servicios, warrantySinACM: v, warrantyConACM: v ? false : c.servicios.warrantyConACM } })} />
            <Toggle label="Premium Plus (S-PREP1-TU5+ACM)" checked={c.servicios.premiumConACM} onChange={v => setLocal({ servicios: { ...c.servicios, premiumConACM: v } })} />
            <Toggle label="Field Plus (S-FIEP1-TU5+ACM)" checked={c.servicios.fieldConACM} onChange={v => setLocal({ servicios: { ...c.servicios, fieldConACM: v } })} />
          </div>
          <div className="p-3 bg-gray-50 rounded-xl text-sm">P/N TU5 generado: <b>{pn}</b></div>
        </Card>
      );
    }

    if (current.familia === "SOLITAX") {
      const c = current;
      const pn = buildPN_SOLITAX(c.carcasaP1, c.limpiezaP2, c.modeloP3);
      return (
        <Card title={`${sensor.nombre} – SOLITAX sc (Inmersión)`}>
          <RadioRow
            label="Material de carcasa"
            value={String(c.carcasaP1)}
            onChange={v => setLocal({ carcasaP1: Number(v) as any })}
            options={[
              { value: "0", label: "Acero inox. SS316 (0)" },
              { value: "1", label: "PVC (1) – obligatorio para t-line" },
            ]}
          />
          <RadioRow
            label="¿Requieres limpieza automática con wiper?"
            value={String(c.limpiezaP2)}
            onChange={v => setLocal({ limpiezaP2: Number(v) as any })}
            options={[
              { value: "0", label: "Sí, con wiper (0) – recomendado en lodos" },
              { value: "2", label: "No (2)" },
            ]}
          />
          <RadioRow
            label="Modelo / Rango"
            value={String(c.modeloP3)}
            onChange={v => setLocal({ modeloP3: Number(v) as any })}
            options={[
              { value: "0", label: "t-line – solo turbidez (0.001–4000 FNU)" },
              { value: "1", label: "ts-line – turbidez & TSS (0.001–50 g/L)" },
              { value: "2", label: "hs-line – alto rango TSS (0.001–500 g/L)" },
            ]}
          />
          <div className="text-sm text-gray-600">Montaje de inmersión (obligatorio)</div>
          <div className="grid md:grid-cols-2 gap-3">
            <Toggle label="Rim 10 cm (LZY714.99.53120)" checked={c.montaje.rim10_LZY714_53120} onChange={v => setLocal({ montaje: { ...c.montaje, rim10_LZY714_53120: v } })} />
            <Toggle label="Rim 24 cm (LZY714.99.52120)" checked={c.montaje.rim24_LZY714_52120} onChange={v => setLocal({ montaje: { ...c.montaje, rim24_LZY714_52120: v } })} />
            <Toggle label="Extensión tubo 1 m (LZY714.99.00030)" checked={c.montaje.extTubo1m_LZY714_00030} onChange={v => setLocal({ montaje: { ...c.montaje, extTubo1m_LZY714_00030: v } })} />
          </div>
          <div className="text-sm text-gray-600">Cables de extensión (máx. total 100 m; sensor trae 10 m fijos)</div>
          <div className="grid md:grid-cols-2 gap-3">
            <Toggle label="5 m (LZX848)" checked={c.cables.c5m_LZX848} onChange={v => setLocal({ cables: { ...c.cables, c5m_LZX848: v } })} />
            <Toggle label="10 m (LZX849)" checked={c.cables.c10m_LZX849} onChange={v => setLocal({ cables: { ...c.cables, c10m_LZX849: v } })} />
            <Toggle label="20 m (LZX851)" checked={c.cables.c20m_LZX851} onChange={v => setLocal({ cables: { ...c.cables, c20m_LZX851: v } })} />
            <Toggle label="50 m (LZX853)" checked={c.cables.c50m_LZX853} onChange={v => setLocal({ cables: { ...c.cables, c50m_LZX853: v } })} />
          </div>
          <div className="text-sm text-gray-600">Consumibles / Calibración</div>
          <div className="grid md:grid-cols-2 gap-3">
            <Toggle label="Wiper estándar (LZX050)" checked={c.consumibles.wiperStd_LZX050} onChange={v => setLocal({ consumibles: { ...c.consumibles, wiperStd_LZX050: v } })} />
            <Toggle label="Wiper Viton (LZX578)" checked={c.consumibles.wiperViton_LZX578} onChange={v => setLocal({ consumibles: { ...c.consumibles, wiperViton_LZX578: v } })} />
            <Toggle label="Formazin 4000 NTU (LCW813)" checked={c.calibracion.formazin_LCW813} onChange={v => setLocal({ calibracion: { ...c.calibracion, formazin_LCW813: v } })} />
            <Toggle label="Cilindro verificación (5737600)" checked={c.calibracion.cilindro_5737600} onChange={v => setLocal({ calibracion: { ...c.calibracion, cilindro_5737600: v } })} />
          </div>
          <div className="text-sm text-gray-600">Servicios</div>
          <div className="grid md:grid-cols-2 gap-3">
            <Toggle label="Commissioning (S-XCOMM-SOLITAX)" checked={c.servicios.commissioning} onChange={v => setLocal({ servicios: { ...c.servicios, commissioning: v } })} />
            <Toggle label="Warranty PLUS (S-WPSP1-SOLITAX)" checked={c.servicios.warranty} onChange={v => setLocal({ servicios: { ...c.servicios, warranty: v } })} />
            <Toggle label="Central Service (S-CENP1-SOLITAX)" checked={c.servicios.central} onChange={v => setLocal({ servicios: { ...c.servicios, central: v } })} />
          </div>
          <div className="p-3 bg-gray-50 rounded-xl text-sm">P/N SOLITAX generado: <b>{pn}</b></div>
        </Card>
      );
    }

    return null;
  };

  const CloroWizard: React.FC<{ sensor: SensorBase }> = ({ sensor }) => {
    const current = cloroMap[sensor.id];

    // Si no hay config aún, mostramos el cuestionario de aplicación P1–P6 y traducimos a tecnología
    const [p1_drenaje, setP1_drenaje] = useState<null | boolean>(null);
    const [p2_pHvaria, setP2_pHvaria] = useState<null | boolean>(null);
    const [p3_intermitente, setP3_intermitente] = useState<null | boolean>(null);
    const [p4_estable, setP4_estable] = useState<null | boolean>(null);
    const [p5_noReactivos, setP5_noReactivos] = useState<null | boolean>(null);
    const [p6_rangoMax, setP6_rangoMax] = useState<number | null>(null);

    if (!current) {
      return (
        <Card title={`${sensor.nombre} – Selección de tecnología (sin pedir códigos)`}>
          <RadioRow label="¿Hay drenaje sanitario para descartar reactivos?" value={String(p1_drenaje)} onChange={v => setP1_drenaje(v === "true")} options={[{ value: "true", label: "Sí" }, { value: "false", label: "No" }]} />
          <RadioRow label="¿El pH varía ≥1 unidad en operación normal?" value={String(p2_pHvaria)} onChange={v => setP2_pHvaria(v === "true")} options={[{ value: "true", label: "Sí" }, { value: "false", label: "No" }]} />
          <RadioRow label="¿La presencia de cloro es intermitente (a veces desaparece)?" value={String(p3_intermitente)} onChange={v => setP3_intermitente(v === "true")} options={[{ value: "true", label: "Sí" }, { value: "false", label: "No" }]} />
          <RadioRow label="¿Presión/temperatura/concentración de Cl₂ son estables?" value={String(p4_estable)} onChange={v => setP4_estable(v === "true")} options={[{ value: "true", label: "Sí" }, { value: "false", label: "No" }]} />
          <RadioRow label="¿El cliente NO tolera reactivos en sitio?" value={String(p5_noReactivos)} onChange={v => setP5_noReactivos(v === "true")} options={[{ value: "true", label: "Sí" }, { value: "false", label: "No" }]} />
          <div className="grid gap-2">
            <label className="text-sm font-medium">Rango típico de cloro (mg/L) – máximo esperado</label>
            <input type="number" className="border rounded-xl px-3 py-2 w-40" value={p6_rangoMax ?? ""} onChange={e => setP6_rangoMax(e.target.value ? Number(e.target.value) : null)} placeholder="ej. 1.0" />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              className="px-4 py-2 rounded-xl bg-black text-white"
              onClick={() => {
                if ([p1_drenaje, p2_pHvaria, p3_intermitente, p4_estable, p5_noReactivos, p6_rangoMax].some(v => v === null)) {
                  return toast("Responde todas las preguntas para continuar.");
                }
                // LÓGICA (orden de prioridad)
                // 1) Si P1=No OR P5=Sí → CL10
                // 2) P3=Sí → CL17; si rango_max ≤ 0.5 → CL17 ULR
                // 3) P2=Sí → CL17; si rango_max ≤ 0.5 → CL17 ULR
                // 4) P4=Sí → CL10
                // 5) Si nada: ≤0.5 → ULR; else → CL17
                const rangoMax = p6_rangoMax ?? 1;
                const ulr = rangoMax <= 0.5;
                let tecnologia: CloroTecnologia;
                if (p1_drenaje === false || p5_noReactivos === true) tecnologia = "CL10";
                else if (p3_intermitente === true) tecnologia = ulr ? "CL17_ULR" : "CL17";
                else if (p2_pHvaria === true) tecnologia = ulr ? "CL17_ULR" : "CL17";
                else if (p4_estable === true) tecnologia = "CL10";
                else tecnologia = ulr ? "CL17_ULR" : "CL17";

                if (tecnologia === "CL10") {
                  setClConfig(sensor.id, {
                    tecnologia: "CL10",
                    p1: "A", // Free por defecto, editable luego
                    p2: 1,
                    accesorios: { acidLZY051: false, regulador9159900: true, buffer401_2283449: false, buffer700_2283549: false, buffer1001_2283649: false },
                    consumibles: { clf_gel9160600: false, clf_mem8633100: false, clt_mem9180900: false, clt_gel9181400: false, phd_puente_SB_R1SV: false, phd_equitrans_25M1A1025_115: false },
                    cables: { c5_LZX848: false, c10_LZX849: false, c15_LZX850: false, c20_LZX851: false, c30_LZX852: false, c50_LZX853: false },
                    servicios: { commissioning: false, warranty: false, fieldPlus: false, premiumPlus: false },
                  });
                } else if (tecnologia === "CL17") {
                  // pediremos kit: standpipe (si hay ≥2 ft y no presión muy baja) vs pressure regulator
                  setClConfig(sensor.id, {
                    tecnologia: "CL17",
                    pnBase: "8574400", // por defecto: Standpipe (se puede ajustar en UI)
                    reactivos: { libre2556900: true, total2557000: false, ulr9791100: false },
                    accesorios: { tubos8560400: false, limpiezaCelda8573100: true, verificacion8568200: false },
                    cables: { c1_6122400: false, c7_7_5796000: false, c15_5796100: false },
                    servicios: { commissioning: false, warranty: false, fieldPlus: false, premiumPlus: false },
                  });
                } else {
                  setClConfig(sensor.id, {
                    tecnologia: "CL17_ULR",
                    pnBase: "9790400", // por defecto Standpipe ULR
                    reactivos: { libre2556900: false, total2557000: false, ulr9791100: true },
                    accesorios: { tubos8560400: false, limpiezaCelda8573100: false, verificacion8568200: false },
                    cables: { c1_6122400: false, c7_7_5796000: false, c15_5796100: false },
                    servicios: { commissioning: false, warranty: false, fieldPlus: false, premiumPlus: false },
                  });
                }
              }}
            >
              Continuar
            </button>
          </div>
          <div className="text-xs text-gray-500">Recomendación: si el pH varía mucho o el cloro puede desaparecer, la vía colorimétrica (CL17 sc) es más robusta. Si no hay drenaje o prefieres evitar reactivos, el CL10 sc (amperométrico) es el camino.</div>
        </Card>
      );
    }

    // Render según tecnología elegida
    if (current.tecnologia === "CL10") {
      const c = current;
      const pn = buildPN_CL10(c.p1, c.p2);
      const isPH = c.p2 === 2 || c.p2 === 3;
      return (
        <Card title={`${sensor.nombre} – CL10 sc (panel sin reactivos)`}>
          <RadioRow
            label="¿Qué componente necesitas medir?"
            value={c.p1}
            onChange={v => setClConfig(sensor.id, { ...c, p1: v as any })}
            options={[
              { value: "A", label: "Cloro Libre (CL10F)" },
              { value: "B", label: "Cloro Total (CL10T)" },
            ]}
          />
          <RadioRow
            label="¿Deseas incluir sonda de pH en el panel?"
            value={String(c.p2)}
            onChange={v => setClConfig(sensor.id, { ...c, p2: Number(v) as any })}
            options={[
              { value: "1", label: "Sin pH" },
              { value: "2", label: "Con pH de combinación (¾\" RC)" },
              { value: "3", label: "Con pH diferencial pHD" },
            ]}
          />
          <div className="text-sm text-gray-600">Acondicionamiento de muestra / pH alto</div>
          <div className="grid md:grid-cols-2 gap-3">
            <Toggle label="Unidad de Acidificación/Limpieza (LZY051) – recomendado si pH > 9" checked={c.accesorios.acidLZY051} onChange={v => setClConfig(sensor.id, { ...c, accesorios: { ...c.accesorios, acidLZY051: v } })} />
            <Toggle label="Regulador de Presión (9159900)" checked={c.accesorios.regulador9159900} onChange={v => setClConfig(sensor.id, { ...c, accesorios: { ...c.accesorios, regulador9159900: v } })} />
          </div>
          {isPH && (
            <div className="text-sm text-gray-600">Buffers pH (si aplicó sonda pH)</div>
          )}
          {isPH && (
            <div className="grid md:grid-cols-3 gap-3">
              <Toggle label="pH 4.01 (2283449)" checked={c.accesorios.buffer401_2283449} onChange={v => setClConfig(sensor.id, { ...c, accesorios: { ...c.accesorios, buffer401_2283449: v } })} />
              <Toggle label="pH 7.00 (2283549)" checked={c.accesorios.buffer700_2283549} onChange={v => setClConfig(sensor.id, { ...c, accesorios: { ...c.accesorios, buffer700_2283549: v } })} />
              <Toggle label="pH 10.01 (2283649)" checked={c.accesorios.buffer1001_2283649} onChange={v => setClConfig(sensor.id, { ...c, accesorios: { ...c.accesorios, buffer1001_2283649: v } })} />
            </div>
          )}
          <div className="text-sm text-gray-600">Consumibles (mantenimiento del sensor amperométrico)</div>
          <div className="grid md:grid-cols-2 gap-3">
            <Toggle label="CLF10 – Gel electrolítico (9160600)" checked={c.consumibles.clf_gel9160600} onChange={v => setClConfig(sensor.id, { ...c, consumibles: { ...c.consumibles, clf_gel9160600: v } })} />
            <Toggle label="CLF10 – Kit membrana (8633100)" checked={c.consumibles.clf_mem8633100} onChange={v => setClConfig(sensor.id, { ...c, consumibles: { ...c.consumibles, clf_mem8633100: v } })} />
            <Toggle label="CLT10 – Kit membrana (9180900)" checked={c.consumibles.clt_mem9180900} onChange={v => setClConfig(sensor.id, { ...c, consumibles: { ...c.consumibles, clt_mem9180900: v } })} />
            <Toggle label="CLT10 – Gel electrolítico (9181400)" checked={c.consumibles.clt_gel9181400} onChange={v => setClConfig(sensor.id, { ...c, consumibles: { ...c.consumibles, clt_gel9181400: v } })} />
            {c.p2 === 3 && <Toggle label="pHD – Puente salino (SB-R1SV)" checked={c.consumibles.phd_puente_SB_R1SV} onChange={v => setClConfig(sensor.id, { ...c, consumibles: { ...c.consumibles, phd_puente_SB_R1SV: v } })} />}
            {c.p2 === 3 && <Toggle label="pHD – Equitransferrant pH 7 (25M1A1025-115)" checked={c.consumibles.phd_equitrans_25M1A1025_115} onChange={v => setClConfig(sensor.id, { ...c, consumibles: { ...c.consumibles, phd_equitrans_25M1A1025_115: v } })} />}
          </div>
          <div className="text-sm text-gray-600">Cables de extensión digitales (máx. 100 m totales)</div>
          <div className="grid md:grid-cols-3 gap-3">
            <Toggle label="5 m (LZX848)" checked={c.cables.c5_LZX848} onChange={v => setClConfig(sensor.id, { ...c, cables: { ...c.cables, c5_LZX848: v } })} />
            <Toggle label="10 m (LZX849)" checked={c.cables.c10_LZX849} onChange={v => setClConfig(sensor.id, { ...c, cables: { ...c.cables, c10_LZX849: v } })} />
            <Toggle label="15 m (LZX850)" checked={c.cables.c15_LZX850} onChange={v => setClConfig(sensor.id, { ...c, cables: { ...c.cables, c15_LZX850: v } })} />
            <Toggle label="20 m (LZX851)" checked={c.cables.c20_LZX851} onChange={v => setClConfig(sensor.id, { ...c, cables: { ...c.cables, c20_LZX851: v } })} />
            <Toggle label="30 m (LZX852)" checked={c.cables.c30_LZX852} onChange={v => setClConfig(sensor.id, { ...c, cables: { ...c.cables, c30_LZX852: v } })} />
            <Toggle label="50 m (LZX853)" checked={c.cables.c50_LZX853} onChange={v => setClConfig(sensor.id, { ...c, cables: { ...c.cables, c50_LZX853: v } })} />
          </div>
          <div className="text-sm text-gray-600">Servicios</div>
          <div className="grid md:grid-cols-2 gap-3">
            <Toggle label="Commissioning (S-XCOMM-CLF-CLT)" checked={c.servicios.commissioning} onChange={v => setClConfig(sensor.id, { ...c, servicios: { ...c.servicios, commissioning: v } })} />
            <Toggle label="Warranty PLUS (S-WPSP1-CLF-CLT)" checked={c.servicios.warranty} onChange={v => setClConfig(sensor.id, { ...c, servicios: { ...c.servicios, warranty: v } })} />
            <Toggle label="Field Plus (S-FIEP1-CLF-CLT)" checked={c.servicios.fieldPlus} onChange={v => setClConfig(sensor.id, { ...c, servicios: { ...c.servicios, fieldPlus: v } })} />
            <Toggle label="Premium Plus (S-PREP1-CLF-CLT)" checked={c.servicios.premiumPlus} onChange={v => setClConfig(sensor.id, { ...c, servicios: { ...c.servicios, premiumPlus: v } })} />
          </div>
          <div className="p-3 bg-gray-50 rounded-xl text-sm">P/N CL10 generado (con suposición X=A/B según componente): <b>{pn}</b></div>
          <div className="text-xs text-gray-500">SUPOSICIÓN declarada: en el patrón LXV45X.98.[P1][P2]022, se asume X = A para CL10F (Libre) y X = B para CL10T (Total), coherente con P1=A/B.</div>
        </Card>
      );
    }

    if (current.tecnologia === "CL17" || current.tecnologia === "CL17_ULR") {
      const c = current;
      const isULR = current.tecnologia === "CL17_ULR";
      const labelBase = isULR ? "ULR" : "Estándar";
      return (
        <Card title={`${sensor.nombre} – CL17 sc ${isULR ? "ULR" : "(0–10 mg/L)"}`}>
          <RadioRow
            label={`Selecciona kit de instalación (${labelBase})`}
            value={c.pnBase}
            onChange={v => setClConfig(sensor.id, { ...c, pnBase: v as any })}
            options={[
              !isULR ? { value: "8574400", label: "Standpipe (8574400) – requiere ≥2 ft superiores" } : { value: "9790400", label: "Standpipe ULR (9790400) – requiere ≥2 ft" },
              !isULR ? { value: "8574500", label: "Pressure Reg. (8574500) – compacto; evitar si ≈1.5–2 psig" } : { value: "9790500", label: "Pressure Reg. ULR (9790500) – compacto; evitar si ≈1.5–2 psig" },
            ]}
          />
          {!isULR && (
            <div>
              <div className="text-sm font-medium">Reactivos (1 mes)</div>
              <div className="grid md:grid-cols-2 gap-3">
                <Toggle label="Cloro Libre – set 2556900" checked={c.reactivos.libre2556900} onChange={v => setClConfig(sensor.id, { ...c, reactivos: { ...c.reactivos, libre2556900: v } })} />
                <Toggle label="Cloro Total – set 2557000" checked={c.reactivos.total2557000} onChange={v => setClConfig(sensor.id, { ...c, reactivos: { ...c.reactivos, total2557000: v } })} />
              </div>
            </div>
          )}
          {isULR && (
            <div>
              <div className="text-sm font-medium">Reactivos ULR</div>
              <Toggle label="Total ULR – set 9791100" checked={c.reactivos.ulr9791100} onChange={v => setClConfig(sensor.id, { ...c, reactivos: { ...c.reactivos, ulr9791100: v } })} />
            </div>
          )}
          <div className="text-sm text-gray-600">Accesorios / mantenimiento</div>
          <div className="grid md:grid-cols-2 gap-3">
            <Toggle label="Kit tubos versión internacional (8560400)" checked={c.accesorios.tubos8560400} onChange={v => setClConfig(sensor.id, { ...c, accesorios: { ...c.accesorios, tubos8560400: v } })} />
            <Toggle label="Kit limpieza de celda (8573100)" checked={c.accesorios.limpiezaCelda8573100} onChange={v => setClConfig(sensor.id, { ...c, accesorios: { ...c.accesorios, limpiezaCelda8573100: v } })} />
            <Toggle label="Kit verificación calibración (8568200)" checked={c.accesorios.verificacion8568200} onChange={v => setClConfig(sensor.id, { ...c, accesorios: { ...c.accesorios, verificacion8568200: v } })} />
          </div>
          <div className="text-sm text-gray-600">Cables de extensión</div>
          <div className="grid md:grid-cols-3 gap-3">
            <Toggle label="1 m (6122400)" checked={c.cables.c1_6122400} onChange={v => setClConfig(sensor.id, { ...c, cables: { ...c.cables, c1_6122400: v } })} />
            <Toggle label="7.7 m (5796000)" checked={c.cables.c7_7_5796000} onChange={v => setClConfig(sensor.id, { ...c, cables: { ...c.cables, c7_7_5796000: v } })} />
            <Toggle label="15 m (5796100)" checked={c.cables.c15_5796100} onChange={v => setClConfig(sensor.id, { ...c, cables: { ...c.cables, c15_5796100: v } })} />
          </div>
          <div className="text-sm text-gray-600">Servicios</div>
          <div className="grid md:grid-cols-2 gap-3">
            <Toggle label="Commissioning (S-XCOMM-CL17SC)" checked={c.servicios.commissioning} onChange={v => setClConfig(sensor.id, { ...c, servicios: { ...c.servicios, commissioning: v } })} />
            <Toggle label={`Warranty PLUS (${isULR ? "S-WPSP2-ULRCL17SC" : "S-WPSP2-CL17SC"})`} checked={c.servicios.warranty} onChange={v => setClConfig(sensor.id, { ...c, servicios: { ...c.servicios, warranty: v } })} />
            <Toggle label={`Field Plus (${isULR ? "S-FIEP2-ULRCL17SC" : "S-FIEP2-CL17SC"})`} checked={c.servicios.fieldPlus} onChange={v => setClConfig(sensor.id, { ...c, servicios: { ...c.servicios, fieldPlus: v } })} />
            <Toggle label="Premium Plus (S-PREP2-CL17SC)" checked={c.servicios.premiumPlus} onChange={v => setClConfig(sensor.id, { ...c, servicios: { ...c.servicios, premiumPlus: v } })} />
          </div>
        </Card>
      );
    }

    return null;
  };

  // ——————————————————————————————————
  // BLOQUE CONTROLADORES (intuitivo)
  // ——————————————————————————————————

  const CommsPicker: React.FC = () => (
    <Card title="¿Con qué sistemas necesitas comunicarte? (opcional, puedes marcar varias)">
      <div className="grid md:grid-cols-2 gap-3">
        <Toggle label="Salidas analógicas 0/4–20 mA" checked={needsComms.mA} onChange={v => setNeedsComms({ ...needsComms, mA: v })} />
        <Toggle label="Profibus DP" checked={needsComms.profibus} onChange={v => setNeedsComms({ ...needsComms, profibus: v })} />
        <Toggle label="Modbus RS" checked={needsComms.modbusRS} onChange={v => setNeedsComms({ ...needsComms, modbusRS: v })} />
        <Toggle label="Modbus TCP/IP" checked={needsComms.modbusTCP} onChange={v => setNeedsComms({ ...needsComms, modbusTCP: v })} />
        <Toggle label="Profinet IO" checked={needsComms.profinet} onChange={v => setNeedsComms({ ...needsComms, profinet: v })} />
        <Toggle label="Ethernet/IP" checked={needsComms.ethernetIP} onChange={v => setNeedsComms({ ...needsComms, ethernetIP: v })} />
        <Toggle label="LAN (visualización remota/local)" checked={needsComms.lan} onChange={v => setNeedsComms({ ...needsComms, lan: v })} />
      </div>
    </Card>
  );

  // Traduce necesidades de comms → códigos P3 SC4500 (elige la mejor combinación disponible)
  const suggestP3_SC4500 = (): SC4500Config["redP3"] => {
    const c = needsComms;
    // Preferir combinaciones con LAN cuando se marca LAN
    if (c.lan && c.modbusTCP && c.mA) return "H"; // LAN + Modbus TCP & 5 mA
    if (c.lan && c.ethernetIP) return "G";
    if (c.lan && c.profinet) return "F";
    if (c.lan && c.modbusRS) return "D";
    if (c.lan && c.profibus) return "C";
    if (c.lan && c.mA) return "B";
    if (c.lan) return "A";
    if (c.ethernetIP) return "7";
    if (c.profinet) return "6";
    if (c.modbusTCP) return "5";
    if (c.modbusRS) return "3";
    if (c.profibus) return "2";
    if (c.mA) return "1";
    return "A"; // por defecto LAN
  };

  const SC4500Block: React.FC = () => {
    const p3 = suggestP3_SC4500();

    const fixOrder = (p4: number, p5: number): [number, number] => {
      // Regla: P4 ≥ P5
      const a = Math.max(p4, p5);
      const b = Math.min(p4, p5);
      return [a, b];
    };

    const [p4, p5] = fixOrder(sc4500.entrada1P4, sc4500.entrada2P5);

    const localPN = buildPN_SC4500({ ...sc4500, redP3: p3, entrada1P4: p4 as any, entrada2P5: p5 as any });

    return (
      <Card title="Controlador recomendado: SC4500 (hasta 2 sensores)">
        <RadioRow
          label="Alimentación"
          value={sc4500.energiaP1}
          onChange={v => setSC4500({ ...sc4500, energiaP1: v as any })}
          options={[
            { value: "A", label: "Sin cable de alimentación (A)" },
            { value: "E", label: "Con enchufe US (E)" },
            { value: "Z", label: "Con 24 VDC (Z)" },
          ]}
        />
        <div className="text-sm text-gray-600">Software/diagnóstico (fijo): Sin Nube + Prognosys Integrado (1)</div>
        <div className="text-sm text-gray-600">Comunicación sugerida según tus selecciones: <b>{p3}</b></div>
        <RadioRow
          label="Tipo de entradas (2 disponibles; por defecto: sensores digitales sc)"
          value={`${sc4500.entrada1P4}-${sc4500.entrada2P5}`}
          onChange={() => {}}
          options={[]}
        />
        <div className="grid md:grid-cols-2 gap-3">
          <RadioRow
            label="Entrada S1"
            value={String(p4)}
            onChange={v => setSC4500({ ...sc4500, entrada1P4: Number(v) as any })}
            options={[
              { value: "5", label: "Sensor digital sc (5) – turbidez/cloro sc" },
              { value: "4", label: "Entrada de mA (4)" },
              { value: "1", label: "pH/ORP analógico (1)" },
              { value: "2", label: "Conductividad analógica (2)" },
              { value: "6", label: "Conductividad UPW (6)" },
              { value: "7", label: "pH/ORP UPW (7)" },
              { value: "0", label: "Sin sensor (0)" },
            ]}
          />
          <RadioRow
            label="Entrada S2 (la S1 debe ser ≥ S2)"
            value={String(p5)}
            onChange={v => setSC4500({ ...sc4500, entrada2P5: Number(v) as any })}
            options={[
              { value: "5", label: "Sensor digital sc (5)" },
              { value: "4", label: "Entrada de mA (4)" },
              { value: "1", label: "pH/ORP analógico (1)" },
              { value: "2", label: "Conductividad analógica (2)" },
              { value: "6", label: "Conductividad UPW (6)" },
              { value: "7", label: "pH/ORP UPW (7)" },
              { value: "0", label: "Sin sensor (0)" },
            ]}
          />
        </div>
        <div className="text-sm text-gray-600">Montaje/Protección ambiental</div>
        <div className="grid md:grid-cols-2 gap-3">
          <Toggle label="Kit poste + escudo UV (LXZ524.99.00036)" checked={sc4500.accesorios.poste_LXZ524_00036} onChange={v => setSC4500({ ...sc4500, accesorios: { ...sc4500.accesorios, poste_LXZ524_00036: v } })} />
          <Toggle label="Pantalla protección UV c/visera (LXZ524.99.00005)" checked={sc4500.accesorios.uvRoof_LXZ524_00005} onChange={v => setSC4500({ ...sc4500, accesorios: { ...sc4500.accesorios, uvRoof_LXZ524_00005: v } })} />
          <Toggle label="Sólo pantalla UV (LXZ524.99.00004)" checked={sc4500.accesorios.uvOnly_LXZ524_00004} onChange={v => setSC4500({ ...sc4500, accesorios: { ...sc4500.accesorios, uvOnly_LXZ524_00004: v } })} />
        </div>
        <div className="text-sm text-gray-600">Servicios</div>
        <div className="grid md:grid-cols-2 gap-3">
          <Toggle label="Commissioning (S-XCOMM-SC4500)" checked={sc4500.servicios.commissioning} onChange={v => setSC4500({ ...sc4500, servicios: { ...sc4500.servicios, commissioning: v } })} />
          <Toggle label="Warranty PLUS (S-WPSP1-SC4500)" checked={sc4500.servicios.warranty} onChange={v => setSC4500({ ...sc4500, servicios: { ...sc4500.servicios, warranty: v } })} />
          <Toggle label="Field Plus (S-FIEP1-SC4500)" checked={sc4500.servicios.fieldPlus} onChange={v => setSC4500({ ...sc4500, servicios: { ...sc4500.servicios, fieldPlus: v } })} />
          <Toggle label="Premium Plus (S-PREP1-SC4500)" checked={sc4500.servicios.premiumPlus} onChange={v => setSC4500({ ...sc4500, servicios: { ...sc4500.servicios, premiumPlus: v } })} />
        </div>
        <div className="p-3 bg-gray-50 rounded-xl text-sm">P/N SC4500 generado: <b>{localPN}</b></div>
      </Card>
    );
  };

  const SC1000Block: React.FC = () => {
    const dispPN = buildPN_SC1000_Display(sc1000.display.gsm, sc1000.display.modbusTCP);
    const probePN = buildPN_SC1000_Probe(sc1000.probe.p1, sc1000.probe.p2, sc1000.probe.p3, sc1000.probe.p4);

    return (
      <Card title="Controlador recomendado: SC1000 (centralizar 3+ sensores)">
        <div className="grid md:grid-cols-2 gap-3">
          <div>
            <div className="font-medium mb-2">Módulo de Pantalla (Display)</div>
            <Toggle label="Conectividad GSM (Pos 4 = 1)" checked={sc1000.display.gsm} onChange={v => setSC1000({ ...sc1000, display: { ...sc1000.display, gsm: v } })} />
            <Toggle label="Modbus TCP/IP (Pos 3 = 1)" checked={sc1000.display.modbusTCP} onChange={v => setSC1000({ ...sc1000, display: { ...sc1000.display, modbusTCP: v } })} />
            <div className="mt-2 text-sm">P/N Display: <b>{dispPN}</b></div>
          </div>
          <div>
            <div className="font-medium mb-2">Módulo de Sonda (Probe)</div>
            <RadioRow
              label="Alimentación (Pos 1)"
              value={String(sc1000.probe.p1)}
              onChange={v => setSC1000({ ...sc1000, probe: { ...sc1000.probe, p1: (v === "Z" ? "Z" : Number(v)) as any } })}
              options={[
                { value: "0", label: "100–240 VAC, sin cable (0)" },
                { value: "1", label: "100–240 VAC, con conducto, sin cable (1)" },
                { value: "Z", label: "24 VDC (Z)" },
              ]}
            />
            <RadioRow
              label="Capacidad de conectores sc (Pos 4)"
              value={String(sc1000.probe.p4)}
              onChange={v => setSC1000({ ...sc1000, probe: { ...sc1000.probe, p4: Number(v) as any } })}
              options={[
                { value: "2", label: "4 conectores (2)" },
                { value: "3", label: "6 conectores (3)" },
                { value: "4", label: "8 conectores (4)" },
              ]}
            />
            <RadioRow
              label="Salidas analógicas I/O (Pos 3)"
              value={String(sc1000.probe.p3)}
              onChange={v => setSC1000({ ...sc1000, probe: { ...sc1000.probe, p3: Number(v) as any } })}
              options={[
                { value: "0", label: "Sin I/O (0)" },
                { value: "1", label: "1 placa (4 mA) (1)" },
                { value: "3", label: "2 placas (8 mA) (3)" },
                { value: "8", label: "3 placas (12 mA) (8)" },
              ]}
            />
            <RadioRow
              label="Relés / Redes (Pos 2)"
              value={String(sc1000.probe.p2)}
              onChange={v => setSC1000({ ...sc1000, probe: { ...sc1000.probe, p2: (v === "0" ? 0 : v) as any } })}
              options={[
                { value: "0", label: "Sin relés / sin red (0)" },
                { value: "R", label: "1 placa relé (4 NC) (R)" },
                { value: "A", label: "MODBUS 485 (A)" },
                { value: "B", label: "Relé + MODBUS 485 (B)" },
                { value: "E", label: "PROFIBUS-DP (E)" },
                { value: "F", label: "Relé + PROFIBUS-DP (F)" },
                { value: "G", label: "Prognosys solamente (G)" },
              ]}
            />
            <div className="mt-2 text-sm">P/N Probe: <b>{probePN}</b></div>
          </div>
        </div>
        <div className="text-sm text-gray-600">Accesorios exteriores</div>
        <div className="grid md:grid-cols-2 gap-3">
          <Toggle label="Kit poste + protección UV (LZX957)" checked={sc1000.accesorios.poste_LZX957} onChange={v => setSC1000({ ...sc1000, accesorios: { ...sc1000.accesorios, poste_LZX957: v } })} />
          <Toggle label="Protector de clima (LZX958)" checked={sc1000.accesorios.techo_LZX958} onChange={v => setSC1000({ ...sc1000, accesorios: { ...sc1000.accesorios, techo_LZX958: v } })} />
        </div>
        <div className="text-sm text-gray-600">Servicios</div>
        <div className="grid md:grid-cols-2 gap-3">
          <Toggle label="Commissioning (S-XCOMM-SC1000)" checked={sc1000.servicios.commissioning} onChange={v => setSC1000({ ...sc1000, servicios: { ...sc1000.servicios, commissioning: v } })} />
          <Toggle label="Warranty PLUS (S-WPSP1-SC1000)" checked={sc1000.servicios.warranty} onChange={v => setSC1000({ ...sc1000, servicios: { ...sc1000.servicios, warranty: v } })} />
          <Toggle label="Field Plus (S-FIEP1-SC1000)" checked={sc1000.servicios.fieldPlus} onChange={v => setSC1000({ ...sc1000, servicios: { ...sc1000.servicios, fieldPlus: v } })} />
          <Toggle label="Premium Plus (S-PREP1-SC1000)" checked={sc1000.servicios.premiumPlus} onChange={v => setSC1000({ ...sc1000, servicios: { ...sc1000.servicios, premiumPlus: v } })} />
          <Toggle label="Central Service (S-CENP1-SC1000)" checked={sc1000.servicios.central} onChange={v => setSC1000({ ...sc1000, servicios: { ...sc1000.servicios, central: v } })} />
        </div>
      </Card>
    );
  };

  // ——————————————————————————————————
  // RESUMEN / BOM
  // ——————————————————————————————————

  const resumenSensores = useMemo(() => {
    return sensores.map((s) => {
      if (s.tipo === "TURBIDEZ") {
        const t = turbidezMap[s.id];
        if (!t) return { sensor: s.nombre, familia: "—", pn: "—", extras: [] as string[] };
        if (t.familia === "ULTRATURB") {
          const pn = buildPN_ULTRATURB(t.cableIntegral);
          const extras: string[] = [];
          if (t.accesorios.bubbleTrap4668000) extras.push("4668000");
          if (t.accesorios.soporteLZV488) extras.push("LZV488");
          if (t.consumibles.cvm06) extras.push("LZV414.00.00000");
          if (t.consumibles.cvm15) extras.push("LZV414.00.10000");
          if (t.consumibles.cvm6) extras.push("LZV414.00.20000");
          if (t.consumibles.cvm15NTU) extras.push("LZV414.00.30000");
          if (t.consumibles.cvm25) extras.push("LZV414.00.40000");
          if (t.consumibles.wiperLZV275) extras.push("LZV275");
          if (t.consumibles.kitLZP816) extras.push("LZP816");
          if (t.consumibles.desecanteLZX303) extras.push("LZX303");
          if (t.consumibles.desecanteLZX304) extras.push("LZX304");
          return { sensor: s.nombre, familia: "ULTRATURB", pn, extras };
        }
        if (t.familia === "SS7") {
          const pn = PN_SS7;
          const extras: string[] = [];
          if (t.cables.ext5796000_7_7m) extras.push("5796000");
          if (t.cables.ext1m_6122400) extras.push("6122400");
          if (t.cables.ext5m_LZX848) extras.push("LZX848");
          if (t.cables.ext10m_LZX849) extras.push("LZX849");
          if (t.accesorios.bubbleTrap4668000) extras.push("4668000");
          if (t.accesorios.formazin246149) extras.push("246149");
          if (t.accesorios.flowmeter4028400) extras.push("4028400");
          if (t.accesorios.lamp4503400) extras.push("4503400");
          if (t.accesorios.piping4669100) extras.push("4669100");
          if (t.accesorios.kitStd2351300) extras.push("2351300");
          return { sensor: s.nombre, familia: "SS7", pn, extras };
        }
        if (t.familia === "TU5") {
          const pn = buildPN_TU5(t.instrumentP1, t.diagP2, t.modeloP3, t.regulacionP4, t.marcaP5);
          const extras: string[] = [];
          if (t.accesorios.btLZY828) extras.push("LZY828.99.00002");
          if (t.accesorios.kitLQV160) extras.push("LQV160.99.00002");
          if (t.accesorios.tapaLZY904) extras.push("LZY904.98.00002");
          if (t.estandares.stRFID_LZY835) extras.push("LZY835");
          if (t.estandares.stNoRFID_LZY898) extras.push("LZY898");
          if (t.estandares.desecanteLZY876) extras.push("LZY876");
          if (t.estandares.tuberiaLZY911) extras.push("LZY911");
          if (t.cables.c1m_6122400) extras.push("6122400");
          if (t.cables.c5m_LZX848) extras.push("LZX848");
          if (t.cables.c10m_LZX849) extras.push("LZX849");
          if (t.cables.c15m_LZX850) extras.push("LZX850");
          if (t.cables.c20m_LZX851) extras.push("LZX851");
          if (t.cables.c30m_LZX852) extras.push("LZX852");
          if (t.cables.c50m_LZX853) extras.push("LZX853");
          return { sensor: s.nombre, familia: "TU5", pn, extras };
        }
        if (t.familia === "SOLITAX") {
          const pn = buildPN_SOLITAX(t.carcasaP1, t.limpiezaP2, t.modeloP3);
          const extras: string[] = [];
          if (t.montaje.rim10_LZY714_53120) extras.push("LZY714.99.53120");
          if (t.montaje.rim24_LZY714_52120) extras.push("LZY714.99.52120");
          if (t.montaje.extTubo1m_LZY714_00030) extras.push("LZY714.99.00030");
          if (t.cables.c5m_LZX848) extras.push("LZX848");
          if (t.cables.c10m_LZX849) extras.push("LZX849");
          if (t.cables.c20m_LZX851) extras.push("LZX851");
          if (t.cables.c50m_LZX853) extras.push("LZX853");
          if (t.consumibles.wiperStd_LZX050) extras.push("LZX050");
          if (t.consumibles.wiperViton_LZX578) extras.push("LZX578");
          if (t.calibracion.formazin_LCW813) extras.push("LCW813");
          if (t.calibracion.cilindro_5737600) extras.push("5737600");
          return { sensor: s.nombre, familia: "SOLITAX", pn, extras };
        }
        return { sensor: s.nombre, familia: "—", pn: "—", extras: [] };
      }
      // CLORO
      const c = cloroMap[s.id];
      if (!c) return { sensor: s.nombre, familia: "—", pn: "—", extras: [] as string[] };
      if (c.tecnologia === "CL10") {
        const pn = buildPN_CL10(c.p1, c.p2);
        const extras: string[] = [];
        if (c.accesorios.acidLZY051) extras.push("LZY051");
        if (c.accesorios.regulador9159900) extras.push("9159900");
        if (c.accesorios.buffer401_2283449) extras.push("2283449");
        if (c.accesorios.buffer700_2283549) extras.push("2283549");
        if (c.accesorios.buffer1001_2283649) extras.push("2283649");
        if (c.consumibles.clf_gel9160600) extras.push("9160600");
        if (c.consumibles.clf_mem8633100) extras.push("8633100");
        if (c.consumibles.clt_mem9180900) extras.push("9180900");
        if (c.consumibles.clt_gel9181400) extras.push("9181400");
        if (c.consumibles.phd_puente_SB_R1SV) extras.push("SB-R1SV");
        if (c.consumibles.phd_equitrans_25M1A1025_115) extras.push("25M1A1025-115");
        if (c.cables.c5_LZX848) extras.push("LZX848");
        if (c.cables.c10_LZX849) extras.push("LZX849");
        if (c.cables.c15_LZX850) extras.push("LZX850");
        if (c.cables.c20_LZX851) extras.push("LZX851");
        if (c.cables.c30_LZX852) extras.push("LZX852");
        if (c.cables.c50_LZX853) extras.push("LZX853");
        return { sensor: s.nombre, familia: "CL10", pn, extras };
      }
      // CL17 / ULR
      const extras: string[] = [];
      if (c.reactivos.libre2556900) extras.push("2556900");
      if (c.reactivos.total2557000) extras.push("2557000");
      if (c.reactivos.ulr9791100) extras.push("9791100");
      if (c.accesorios.tubos8560400) extras.push("8560400");
      if (c.accesorios.limpiezaCelda8573100) extras.push("8573100");
      if (c.accesorios.verificacion8568200) extras.push("8568200");
      if (c.cables.c1_6122400) extras.push("6122400");
      if (c.cables.c7_7_5796000) extras.push("5796000");
      if (c.cables.c15_5796100) extras.push("5796100");
      return { sensor: s.nombre, familia: c.tecnologia === "CL17_ULR" ? "CL17 ULR" : "CL17", pn: c.pnBase, extras };
    });
  }, [sensores, turbidezMap, cloroMap]);

  // PN de controladores según estrategia
  const resumenControladores = useMemo(() => {
    if (estrategiaControlador === "SC4500") {
      const pn = buildPN_SC4500({ ...sc4500, redP3: suggestP3_SC4500() });
      return [{ modelo: "SC4500", pn }];
    }
    if (estrategiaControlador === "SC1000") {
      return [
        { modelo: "SC1000 – Display", pn: buildPN_SC1000_Display(sc1000.display.gsm, sc1000.display.modbusTCP) },
        { modelo: "SC1000 – Probe", pn: buildPN_SC1000_Probe(sc1000.probe.p1, sc1000.probe.p2, sc1000.probe.p3, sc1000.probe.p4) },
      ];
    }
    // MULTI_SC4500
    const qty = Math.max(1, Math.ceil(totalSensores / 2));
    const pn = buildPN_SC4500({ ...sc4500, redP3: suggestP3_SC4500() });
    return new Array(qty).fill(0).map((_, i) => ({ modelo: `SC4500 (${i + 1}/${qty})`, pn }));
  }, [estrategiaControlador, sc4500, sc1000, totalSensores]);

  const capacidadOkMsg = controladorOK
    ? "Capacidad del controlador OK."
    : "Atención: la capacidad del controlador NO alcanza los sensores configurados.";

  // ——————————————————————————————————
  // RENDER PRINCIPAL
  // ——————————————————————————————————

  return (
    <div className="p-6 md:p-10 bg-gray-50 min-h-screen">
      <div className="max-w-6xl mx-auto space-y-6">
        <header className="flex items-center justify-between">
          <h1 className="text-2xl md:text-3xl font-bold">Configurador Digital Hach – Controlador + Turbidez + Cloro</h1>
          <div className="text-xs text-gray-500 text-right">
            Operando solo con la información de este chat. <br />
            La app traduce tus respuestas a P/N y BOM.
          </div>
        </header>

        {/* Paso 0: agregar sensores */}
        {step === 0 && (
          <>
            <Card title="¿Qué quieres configurar hoy?">
              <div className="grid md:grid-cols-2 gap-3">
                <button className="px-4 py-3 rounded-xl bg-white border hover:bg-gray-50" onClick={() => addSensor("TURBIDEZ")}>Añadir sensor de TURBIDEZ</button>
                <button className="px-4 py-3 rounded-xl bg-white border hover:bg-gray-50" onClick={() => addSensor("CLORO")}>Añadir analizador de CLORO</button>
              </div>
              <div className="text-sm text-gray-600">Consejo: agrega todos los puntos que quieras medir. Te recomendaré el controlador adecuado automáticamente.</div>
            </Card>

            {sensores.length > 0 && (
              <Card title="Sensores a configurar">
                <div className="space-y-2">
                  {sensores.map(s => (
                    <div key={s.id} className="flex items-center justify-between p-3 rounded-xl bg-white border">
                      <div>
                        <div className="font-medium">{s.nombre}</div>
                        <div className="text-sm text-gray-500">{s.tipo}</div>
                      </div>
                      <button className="text-red-600" onClick={() => removeSensor(s.id)}>Quitar</button>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {totalSensores >= 3 && (
              <Card title="¿Cómo prefieres gestionar las señales?">
                <RadioRow
                  label="Preferencia de arquitectura"
                  value={centralizar === null ? "" : centralizar ? "SI" : "NO"}
                  onChange={v => setCentralizar(v === "SI")}
                  options={[
                    { value: "SI", label: "Centralizar en un único controlador (SC1000)" },
                    { value: "NO", label: "Usar múltiples controladores (SC4500)" },
                  ]}
                />
              </Card>
            )}

            <CommsPicker />

            <div className="flex gap-3">
              <button className="px-4 py-2 rounded-xl bg-black text-white" onClick={() => {
                if (sensores.length === 0) return toast("Añade al menos un sensor para continuar.");
                setStep(1);
              }}>Continuar</button>
            </div>
          </>
        )}

        {/* Paso 1: configurar cada sensor, uno a uno */}
        {step === 1 && (
          <>
            {sensores.map(s => (
              <div key={s.id}>
                {s.tipo === "TURBIDEZ" ? <TurbidezWizard sensor={s} /> : <CloroWizard sensor={s} />}
              </div>
            ))}
            <div className="flex items-center justify-between">
              <button className="px-4 py-2 rounded-xl border" onClick={() => setStep(0)}>⬅ Volver</button>
              <button className="px-4 py-2 rounded-xl bg-black text-white" onClick={() => setStep(2)}>Continuar</button>
            </div>
          </>
        )}

        {/* Paso 2: controlador(es) según conteo y preferencia */}
        {step === 2 && (
          <>
            {estrategiaControlador === "SC4500" && <SC4500Block />}
            {estrategiaControlador === "SC1000" && <SC1000Block />}
            {estrategiaControlador === "MULTI_SC4500" && (
              <>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800">
                  Se requieren múltiples SC4500. Cantidad estimada: <b>{Math.ceil(totalSensores / 2)}</b> (capacidad 2 sensores por unidad).
                </div>
                <SC4500Block />
              </>
            )}
            <div className={`p-3 rounded-xl ${controladorOK ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-rose-50 text-rose-800 border border-rose-200"}`}>{capacidadOkMsg}</div>
            <div className="flex items-center justify-between">
              <button className="px-4 py-2 rounded-xl border" onClick={() => setStep(1)}>⬅ Volver</button>
              <button className="px-4 py-2 rounded-xl bg-black text-white" onClick={() => setStep(3)}>Ver resumen</button>
            </div>
          </>
        )}

        {/* Paso 3: RESUMEN final / BOM */}
        {step === 3 && (
          <>
            <Card title="Resumen del sistema final (BOM)">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left border-b">
                      <th className="py-2">Componente</th>
                      <th className="py-2">Modelo/Detalle</th>
                      <th className="py-2">P/N</th>
                      <th className="py-2">Accesorios / Consumibles (P/N)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* Controladores */}
                    {resumenControladores.map((c, i) => (
                      <tr key={`ctrl-${i}`} className="border-b">
                        <td className="py-2">Controlador</td>
                        <td className="py-2">{c.modelo}</td>
                        <td className="py-2 font-mono">{c.pn}</td>
                        <td className="py-2">—</td>
                      </tr>
                    ))}

                    {/* Sensores */}
                    {resumenSensores.map((r, i) => (
                      <tr key={`sens-${i}`} className="border-b">
                        <td className="py-2">{r.sensor}</td>
                        <td className="py-2">{r.familia}</td>
                        <td className="py-2 font-mono">{r.pn}</td>
                        <td className="py-2">{r.extras.length ? r.extras.join(", ") : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
            <div className="text-xs text-gray-500">
              Notas: (1) Validamos que el # de sensores ≤ capacidad del controlador. (2) Para TU5 con limpieza/flow, recuerda la limitación de 1.5 m de cable. (3) En CL10, se declara la suposición de prefijo X=A/B según componente del cloro.
            </div>
            <div className="flex items-center justify-between">
              <button className="px-4 py-2 rounded-xl border" onClick={() => setStep(2)}>⬅ Ajustar controlador</button>
              <button className="px-4 py-2 rounded-xl border" onClick={() => setStep(1)}>Editar sensores</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
