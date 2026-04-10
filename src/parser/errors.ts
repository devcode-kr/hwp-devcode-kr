/**
 * HWP 파서 에러 타입 정의
 */

/** HWP 파싱 기본 에러 */
export class HwpParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'HwpParseError';
  }
}

/** CFB (Compound File Binary) 관련 에러 */
export class CfbError extends HwpParseError {
  constructor(message: string) {
    super(message);
    this.name = 'CfbError';
  }
}

/** 파일 헤더 관련 에러 */
export class HeaderError extends HwpParseError {
  constructor(message: string) {
    super(message);
    this.name = 'HeaderError';
  }
}

/** 레코드 파싱 관련 에러 */
export class RecordError extends HwpParseError {
  constructor(message: string) {
    super(message);
    this.name = 'RecordError';
  }
}
