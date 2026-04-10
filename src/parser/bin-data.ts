/**
 * BinData 레코드 파싱
 *
 * HWPTAG_BIN_DATA 레코드에서 바이너리 데이터 참조 정보를 추출한다.
 */

import { ByteReader } from './byte-reader.js';
import type { BinData } from '../model/index.js';
import { BinDataType, BinDataCompression, BinDataStatus } from '../model/index.js';

/**
 * HWPTAG_BIN_DATA 레코드 파싱
 *
 * attr u16 → type(bits 0-3), compression(bits 4-5), status(bits 6-7)
 * type에 따라: Link(abs_path, rel_path), Embedding(storage_id, extension), Storage(storage_id)
 */
export function parseBinDataRecord(reader: ByteReader): BinData {
  const attr = reader.readU16();

  const typeVal = attr & 0x000f;
  let dataType: BinDataType;
  switch (typeVal) {
    case 1:
      dataType = BinDataType.Embedding;
      break;
    case 2:
      dataType = BinDataType.Storage;
      break;
    default:
      dataType = BinDataType.Link;
      break;
  }

  const compVal = (attr >> 4) & 0x0003;
  let compression: BinDataCompression;
  switch (compVal) {
    case 1:
      compression = BinDataCompression.Compress;
      break;
    case 2:
      compression = BinDataCompression.NoCompress;
      break;
    default:
      compression = BinDataCompression.Default;
      break;
  }

  const statusVal = (attr >> 8) & 0x0003;
  let status: BinDataStatus;
  switch (statusVal) {
    case 1:
      status = BinDataStatus.Success;
      break;
    case 2:
      status = BinDataStatus.Error;
      break;
    case 3:
      status = BinDataStatus.Ignored;
      break;
    default:
      status = BinDataStatus.NotAccessed;
      break;
  }

  const bin: BinData = {
    attr,
    dataType,
    compression,
    status,
    absPath: undefined,
    relPath: undefined,
    storageId: 0,
    extension: undefined,
  };

  switch (dataType) {
    case BinDataType.Link:
      if (reader.remaining() >= 2) {
        bin.absPath = reader.readHwpString();
      }
      if (reader.remaining() >= 2) {
        bin.relPath = reader.readHwpString();
      }
      break;
    case BinDataType.Embedding:
    case BinDataType.Storage:
      if (reader.remaining() >= 2) {
        bin.storageId = reader.readU16();
      }
      if (reader.remaining() >= 2) {
        bin.extension = reader.readHwpString();
      }
      break;
  }

  return bin;
}

/**
 * BinData ID → 스토리지명 생성
 *
 * HWP 규칙: BIN{XXXX}.{ext} (XXXX = ID+1, 4자리 0패딩, 16진수)
 */
export function binDataStorageName(binId: number, extension: string): string {
  const hex = (binId + 1).toString(16).toUpperCase().padStart(4, '0');
  return `BIN${hex}.${extension}`;
}
