# Rust → TypeScript 변환 패턴 심화

## 비트 필드 파싱

HWP 구조체는 비트 필드를 많이 사용한다.

```rust
// Rust
let flags: u32 = reader.read_u32()?;
let protect = (flags >> 0) & 1;      // 1비트
let direction = (flags >> 1) & 0x3;  // 2비트
let wrap_type = (flags >> 3) & 0x1F; // 5비트
```

```typescript
// TypeScript
const flags = reader.readU32();
const protect = (flags >> 0) & 1;
const direction = (flags >> 1) & 0x3;
const wrapType = (flags >> 3) & 0x1F;
```

주의: TypeScript의 비트 연산은 32비트 정수로 처리한다. `>>>` (unsigned right shift)를 사용하면 부호 문제를 피할 수 있다.

## 문자열 읽기

HWP 내 문자열은 두 가지 인코딩을 사용한다.

### UTF-16LE (본문, 대부분의 문자열)
```typescript
function readWchars(data: Uint8Array, count: number): string {
  const u16 = new Uint16Array(data.buffer, data.byteOffset, count);
  return String.fromCharCode(...u16);
  // 또는 TextDecoder 사용:
  // return new TextDecoder('utf-16le').decode(data.slice(0, count * 2));
}
```

### CP949 (일부 레거시 문자열)
```typescript
// Node.js에서:
// import { decode } from 'iconv-lite';
// const str = decode(Buffer.from(data), 'cp949');
```

## enum 변환

### 단순 enum
```rust
#[repr(u8)]
enum Align { Left = 0, Center = 1, Right = 2, Justify = 3 }
```

```typescript
const enum Align {
  Left = 0, Center = 1, Right = 2, Justify = 3
}
// 또는 타입으로:
type Align = 0 | 1 | 2 | 3;
const AlignNames = { 0: 'Left', 1: 'Center', 2: 'Right', 3: 'Justify' } as const;
```

### 데이터 포함 enum
```rust
enum Control {
  Table(TableControl),
  Image(ImageControl),
  Shape(ShapeControl),
}
```

```typescript
type Control =
  | { kind: 'table'; data: TableControl }
  | { kind: 'image'; data: ImageControl }
  | { kind: 'shape'; data: ShapeControl };
```

## Iterator / 재귀 구조

HWP 본문은 레코드 레벨 구조로 되어 있다.

```rust
// Rust: 재귀 파싱
fn parse_section(reader: &mut RecordReader) -> Section {
    while let Some(record) = reader.next() {
        match record.tag {
            HWPTAG_BEGIN_PARA_LIST => { ... }
            HWPTAG_PARA_HEADER => { ... }
            // ...
        }
    }
}
```

```typescript
// TypeScript: 동일 구조
function parseSection(reader: RecordReader): Section {
  const paragraphs: Paragraph[] = [];
  while (reader.hasMore()) {
    const record = reader.next();
    switch (record.tagId) {
      case HwpTag.HWPTAG_BEGIN_PARA_LIST: { ... break; }
      case HwpTag.HWPTAG_PARA_HEADER: { ... break; }
    }
  }
  return { paragraphs };
}
```

## 에러 처리

```rust
// Rust: Result<T, HwpError>
fn parse_header(data: &[u8]) -> Result<FileHeader, HwpError> {
    if data.len() < 256 { return Err(HwpError::InvalidHeader); }
    // ...
}
```

```typescript
// TypeScript: 예외 사용 (권장)
class HwpParseError extends Error {
  constructor(message: string, public readonly cause?: Error) {
    super(message);
    this.name = 'HwpParseError';
  }
}

function parseHeader(data: Uint8Array): FileHeader {
  if (data.length < 256) throw new HwpParseError('헤더가 너무 짧음');
  // ...
}
```

## 큰 숫자 처리

Rust의 `u64`/`i64`는 TypeScript number(f64)로 정확히 표현이 안 될 수 있다.

```typescript
// 파일 크기, 오프셋 등 큰 숫자:
// BigInt 사용 또는 상위/하위 32비트로 분리
const lo = reader.readU32();
const hi = reader.readU32();
const value = BigInt(hi) * 0x100000000n + BigInt(lo);
```

HWP의 `HwpUnit` (u32, 1/7200인치)은 최대 약 596,523mm ≈ 596m로 일반 number로 충분하다.

## DataView vs Buffer

Node.js Buffer와 브라우저 Uint8Array 모두 지원하려면:

```typescript
// Buffer(Node.js)도 Uint8Array를 상속하므로 Uint8Array로 통일
function readData(data: Uint8Array): void {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const val = view.getUint32(0, true); // true = little endian
}
```
