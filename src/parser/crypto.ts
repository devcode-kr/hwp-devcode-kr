/**
 * HWP 암호화/배포용 문서 복호화 (스텁)
 *
 * 현재는 암호화된 문서를 지원하지 않는다.
 * 향후 배포용 문서(ViewText) 복호화를 구현할 때 이 모듈을 확장한다.
 */

import { HwpParseError } from './errors.js';

/**
 * ViewText 섹션 데이터 복호화 (미구현 스텁)
 *
 * @throws HwpParseError 항상 에러를 던진다
 */
export function decryptViewTextSection(
  _data: Uint8Array,
  _seed: Uint8Array,
): Uint8Array {
  throw new HwpParseError('Encrypted documents are not supported');
}
