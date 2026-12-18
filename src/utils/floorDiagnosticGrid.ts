import type { TechnicalReportCriterion, TechnicalWorkReport } from '../types.ts';

export const DIAGNOSTIC_CELL_SIZE_M = 0.5;

// Cell bitmask flags (stored in Uint16Array for zero-GC real-time tracking)
export const CELL_DEGREASED = 1 << 0;
export const CELL_VACUUMED = 1 << 1;
export const CELL_PRIMED = 1 << 2;
export const CELL_EPOXY_POURED = 1 << 3;
export const CELL_EPOXY_SPREAD_RODO = 1 << 4;
export const CELL_ROLLER_PASSED = 1 << 5;
export const CELL_ERR_UNCLEAN_SUBSTRATE = 1 << 6;
export const CELL_ERR_NO_PRIMER = 1 << 7;
export const CELL_ERR_WINDOW_OPEN = 1 << 8;
export const CELL_ERR_RATIO_OFF = 1 << 9;
export const CELL_ERR_POT_LIFE_EXPIRED = 1 << 10;

export interface FloorBoundsXZ {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface EpoxyApplicationParams {
  wx: number;
  wz: number;
  radiusM: number;
  isRodoSpread: boolean;
  dragAngleRad?: number;
  isWindowOpen: boolean;
  isDoorOpen?: boolean;
  isRatio2to1Accurate: boolean;
  usedDoublePotting: boolean;
  isPotLifeExpired: boolean;
  isGlobalFloorClean?: boolean;
  isGlobalDegreased?: boolean;
  isGlobalPrimed?: boolean;
}

export interface EpoxyCellDefectEvent {
  col: number;
  row: number;
  wx: number;
  wz: number;
  u: number;
  v: number;
  hasFisheye: boolean;
  hasMicrobubbles: boolean;
  hasPotLifeDrag: boolean;
  hasWindowDust: boolean;
  dragAngleRad: number;
}

export interface TechnicalReportContext {
  areaM2: number;
  environmentName: string;
  isFloorClean: boolean;
  isPrimerApplied: boolean;
  isResinSpread: boolean;
  isBubblesPopped: boolean;
  ratio2to1Accurate: boolean;
  usedDoublePotting: boolean;
  potLifeRemainingSec: number;
  isWindowOpenNow: boolean;
  isDoorOpenNow: boolean;
  squeegeeSpreadPct: number;
  rollerBubblesPct: number;
  degreaserRemainingFoamPct?: number;
  ceramicMoisturePct?: number;
  missingSafetyGlasses?: boolean;
  missingKneePads?: boolean;
  missingSpikedShoes?: boolean;
  heatGunOverheat?: boolean;
  blowerStationarySec?: number;
  blowerThermalScore?: number;
  isFloorSanded?: boolean;
  isRoomMeasured?: boolean;
  isFloorLeveled?: boolean;
  skippedCurtainRetract?: boolean;
  skippedSpiritLevelDiagnostic?: boolean;
  skippedPerimeterMasking?: boolean;
  mixerHygieneStatus?: 'cleaned' | 'skipped' | 'not_applicable';
  substrateType?: string;
  ceramicGroutPuttyPct?: number;
  realismMode?: 'guided' | 'real_job';
}

export interface FloorDiagnosticStats {
  totalCells: number;
  degreasedCells: number;
  vacuumedCells: number;
  primedCells: number;
  epoxyCells: number;
  rodoSpreadCells: number;
  rollerPassedCells: number;
  fisheyeDefectCells: number;
  noPrimerDefectCells: number;
  windowDustDefectCells: number;
  ratioDefectCells: number;
  potLifeDefectCells: number;
  microbubbleDefectCells: number;
}

/**
 * Computes physical/visual rodo spread fluidity multiplier based on Pot Life state.
 * - Fresh resin (>90s left): 1.0 (smooth self-leveling flow)
 * - Thickening resin (1..90s left): ramps down smoothly to 0.65
 * - Expired Pot Life (<=0s): 0.34 (heavy gelled/sticky drag resistance)
 */
export function getPotLifeSpreadDragFactor(
  isPotLifeExpired: boolean,
  potLifeRemainingSec: number
): number {
  if (isPotLifeExpired || potLifeRemainingSec <= 0) {
    return 0.34;
  }
  if (potLifeRemainingSec < 90) {
    const t = Math.max(0, Math.min(1, potLifeRemainingSec / 90));
    return 0.65 + t * 0.35;
  }
  return 1.0;
}

/**
 * Lightweight 0.5m × 0.5m logical diagnostic grid covering the full usable floor area (e.g., 45 m²).
 * Uses flat TypedArrays for zero per-frame allocations and deterministic spatial defect evaluation.
 */
export class FloorDiagnosticGrid {
  public cols: number = 14;
  public rows: number = 12;
  public bounds: FloorBoundsXZ = { minX: -3.75, maxX: 3.75, minZ: -3.0, maxZ: 3.0 };
  public areaM2: number = 45;
  public flags: Uint16Array;
  public dragAngles: Float32Array;
  public dustExposureAccumSec: number = 0;
  public totalResinDustExposureSec: number = 0;
  public totalPrepDustExposureSec: number = 0;

  constructor(bounds?: FloorBoundsXZ, areaM2: number = 45) {
    this.flags = new Uint16Array(this.cols * this.rows);
    this.dragAngles = new Float32Array(this.cols * this.rows);
    if (bounds) {
      this.configureBounds(bounds, areaM2);
    }
  }

  public configureBounds(bounds: FloorBoundsXZ, areaM2: number): void {
    const spanW = Math.max(1.0, bounds.maxX - bounds.minX);
    const spanD = Math.max(1.0, bounds.maxZ - bounds.minZ);
    this.bounds = {
      minX: bounds.minX,
      maxX: bounds.maxX,
      minZ: bounds.minZ,
      maxZ: bounds.maxZ,
    };
    this.areaM2 = Math.max(1, areaM2);
    this.cols = Math.max(2, Math.min(36, Math.round(spanW / DIAGNOSTIC_CELL_SIZE_M)));
    this.rows = Math.max(2, Math.min(36, Math.round(spanD / DIAGNOSTIC_CELL_SIZE_M)));
    const total = this.cols * this.rows;
    if (this.flags.length !== total) {
      this.flags = new Uint16Array(total);
      this.dragAngles = new Float32Array(total);
    } else {
      this.flags.fill(0);
      this.dragAngles.fill(0);
    }
    this.dustExposureAccumSec = 0;
    this.totalResinDustExposureSec = 0;
    this.totalPrepDustExposureSec = 0;
  }

  public reset(): void {
    this.flags.fill(0);
    this.dragAngles.fill(0);
    this.dustExposureAccumSec = 0;
    this.totalResinDustExposureSec = 0;
    this.totalPrepDustExposureSec = 0;
  }

  public getCellCenterWorld(col: number, row: number): { wx: number; wz: number; u: number; v: number } {
    const u = (col + 0.5) / this.cols;
    const v = (row + 0.5) / this.rows;
    return {
      wx: this.bounds.minX + u * (this.bounds.maxX - this.bounds.minX),
      wz: this.bounds.minZ + v * (this.bounds.maxZ - this.bounds.minZ),
      u,
      v,
    };
  }

  private forEachCellInRadius(
    wx: number,
    wz: number,
    radiusM: number,
    fn: (idx: number, col: number, row: number, cx: number, cz: number) => void
  ): void {
    const spanW = Math.max(0.5, this.bounds.maxX - this.bounds.minX);
    const spanD = Math.max(0.5, this.bounds.maxZ - this.bounds.minZ);
    const cellW = spanW / this.cols;
    const cellD = spanD / this.rows;
    const r = Math.max(radiusM, Math.min(cellW, cellD) * 0.55);
    const rSq = r * r;

    const minCol = Math.max(0, Math.floor(((wx - r - this.bounds.minX) / spanW) * this.cols));
    const maxCol = Math.min(this.cols - 1, Math.floor(((wx + r - this.bounds.minX) / spanW) * this.cols));
    const minRow = Math.max(0, Math.floor(((wz - r - this.bounds.minZ) / spanD) * this.rows));
    const maxRow = Math.min(this.rows - 1, Math.floor(((wz + r - this.bounds.minZ) / spanD) * this.rows));

    for (let row = minRow; row <= maxRow; row++) {
      const cz = this.bounds.minZ + ((row + 0.5) / this.rows) * spanD;
      const dz = cz - wz;
      for (let col = minCol; col <= maxCol; col++) {
        const cx = this.bounds.minX + ((col + 0.5) / this.cols) * spanW;
        const dx = cx - wx;
        if (dx * dx + dz * dz <= rSq) {
          fn(row * this.cols + col, col, row, cx, cz);
        }
      }
    }
  }

  public markDegreasedOrWashedAtWorld(wx: number, wz: number, radiusM: number): number {
    let changed = 0;
    this.forEachCellInRadius(wx, wz, radiusM, (idx) => {
      if ((this.flags[idx] & CELL_DEGREASED) === 0) {
        this.flags[idx] |= CELL_DEGREASED;
        changed += 1;
      }
    });
    return changed;
  }

  public markVacuumedAtWorld(wx: number, wz: number, radiusM: number): number {
    let changed = 0;
    this.forEachCellInRadius(wx, wz, radiusM, (idx) => {
      if ((this.flags[idx] & CELL_VACUUMED) === 0) {
        this.flags[idx] |= CELL_VACUUMED;
        changed += 1;
      }
    });
    return changed;
  }

  public markVacuumedAtUV(u: number, v: number, radiusM: number = 0.55): number {
    const clampedU = Math.max(0, Math.min(1, u));
    const clampedV = Math.max(0, Math.min(1, v));
    const wx = this.bounds.minX + clampedU * (this.bounds.maxX - this.bounds.minX);
    // Floor PlaneGeometry UV.y = 1 at minZ or maxZ; map symmetrically to match floor UV space
    const wz = this.bounds.minZ + (1 - clampedV) * (this.bounds.maxZ - this.bounds.minZ);
    return this.markVacuumedAtWorld(wx, wz, radiusM);
  }

  public markPrimedAtWorld(wx: number, wz: number, radiusM: number): number {
    let changed = 0;
    this.forEachCellInRadius(wx, wz, radiusM, (idx) => {
      if ((this.flags[idx] & CELL_PRIMED) === 0) {
        this.flags[idx] |= CELL_PRIMED;
        changed += 1;
      }
    });
    return changed;
  }

  public markAllDegreasedAndVacuumed(): void {
    const mask = CELL_DEGREASED | CELL_VACUUMED;
    for (let i = 0; i < this.flags.length; i++) {
      this.flags[i] |= mask;
    }
  }

  public markAllPrimed(): void {
    for (let i = 0; i < this.flags.length; i++) {
      this.flags[i] |= CELL_PRIMED;
    }
  }

  /**
   * Records epoxy pour or rodo spread over the spatial cells in radius and evaluates
   * real cell-level technical defects (unclean substrate fisheyes, missing primer,
   * open-window dust, wrong 2:1 ratio / no double potting, expired Pot Life drag marks).
   */
  public recordEpoxyApplicationAtWorld(params: EpoxyApplicationParams): EpoxyCellDefectEvent[] {
    const events: EpoxyCellDefectEvent[] = [];
    const spanW = Math.max(0.5, this.bounds.maxX - this.bounds.minX);
    const spanD = Math.max(0.5, this.bounds.maxZ - this.bounds.minZ);
    const angle = params.dragAngleRad ?? 0;

    this.forEachCellInRadius(params.wx, params.wz, params.radiusM, (idx, col, row, cx, cz) => {
      const prev = this.flags[idx];
      let next = prev | CELL_EPOXY_POURED;
      if (params.isRodoSpread) {
        next |= CELL_EPOXY_SPREAD_RODO;
      }

      const cellWasClean =
        Boolean(prev & CELL_VACUUMED) ||
        Boolean(params.isGlobalFloorClean && (Boolean(prev & CELL_DEGREASED) || params.isGlobalDegreased !== false));
      const cellWasDegreased = Boolean(prev & CELL_DEGREASED) || Boolean(params.isGlobalDegreased);
      if (!cellWasClean || !cellWasDegreased) {
        next |= CELL_ERR_UNCLEAN_SUBSTRATE;
      }

      const cellWasPrimed = Boolean(prev & CELL_PRIMED) || Boolean(params.isGlobalPrimed);
      if (!cellWasPrimed) {
        next |= CELL_ERR_NO_PRIMER;
      }

      if (params.isWindowOpen || params.isDoorOpen) {
        next |= CELL_ERR_WINDOW_OPEN;
      }

      if (!params.isRatio2to1Accurate || !params.usedDoublePotting) {
        next |= CELL_ERR_RATIO_OFF;
      }

      if (params.isPotLifeExpired) {
        next |= CELL_ERR_POT_LIFE_EXPIRED;
        this.dragAngles[idx] = angle;
      }

      this.flags[idx] = next;

      // Emit redraw event when cell newly receives epoxy or newly acquires any visual defect
      const visualMask =
        CELL_EPOXY_POURED |
        CELL_EPOXY_SPREAD_RODO |
        CELL_ERR_UNCLEAN_SUBSTRATE |
        CELL_ERR_WINDOW_OPEN |
        CELL_ERR_POT_LIFE_EXPIRED;
      if ((prev & visualMask) !== (next & visualMask)) {
        events.push({
          col,
          row,
          wx: cx,
          wz: cz,
          u: (cx - this.bounds.minX) / spanW,
          v: (cz - this.bounds.minZ) / spanD,
          hasFisheye: Boolean(next & CELL_ERR_UNCLEAN_SUBSTRATE),
          hasMicrobubbles: Boolean(next & CELL_EPOXY_SPREAD_RODO) && !Boolean(next & CELL_ROLLER_PASSED),
          hasPotLifeDrag: Boolean(next & CELL_ERR_POT_LIFE_EXPIRED),
          hasWindowDust: Boolean(next & CELL_ERR_WINDOW_OPEN),
          dragAngleRad: this.dragAngles[idx],
        });
      }
    });

    return events;
  }

  /**
   * Marks spiked roller pass over cells within radius, clearing microbubble defects
   * on epoxy-covered regions.
   */
  public markRollerPassedAtWorld(wx: number, wz: number, radiusM: number): number {
    let cleared = 0;
    this.forEachCellInRadius(wx, wz, radiusM, (idx) => {
      if ((this.flags[idx] & CELL_EPOXY_POURED) !== 0 && (this.flags[idx] & CELL_ROLLER_PASSED) === 0) {
        this.flags[idx] |= CELL_ROLLER_PASSED;
        cleared += 1;
      }
    });
    return cleared;
  }

  /**
   * When the window remains open over fresh uncured epoxy, progressively settles airborne dust
   * onto exposed resin cells.
   */
  public stepOpenWindowDustExposure(dtSec: number, isWindowOpen: boolean): number {
    if (!isWindowOpen || dtSec <= 0) return 0;
    this.totalResinDustExposureSec += dtSec;
    this.dustExposureAccumSec += dtSec;
    if (this.dustExposureAccumSec < 0.75) return 0;
    this.dustExposureAccumSec = 0;

    let newlyContaminated = 0;
    const total = this.flags.length;
    for (let i = 0; i < total; i++) {
      const f = this.flags[i];
      if ((f & CELL_EPOXY_POURED) !== 0 && (f & CELL_ERR_WINDOW_OPEN) === 0) {
        this.flags[i] = f | CELL_ERR_WINDOW_OPEN;
        newlyContaminated += 1;
        if (newlyContaminated >= 10) break;
      }
    }
    return newlyContaminated;
  }

  /**
   * Tracks airborne dust entering through an open window during sanding/cleaning/primer prep stages.
   */
  public stepPrepWindowDustExposure(dtSec: number, isWindowOpen: boolean): void {
    if (!isWindowOpen || dtSec <= 0) return;
    this.totalPrepDustExposureSec = Math.min(120, this.totalPrepDustExposureSec + dtSec);
  }

  public getOpenWindowExposureSummary(): {
    totalExposureSec: number;
    resinExposureSec: number;
    prepExposureSec: number;
    contaminationPct: number;
  } {
    const s = this.getStats();
    const cellDustPct =
      s.epoxyCells > 0 ? Math.round((s.windowDustDefectCells / s.epoxyCells) * 100) : 0;
    const resinTimePct = Math.min(100, Math.round(this.totalResinDustExposureSec * 3.8));
    const prepTimePct = Math.min(45, Math.round(this.totalPrepDustExposureSec * 1.4));
    const contaminationPct = Math.min(
      100,
      Math.max(cellDustPct, resinTimePct, prepTimePct)
    );
    return {
      totalExposureSec: Number(
        (this.totalResinDustExposureSec + this.totalPrepDustExposureSec).toFixed(1)
      ),
      resinExposureSec: Number(this.totalResinDustExposureSec.toFixed(1)),
      prepExposureSec: Number(this.totalPrepDustExposureSec.toFixed(1)),
      contaminationPct,
    };
  }

  public getStats(): FloorDiagnosticStats {
    const totalCells = this.flags.length;
    let degreasedCells = 0;
    let vacuumedCells = 0;
    let primedCells = 0;
    let epoxyCells = 0;
    let rodoSpreadCells = 0;
    let rollerPassedCells = 0;
    let fisheyeDefectCells = 0;
    let noPrimerDefectCells = 0;
    let windowDustDefectCells = 0;
    let ratioDefectCells = 0;
    let potLifeDefectCells = 0;
    let microbubbleDefectCells = 0;

    for (let i = 0; i < totalCells; i++) {
      const f = this.flags[i];
      if (f & CELL_DEGREASED) degreasedCells++;
      if (f & CELL_VACUUMED) vacuumedCells++;
      if (f & CELL_PRIMED) primedCells++;
      if (f & CELL_EPOXY_POURED) {
        epoxyCells++;
        if (f & CELL_EPOXY_SPREAD_RODO) rodoSpreadCells++;
        if (f & CELL_ROLLER_PASSED) rollerPassedCells++;
        else microbubbleDefectCells++;
        if (f & CELL_ERR_UNCLEAN_SUBSTRATE) fisheyeDefectCells++;
        if (f & CELL_ERR_NO_PRIMER) noPrimerDefectCells++;
        if (f & CELL_ERR_WINDOW_OPEN) windowDustDefectCells++;
        if (f & CELL_ERR_RATIO_OFF) ratioDefectCells++;
        if (f & CELL_ERR_POT_LIFE_EXPIRED) potLifeDefectCells++;
      }
    }

    return {
      totalCells,
      degreasedCells,
      vacuumedCells,
      primedCells,
      epoxyCells,
      rodoSpreadCells,
      rollerPassedCells,
      fisheyeDefectCells,
      noPrimerDefectCells,
      windowDustDefectCells,
      ratioDefectCells,
      potLifeDefectCells,
      microbubbleDefectCells,
    };
  }

  /**
   * Generates an objective Technical Work Report (Laudo Técnico da Obra) scored 0–100%
   * across 5 real engineering criteria with concrete strengths and quantified defects.
   */
  public computeTechnicalReport(ctx: TechnicalReportContext): TechnicalWorkReport {
    const s = this.getStats();
    const total = Math.max(1, s.totalCells);
    const hasEpoxy = s.epoxyCells > 0 || ctx.squeegeeSpreadPct > 0 || ctx.isResinSpread;
    const epoxyDenom = Math.max(1, s.epoxyCells);

    // Effective coverage percentage (blends exact spatial grid cells with active batch spread progress)
    const gridEpoxyPct = Math.round((s.epoxyCells / total) * 100);
    const coveragePct = ctx.isResinSpread
      ? 100
      : Math.max(gridEpoxyPct, Math.min(100, Math.round(ctx.squeegeeSpreadPct)));

    // Exact defect percentages across applied resin floor
    const fisheyePct = s.epoxyCells > 0
      ? Math.round((s.fisheyeDefectCells / epoxyDenom) * 100)
      : (!ctx.isFloorClean && hasEpoxy ? 100 : 0);
    const noPrimerPct = s.epoxyCells > 0
      ? Math.round((s.noPrimerDefectCells / epoxyDenom) * 100)
      : (!ctx.isPrimerApplied && hasEpoxy ? 100 : 0);
    const exposureSummary = this.getOpenWindowExposureSummary();
    const rawCellWindowDustPct = s.epoxyCells > 0
      ? Math.round((s.windowDustDefectCells / epoxyDenom) * 100)
      : (ctx.isWindowOpenNow && hasEpoxy ? 100 : 0);
    const windowDustPct = Math.min(
      100,
      Math.max(rawCellWindowDustPct, exposureSummary.contaminationPct)
    );
    const potLifeDefectPct = s.epoxyCells > 0
      ? Math.round((s.potLifeDefectCells / epoxyDenom) * 100)
      : (ctx.potLifeRemainingSec <= 0 && hasEpoxy ? 100 : 0);
    const ratioDefectPct = s.epoxyCells > 0
      ? Math.round((s.ratioDefectCells / epoxyDenom) * 100)
      : ((!ctx.ratio2to1Accurate || !ctx.usedDoublePotting) && hasEpoxy ? 100 : 0);
    const microbubblePct = ctx.isBubblesPopped
      ? 0
      : s.epoxyCells > 0
        ? Math.round((s.microbubbleDefectCells / epoxyDenom) * 100)
        : hasEpoxy
          ? Math.max(0, 100 - Math.round(ctx.rollerBubblesPct))
          : 0;

    // 1. Preparo de Substrato (25%)
    const cleanFraction = ctx.isFloorClean
      ? 1
      : Math.max(s.vacuumedCells / total, s.degreasedCells / total * 0.7);
    const primerFraction = ctx.isPrimerApplied ? 1 : s.primedCells / total;
    const moisturePenalty = (ctx.ceramicMoisturePct ?? 0) > 0 ? 18 : 0;
    const foamPenalty = (ctx.degreaserRemainingFoamPct ?? 0) >= 3 ? 12 : 0;
    const hasCeramicPuttyMetric =
      ctx.substrateType === 'ceramic' && typeof ctx.ceramicGroutPuttyPct === 'number';
    const ceramicPuttyPct = hasCeramicPuttyMetric
      ? Math.max(0, Math.min(100, ctx.ceramicGroutPuttyPct as number))
      : 100;
    const groutPuttyPenalty =
      hasCeramicPuttyMetric && ctx.realismMode === 'real_job' && ceramicPuttyPct < 90
        ? Math.round(((90 - Math.max(0, Math.min(90, ceramicPuttyPct))) / 90) * 6)
        : 0;
    const prepScore = Math.max(
      0,
      Math.min(
        100,
        Math.round(
          cleanFraction * 55 +
            primerFraction * 45 -
            fisheyePct * 0.45 -
            noPrimerPct * 0.25 -
            moisturePenalty -
            foamPenalty -
            groutPuttyPenalty
        )
      )
    );

    // 2. Controle Ambiental (15%)
    let envScore = 100;
    if (windowDustPct > 0) {
      envScore = Math.max(15, Math.round(100 - windowDustPct * 0.85));
    } else if (ctx.isWindowOpenNow && hasEpoxy) {
      envScore = 45;
    } else if (ctx.isDoorOpenNow && hasEpoxy) {
      envScore = 78;
    }

    // 3. Catálise e Mistura (20%)
    let mixScore = 100;
    if (!hasEpoxy && !ctx.usedDoublePotting) {
      mixScore = 0;
    } else {
      if (!ctx.ratio2to1Accurate) mixScore -= 55;
      if (!ctx.usedDoublePotting) mixScore -= 30;
      if (ratioDefectPct > 0 && ctx.ratio2to1Accurate && ctx.usedDoublePotting) {
        mixScore -= Math.round(ratioDefectPct * 0.25);
      }
      mixScore = Math.max(0, Math.min(100, mixScore));
    }
    if (ctx.mixerHygieneStatus === 'skipped') {
      mixScore = Math.max(0, mixScore - 12);
    }

    // 4. Gestão de Pot Life (15%)
    let potLifeScore = 100;
    if (!hasEpoxy) {
      potLifeScore = ctx.potLifeRemainingSec <= 0 ? 25 : 100;
    } else if (potLifeDefectPct > 0) {
      potLifeScore = Math.max(10, Math.round(100 - potLifeDefectPct * 0.85));
    } else if (ctx.potLifeRemainingSec <= 0) {
      potLifeScore = 30;
    }

    // 5. Acabamento Final (25%)
    let finishScore = 0;
    if (hasEpoxy) {
      const rollerQuality = Math.max(0, 100 - microbubblePct);
      finishScore = Math.max(
        0,
        Math.min(
          100,
          Math.round(coveragePct * 0.55 + rollerQuality * 0.45 - potLifeDefectPct * 0.2 - fisheyePct * 0.2)
        )
      );
    }
    if (ctx.mixerHygieneStatus === 'skipped') {
      finishScore = Math.max(0, finishScore - 6);
    }

    const epiPenaltyPoints =
      (ctx.missingSafetyGlasses ? 5 : 0) +
      (ctx.missingKneePads ? 3 : 0) +
      (ctx.missingSpikedShoes ? 6 : 0) +
      (ctx.heatGunOverheat ? 5 : 0) +
      (ctx.skippedCurtainRetract ? 3 : 0) +
      (ctx.skippedSpiritLevelDiagnostic ? 4 : 0) +
      (ctx.skippedPerimeterMasking ? 4 : 0);

    const overallScore = Math.max(
      0,
      Math.min(
        100,
        Math.round(
          prepScore * 0.25 +
            envScore * 0.15 +
            mixScore * 0.2 +
            potLifeScore * 0.15 +
            finishScore * 0.25 -
            epiPenaltyPoints
        )
      )
    );

    const statusLabel: TechnicalWorkReport['statusLabel'] =
      overallScore >= 90
        ? 'Excelente'
        : overallScore >= 75
          ? 'Aprovado'
          : overallScore >= 55
            ? 'Com Ressalvas'
            : 'Reprovado';

    const criteria: TechnicalReportCriterion[] = [
      {
        id: 'substrate_prep',
        label: 'Preparo de Substrato',
        score: prepScore,
        weightPct: 25,
        summary:
          fisheyePct > 0
            ? `Contaminação em ${fisheyePct}% da resina aplicada.`
            : prepScore >= 85
              ? 'Limpeza, aspiração e primer executados corretamente.'
              : 'Preparo parcial da base antes da aplicação.',
      },
      {
        id: 'environmental_control',
        label: 'Controle Ambiental',
        score: envScore,
        weightPct: 15,
        summary:
          windowDustPct > 0
            ? `Poeira por abertura em ${windowDustPct}% da área aplicada.`
            : 'Ambiente isolado sem corrente de poeira na resina.',
      },
      {
        id: 'catalysis_mixing',
        label: 'Catálise e Mistura',
        score: mixScore,
        weightPct: 20,
        summary:
          (!hasEpoxy && !ctx.usedDoublePotting
            ? 'Mistura 2:1 ainda não executada.'
            : ctx.ratio2to1Accurate && ctx.usedDoublePotting
              ? 'Proporção 2:1 precisa e dupla mistura concluída.'
              : !ctx.ratio2to1Accurate
                ? 'Desvio na proporção 2:1 compromete a cura química.'
                : 'Aplicação sem dupla mistura completa (Double Potting).') +
          (ctx.mixerHygieneStatus === 'skipped' ? ' Haste não higienizada em solvente.' : ''),
      },
      {
        id: 'pot_life',
        label: 'Gestão de Pot Life',
        score: potLifeScore,
        weightPct: 15,
        summary:
          potLifeDefectPct > 0
            ? `Resina gelificada em ${potLifeDefectPct}% do piso espalhado.`
            : 'Aplicação realizada dentro do tempo útil da resina.',
      },
      {
        id: 'final_finish',
        label: 'Acabamento Final',
        score: finishScore,
        weightPct: 25,
        summary: !hasEpoxy
          ? 'Resina ainda não foi espalhada sobre o piso.'
          : microbubblePct > 0
            ? `Cobertura de ${coveragePct}% com microbolhas em ${microbubblePct}% do piso.`
            : `Cobertura uniforme (${coveragePct}%) com superfície vitrificada.`,
      },
    ];

    const strengths: string[] = [];
    const defects: string[] = [];

    // Concise factual strengths
    if (prepScore >= 85 && fisheyePct === 0) {
      strengths.push('Substrato devidamente limpo, aspirado e selado com primer.');
    }
    if (envScore >= 90) {
      strengths.push('Janela e porta mantidas fechadas durante a aplicação da epóxi.');
    }
    if (ctx.ratio2to1Accurate && ctx.usedDoublePotting && hasEpoxy) {
      strengths.push('Proporção 2:1 respeitada com transferência em dupla mistura.');
    }
    if (potLifeScore >= 90 && hasEpoxy) {
      strengths.push('Resina aplicada dentro do Pot Life com excelente fluidez.');
    }
    if (hasEpoxy && microbubblePct === 0 && coveragePct >= 85) {
      strengths.push('Rolo fura-bolhas eliminou microbolhas e preservou o reflexo vítreo.');
    }

    if (
      hasEpoxy &&
      !ctx.missingSafetyGlasses &&
      !ctx.missingKneePads &&
      !ctx.missingSpikedShoes &&
      (ctx.missingSafetyGlasses === false ||
        ctx.missingKneePads === false ||
        ctx.missingSpikedShoes === false)
    ) {
      strengths.push(
        'EPIs utilizados corretamente durante a obra (Óculos de Proteção, Joelheira em Gel e Sapato Prego).'
      );
    }
    if (ctx.mixerHygieneStatus === 'cleaned') {
      strengths.push(
        'Higienização pós-mistura concluída: haste lavada em solvente, apoiada sobre papelão kraft e luvas/resíduos descartados na lixeira.'
      );
    }
    if (hasCeramicPuttyMetric && ceramicPuttyPct >= 90) {
      strengths.push('Juntas ceramicas estucadas e raspadas rente (sem risco de telegrafamento).');
    }

    // Concise quantified defects
    if (!hasEpoxy) {
      defects.push('Nenhuma área do piso recebeu aplicação de resina epóxi até o momento.');
    } else if (coveragePct < 95) {
      defects.push(`Apenas ${coveragePct}% da área útil (${ctx.areaM2} m²) foi coberta com resina.`);
    }
    if (fisheyePct > 0) {
      defects.push(
        `${fisheyePct}% do piso apresentou olhos de peixe por substrato sem limpeza ou aspiração.`
      );
    }
    if (noPrimerPct > 0) {
      defects.push(`${noPrimerPct}% da resina foi aplicada sobre áreas sem primer/selador.`);
    }
    if (microbubblePct > 0) {
      defects.push(
        `${microbubblePct}% do piso apresentou microbolhas por falta do rolo fura-bolhas.`
      );
    }
    if (potLifeDefectPct > 0) {
      defects.push(
        `Pot Life estourado deixou marcas foscas de arraste em ${potLifeDefectPct}% do piso.`
      );
    }
    if (windowDustPct > 0) {
      defects.push(
        `Janela aberta causou poeira dispersa sobre ${windowDustPct}% da resina recém-aplicada.`
      );
    }
    if (hasEpoxy && !ctx.ratio2to1Accurate) {
      defects.push('Proporção fora do 2:1 gera cura incompleta e risco de superfície pegajosa.');
    }
    if (hasEpoxy && !ctx.usedDoublePotting) {
      defects.push('Faltou dupla mistura (Double Potting), elevando risco de pontos sem cura.');
    }
    if ((ctx.ceramicMoisturePct ?? 0) > 0 && hasEpoxy) {
      defects.push(`Umidade residual (${Math.round(ctx.ceramicMoisturePct ?? 0)}%) sob a resina.`);
    }
    if (hasCeramicPuttyMetric && ctx.realismMode === 'real_job' && ceramicPuttyPct < 90) {
      defects.push(
        `Estucamento de rejuntes incompleto (${Math.round(ceramicPuttyPct)}%): juntas sem preenchimento a 45° tendem a telegrafar sob a resina curada.`
      );
    }
    if (ctx.missingSafetyGlasses) {
      defects.push(
        'EPI de segurança: operação de Lixadeira/Martelo/Misturador sem Óculos de Proteção (-5 pts).'
      );
    }
    if (ctx.missingKneePads) {
      defects.push(
        'Ergonomia / EPI: trabalho prolongado no nível do piso sem Joelheira em Gel (-3 pts).'
      );
    }
    if (ctx.missingSpikedShoes) {
      defects.push(
        'EPI de aplicação: deslocamento/acabamento sobre resina úmida sem Sapato Prego (-6 pts).'
      );
    }
    if (ctx.heatGunOverheat) {
      defects.push(
        'Acabamento térmico: superaquecimento pontual com Soprador Térmico sobre a resina (-5 pts).'
      );
    }
    if (ctx.skippedCurtainRetract) {
      defects.push(
        'Proteção do ambiente: cortina não recolhida antes da lavagem/resina (-3 pts).'
      );
    }
    if (ctx.skippedSpiritLevelDiagnostic) {
      defects.push(
        'Diagnóstico de nivelamento: desníveis reparados sem conferência prévia com a Régua de Nível (-4 pts).'
      );
    }
    if (ctx.skippedPerimeterMasking) {
      defects.push(
        'Isolamento de rodapés: primer/resina aplicados sem fita crepe nos rodapés e soleira (-4 pts).'
      );
    }
    if (ctx.mixerHygieneStatus === 'skipped') {
      defects.push(
        'Haste do misturador não lavada em solvente: cura irreversível na hélice (custo de reposição da ferramenta) e risco de contaminação cruzada de pigmento.'
      );
      defects.push(
        'Falta de apoio limpo sobre papelão kraft e descarte na lixeira: risco de grumos semicurados no piso, respingos fora da área protegida e contato químico com luvas contaminadas.'
      );
    }

    return {
      overallScore,
      statusLabel,
      evaluatedAtIso: new Date().toISOString(),
      environmentName: ctx.environmentName,
      areaM2: ctx.areaM2,
      coveragePct,
      gridCols: this.cols,
      gridRows: this.rows,
      criteria,
      strengths,
      defects,
      defectMetrics: {
        fisheyePct,
        noPrimerPct,
        microbubblePct,
        potLifeDefectPct,
        windowDustPct,
        ratioDefectPct,
      },
      blowerStationarySec: Number((ctx.blowerStationarySec ?? 0).toFixed(2)),
      blowerThermalScore: Math.round(ctx.blowerThermalScore ?? 100),
    };
  }
}
