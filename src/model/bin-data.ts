/**
 * 바이너리 데이터 (BinData, BinDataContent)
 */

// ─── Enums ──────────────────────────────────────────────

/** 바이너리 데이터 타입 */
export const enum BinDataType {
  /** 외부 파일 참조 */
  Link = 0,
  /** 파일 포함 */
  Embedding = 1,
  /** OLE 포함 */
  Storage = 2,
}

/** 바이너리 데이터 압축 방식 */
export const enum BinDataCompression {
  /** 스토리지 디폴트 */
  Default = 0,
  /** 무조건 압축 */
  Compress = 1,
  /** 무조건 비압축 */
  NoCompress = 2,
}

/** 바이너리 데이터 접근 상태 */
export const enum BinDataStatus {
  /** 아직 접근하지 않음 */
  NotAccessed = 0,
  /** 접근 성공 */
  Success = 1,
  /** 접근 실패 */
  Error = 2,
  /** 접근 실패했으나 무시됨 */
  Ignored = 3,
}

// ─── Interfaces ─────────────────────────────────────────

/** 바이너리 데이터 아이템 (HWPTAG_BIN_DATA) */
export interface BinData {
  /** 속성 비트 플래그 */
  attr: number;
  /** 데이터 타입 */
  dataType: BinDataType;
  /** 압축 방식 */
  compression: BinDataCompression;
  /** 접근 상태 */
  status: BinDataStatus;
  /** 연결 파일 절대 경로 (LINK 타입) */
  absPath: string | undefined;
  /** 연결 파일 상대 경로 (LINK 타입) */
  relPath: string | undefined;
  /** BinData 스토리지 내 ID (EMBEDDING/STORAGE 타입) */
  storageId: number;
  /** 확장자 (EMBEDDING 타입: jpg, bmp, png 등) */
  extension: string | undefined;
}

/** BinData 스토리지에서 로드된 실제 데이터 */
export interface BinDataContent {
  /** 스토리지 ID */
  id: number;
  /** 바이너리 데이터 */
  data: Uint8Array;
  /** 파일 확장자 */
  extension: string;
}
