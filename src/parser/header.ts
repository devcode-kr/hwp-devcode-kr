/**
 * HWP 파일 헤더 파싱
 *
 * FileHeader 스트림 구조 (256바이트, 비압축):
 * - 0~31:  시그니처 ("HWP Document File" + NULL 패딩)
 * - 32~35: 버전 (revision, build, minor, major) LE
 * - 36~39: 속성 플래그 (u32 LE)
 * - 40~43: 라이선스 (예약)
 * - 44~255: 예약
 */

import type { FileHeader, HwpVersion } from '../model/index.js';
import { HeaderError } from './errors.js';

/** HWP 파일 시그니처 */
const HWP_SIGNATURE = 'HWP Document File';

/** FileHeader 크기 (바이트) */
export const FILE_HEADER_SIZE = 256;

/**
 * FileHeader 바이너리 데이터 파싱
 *
 * @param data FileHeader 스트림 원본 바이트 (최소 256바이트)
 * @returns 파싱된 FileHeader
 * @throws HeaderError 데이터 부족, 시그니처 불일치 등
 */
export function parseFileHeader(data: Uint8Array): FileHeader {
  if (data.length < FILE_HEADER_SIZE) {
    throw new HeaderError(
      `FileHeader 크기 부족: ${data.length} (최소 ${FILE_HEADER_SIZE})`,
    );
  }

  // 시그니처 검증 (0~31, NULL 패딩 제거 후 비교)
  const sigArea = data.subarray(0, 32);
  let sigEnd = sigArea.indexOf(0);
  if (sigEnd === -1) sigEnd = 32;
  const signatureBytes = sigArea.subarray(0, sigEnd);

  // ASCII 디코딩하여 비교
  const signature = new TextDecoder('ascii').decode(signatureBytes);
  if (!signature.startsWith(HWP_SIGNATURE)) {
    throw new HeaderError('HWP 시그니처가 일치하지 않습니다');
  }

  // 버전 (32~35): revision, build, minor, major (LE)
  const version: HwpVersion = {
    revision: data[32],
    build: data[33],
    minor: data[34],
    major: data[35],
  };

  // 속성 플래그 (36~39): u32 LE
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const flags = view.getUint32(36, true);

  return {
    version,
    flags,
    compressed: (flags & 0x01) !== 0,
    encrypted: (flags & 0x02) !== 0,
    distribution: (flags & 0x04) !== 0,
  };
}
