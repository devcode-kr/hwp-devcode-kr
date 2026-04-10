# Parser Module Map

Rust → TypeScript 모듈 매핑 전체 목록.

## Phase 1: 파서 레이어

### 인프라 (의존성 없음, 가장 먼저)

| Rust | TypeScript | 핵심 내용 | 크기 |
|------|-----------|----------|------|
| `parser/tags.rs` | `src/parser/tags.ts` | HWP 레코드 태그 상수 (300여개) | ~357줄 |
| `parser/byte_reader.rs` | `src/parser/byte-reader.ts` | 바이너리 읽기 유틸 (u8~u64, string 등) | ~200줄 |
| `parser/record.rs` | `src/parser/record.ts` | 레코드 헤더 파싱 + 레벨 구조 | ~224줄 |
| `parser/crypto.rs` | `src/parser/crypto.ts` | HWP 암호화 (초기 구현에서 stub 가능) | - |

### 컨테이너

| Rust | TypeScript | npm 의존성 | 핵심 내용 |
|------|-----------|-----------|----------|
| `parser/cfb_reader.rs` | `src/parser/cfb-reader.ts` | `cfb` | OLE/CFB 컨테이너, 스트림 추출 |
| `parser/hwpx/reader.rs` | `src/parser/hwpx/reader.ts` | `fflate` | ZIP 컨테이너 |

### 문서 헤더

| Rust | TypeScript | 핵심 내용 |
|------|-----------|----------|
| `parser/header.rs` | `src/parser/header.ts` | FileHeader 256바이트, 버전 파싱 |
| `parser/doc_info.rs` | `src/parser/doc-info.ts` | 참조 테이블 (ID Table), 폰트/스타일/테두리 등 |

### 본문 파싱

| Rust | TypeScript | 핵심 내용 |
|------|-----------|----------|
| `parser/body_text.rs` | `src/parser/body-text.ts` | 섹션/문단 파싱 (가장 큰 모듈) |
| `parser/control.rs` | `src/parser/control.ts` | 표/도형/그림/수식 컨트롤 |
| `parser/control/shape.rs` | `src/parser/control/shape.ts` | 도형 속성 |
| `parser/bin_data.rs` | `src/parser/bin-data.ts` | 바이너리 데이터 (이미지 등) |

### HWPX (XML 기반)

| Rust | TypeScript | 핵심 내용 |
|------|-----------|----------|
| `parser/hwpx/mod.rs` | `src/parser/hwpx/index.ts` | HWPX 진입점 |
| `parser/hwpx/content.rs` | `src/parser/hwpx/content.ts` | content.hpf (섹션 목록) |
| `parser/hwpx/header.rs` | `src/parser/hwpx/header.ts` | header.xml → DocInfo |
| `parser/hwpx/section.rs` | `src/parser/hwpx/section.ts` | section*.xml → 섹션 파싱 |
| `parser/hwpx/utils.rs` | `src/parser/hwpx/utils.ts` | XML 파싱 유틸 (~141줄) |

## Phase 1: 모델 레이어 (파서와 병렬 구현 가능)

| Rust | TypeScript | 핵심 내용 |
|------|-----------|----------|
| `model/document.rs` | `src/model/document.ts` | Document, Section, FileHeader 타입 |
| `model/paragraph.rs` | `src/model/paragraph.ts` | Paragraph, CharShape, ParaShape 타입 |
| `model/table.rs` | `src/model/table.ts` | Table, Row, Cell 타입 (~1007줄) |
| `model/style.rs` | `src/model/style.ts` | 스타일 시트, 폰트 정보 (~756줄) |
| `model/control.rs` | `src/model/control.ts` | Control variant 타입 |
| `model/page.rs` | `src/model/page.ts` | 페이지 레이아웃, 단 정의 |
| `model/shape.rs` | `src/model/shape.ts` | 도형 속성 |
| `model/image.rs` | `src/model/image.ts` | 이미지 |
| `model/path.rs` | `src/model/path.ts` | DocumentPath (커서 경로) |
| `model/bin_data.rs` | `src/model/bin-data.ts` | 바이너리 데이터 메타 |
| `model/footnote.rs` | `src/model/footnote.ts` | 각주/미주 |
| `model/header_footer.rs` | `src/model/header-footer.ts` | 머리말/꼬리말 |

## Phase 2: 렌더러 레이어 (파서 완성 후)

| Rust | TypeScript | 핵심 내용 |
|------|-----------|----------|
| `renderer/svg.rs` + `renderer/svg/` | `src/renderer/svg.ts` | SVG 렌더링 |
| `renderer/html.rs` | `src/renderer/html.ts` | HTML 렌더링 |
| `renderer/layout.rs` + `renderer/layout/` | `src/renderer/layout.ts` | 레이아웃 엔진 |
| `renderer/pagination.rs` | `src/renderer/pagination.ts` | 페이지 나누기 |
| `renderer/height_measurer.rs` | `src/renderer/height-measurer.ts` | 높이 측정 |
| `renderer/composer.rs` | `src/renderer/composer.ts` | 줄 구성 |
| `renderer/style_resolver.rs` | `src/renderer/style-resolver.ts` | 스타일 해석 |
| `renderer/render_tree.rs` | `src/renderer/render-tree.ts` | 렌더 트리 |

## 공개 API (최종)

```typescript
// src/index.ts
export class HwpDocument {
  static fromBuffer(data: Uint8Array): HwpDocument;
  static fromHwpx(data: Uint8Array): HwpDocument;
  pageCount(): number;
  renderPageSvg(pageNum: number): string;        // Phase 2
  renderPageHtml(pageNum: number): string;       // Phase 2
  extractText(): string;                         // Phase 1
  getDocumentInfo(): DocumentInfo;               // Phase 1
}

// src/mcp-server.ts
// MCP tools: parse_hwp, extract_text, render_page_svg, get_document_info
```
