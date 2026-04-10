/**
 * 바이너리 데이터 읽기 유틸리티
 *
 * HWP 레코드 내부의 바이너리 필드를 순차적으로 읽기 위한 커서 기반 리더.
 * HWP는 리틀 엔디안, UTF-16LE 문자열을 사용한다.
 */

import { HwpParseError } from './errors.js';

/** 바이트 리더 (커서 기반) */
export class ByteReader {
  private readonly data: Uint8Array;
  private readonly view: DataView;
  private pos: number;

  constructor(data: Uint8Array) {
    this.data = data;
    this.view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    this.pos = 0;
  }

  /** 현재 읽기 위치 */
  position(): number {
    return this.pos;
  }

  /** 남은 바이트 수 */
  remaining(): number {
    return Math.max(0, this.data.length - this.pos);
  }

  /** 읽기가 끝났는지 확인 */
  isEmpty(): boolean {
    return this.remaining() === 0;
  }

  /** 읽기 위치를 직접 설정 */
  setPosition(pos: number): void {
    this.pos = pos;
  }

  /** N 바이트 건너뛰기 */
  skip(n: number): void {
    const newPos = this.pos + n;
    if (newPos > this.data.length) {
      throw new HwpParseError(`skip 범위 초과: pos=${this.pos}, skip=${n}, length=${this.data.length}`);
    }
    this.pos = newPos;
  }

  /** u8 읽기 */
  readU8(): number {
    this.ensureAvailable(1);
    const value = this.view.getUint8(this.pos);
    this.pos += 1;
    return value;
  }

  /** u16 읽기 (LE) */
  readU16(): number {
    this.ensureAvailable(2);
    const value = this.view.getUint16(this.pos, true);
    this.pos += 2;
    return value;
  }

  /** u32 읽기 (LE) */
  readU32(): number {
    this.ensureAvailable(4);
    const value = this.view.getUint32(this.pos, true);
    this.pos += 4;
    return value;
  }

  /** i8 읽기 */
  readI8(): number {
    this.ensureAvailable(1);
    const value = this.view.getInt8(this.pos);
    this.pos += 1;
    return value;
  }

  /** i16 읽기 (LE) */
  readI16(): number {
    this.ensureAvailable(2);
    const value = this.view.getInt16(this.pos, true);
    this.pos += 2;
    return value;
  }

  /** i32 읽기 (LE) */
  readI32(): number {
    this.ensureAvailable(4);
    const value = this.view.getInt32(this.pos, true);
    this.pos += 4;
    return value;
  }

  /** 지정 길이의 바이트 읽기 */
  readBytes(len: number): Uint8Array {
    this.ensureAvailable(len);
    const slice = this.data.slice(this.pos, this.pos + len);
    this.pos += len;
    return slice;
  }

  /**
   * UTF-16LE 문자열 읽기 (지정 글자 수)
   *
   * charCount개의 UTF-16LE 코드 유닛(charCount * 2 바이트)을 읽어 문자열로 변환한다.
   */
  readUtf16String(charCount: number): string {
    if (charCount === 0) {
      return '';
    }
    const byteCount = charCount * 2;
    this.ensureAvailable(byteCount);

    const codes: number[] = new Array(charCount);
    for (let i = 0; i < charCount; i++) {
      codes[i] = this.view.getUint16(this.pos + i * 2, true);
    }
    this.pos += byteCount;

    return String.fromCharCode(...codes);
  }

  /**
   * HWP 문자열 읽기 (2바이트 길이 접두사 + UTF-16LE)
   *
   * 형식: [u16 글자수] + [UTF-16LE 바이트 * 글자수]
   */
  readHwpString(): string {
    const charCount = this.readU16();
    if (charCount === 0) {
      return '';
    }
    return this.readUtf16String(charCount);
  }

  /** ColorRef 읽기 (4바이트, 0x00BBGGRR 형식) */
  readColorRef(): number {
    return this.readU32();
  }

  /** 나머지 바이트 전부 읽기 */
  readRemaining(): Uint8Array {
    const remaining = this.remaining();
    return this.readBytes(remaining);
  }

  /** 요청한 바이트 수만큼 사용 가능한지 확인 */
  private ensureAvailable(n: number): void {
    if (this.pos + n > this.data.length) {
      throw new HwpParseError(
        `읽기 범위 초과: pos=${this.pos}, 요청=${n}, 가용=${this.data.length - this.pos}`
      );
    }
  }
}
