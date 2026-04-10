/**
 * HWP 레코드 파싱
 *
 * HWP 레코드 헤더 구조 (4바이트):
 * - bits 0~9:   태그 ID (0~1023)
 * - bits 10~19: 레벨 (0~1023)
 * - bits 20~31: 크기 (0~4095)
 * - 크기 == 4095이면 다음 4바이트가 실제 크기 (확장)
 */

import { RecordError } from './errors.js';
import { tagName } from './tags.js';

/** HWP 레코드 */
export interface Record {
  /** 태그 ID (10 bits, 0~1023) */
  tagId: number;
  /** 레벨 (트리 깊이, 10 bits, 0~1023) */
  level: number;
  /** 데이터 크기 (바이트) */
  size: number;
  /** 레코드 데이터 */
  data: Uint8Array;
}

/** 레코드의 태그 이름을 반환 */
export function recordTagName(record: Record): string {
  return tagName(record.tagId);
}

/** 레코드를 문자열로 표현 */
export function recordToString(record: Record): string {
  return `Record(tag=${record.tagId}/${tagName(record.tagId)}, level=${record.level}, size=${record.size})`;
}

/**
 * 바이트 스트림에서 모든 레코드를 파싱
 *
 * @param data - HWP 레코드 바이너리 데이터
 * @returns 파싱된 레코드 배열
 * @throws RecordError 데이터가 잘린 경우
 */
export function readAllRecords(data: Uint8Array): Record[] {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const records: Record[] = [];
  let pos = 0;

  while (pos < data.length) {
    const remaining = data.length - pos;
    if (remaining < 4) {
      break;
    }

    const header = view.getUint32(pos, true);
    pos += 4;

    const tagId = header & 0x3ff;
    const level = (header >>> 10) & 0x3ff;
    let size = header >>> 20;

    // 확장 크기: 크기 필드가 4095(0xFFF)이면 다음 4바이트가 실제 크기
    if (size === 0xfff) {
      if (pos + 4 > data.length) {
        throw new RecordError(
          `확장 크기 읽기 실패: tag=${tagId}, pos=${pos}, 가용=${data.length - pos}`
        );
      }
      size = view.getUint32(pos, true);
      pos += 4;
    }

    // 데이터 읽기
    if (pos + size > data.length) {
      throw new RecordError(
        `레코드 데이터 부족: tag=${tagId}, 필요=${size}, 가용=${data.length - pos}`
      );
    }

    const recordData = data.slice(pos, pos + size);
    pos += size;

    records.push({
      tagId,
      level,
      size,
      data: recordData,
    });
  }

  return records;
}
