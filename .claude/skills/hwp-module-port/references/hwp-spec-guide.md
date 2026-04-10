# HWP 공식 스펙 문서 가이드

스펙 문서 경로: `/home/eitetu/git/hwp-workspace/docs/specs/`

## 언제 스펙을 읽는가

**Rust 코드가 우선이다.** 대부분의 경우 Rust 구현을 읽으면 충분하다. 다음 상황에서만 스펙을 참조한다:

- 비트 필드의 각 비트가 무슨 의미인지 불명확할 때
- 특정 필드값(enum 값, 상수)의 의미가 코드만으로 파악되지 않을 때
- Rust 코드의 주석이 없거나 불충분한 레코드 구조일 때
- 경계 케이스(예외적 값, 버전별 차이)를 확인해야 할 때
- HWPX XML 태그·속성명의 의미를 확인할 때

## 스펙 파일별 담당 영역

### 1. `한글문서파일형식_5.0_revision1.3.pdf` ← **가장 자주 사용**

HWP 5.0 바이너리 포맷 전체 스펙.

| 담당 모듈 | 스펙 내용 |
|---------|---------|
| `cfb_reader.rs` | CFB/OLE 컨테이너 구조, 스트림 목록 |
| `header.rs` | FileHeader 256바이트 구조, 버전 필드 |
| `record.rs` | 레코드 구조 (TagID+Level+Size), 레벨 트리 규칙 |
| `tags.rs` | HWPTAG_* 상수값 전체 목록과 설명 |
| `doc_info.rs` | DocInfo 스트림 구조, ID Table (폰트/스타일/테두리/번호 등) |
| `body_text.rs` | BodyText 스트림, PARA_HEADER/CHAR_SHAPE/LINE_SEG 구조 |
| `control.rs` | 컨트롤 레코드 (표/그림/OLE/각주 등) 데이터 구조 |
| `model/paragraph.rs` | CharShape, ParaShape, LineSeg 필드 의미 |
| `model/style.rs` | 스타일 시트, 폰트 정보 구조 |
| `model/table.rs` | 표/셀 속성 구조 |
| `model/page.rs` | 페이지/단 레이아웃 구조 |

**주로 참조하는 섹션:**
- 레코드 태그 목록 (TagID별 데이터 구조)
- 각 필드의 비트 레이아웃 표
- 버전별 분기 조건

---

### 2. `한글문서파일형식3.0_HWPML_revision1.2.pdf`

HWPXML(HWPX의 전신) XML 포맷 스펙. HWPX 파서 구현 시 참조.

| 담당 모듈 | 스펙 내용 |
|---------|---------|
| `hwpx/header.rs` | XML 태그 구조, 속성명 의미 |
| `hwpx/section.rs` | 섹션/문단/컨트롤 XML 표현 방식 |
| `hwpx/utils.rs` | 공통 XML 유틸 패턴 |

HWPX는 HWP 5.0 스펙과 데이터 모델이 동일하므로, 필드 의미는 5.0 스펙을 함께 참조한다.

---

### 3. `한글문서파일형식_배포용문서_revision1.2.pdf`

배포용(암호화) 문서 스펙. `crypto.rs` 구현 시 참조.

초기 구현에서는 암호화 문서 지원을 건너뛰어도 된다. 필요 시 이 문서를 참조한다.

---

### 4. `한글문서파일형식_수식_revision1.3.pdf`

수식 컨트롤 스펙. `control/equation.rs` 구현 시 참조.

Phase 1 파서에서 수식은 파싱하지 않고 `Control::Equation` 타입으로만 표시해도 충분하다.

---

### 5. `한글문서파일형식_차트_revision1.2.pdf`

차트 컨트롤 스펙. Phase 1에서는 사용하지 않는다.

---

## PDF 읽기 방법

`Read` 도구로 PDF를 읽을 때 `pages` 파라미터로 범위를 지정한다 (최대 20페이지):

```
# 예시: 5.0 스펙에서 PARA_HEADER 레코드 구조 찾기
Read(
  file_path: "/home/eitetu/git/hwp-workspace/docs/specs/한글문서파일형식_5.0_revision1.3.pdf",
  pages: "50-70"  ← 목차에서 해당 섹션 페이지를 먼저 확인
)
```

**효율적인 참조 순서:**
1. 목차 페이지(pages: "1-5")에서 찾으려는 항목의 페이지 번호 확인
2. 해당 페이지 범위만 읽기 (20페이지씩)
3. 비트 레이아웃 표와 설명 항목 확인

## 스펙 vs Rust 코드 불일치 시

스펙과 Rust 구현이 다른 경우 **Rust 구현을 따른다.** rhwp는 실제 HWP 파일을 파싱하여 검증된 구현이므로, 스펙보다 더 신뢰할 수 있다. 단, 스펙에서 의미(semantic)를 확인하고 Rust 구현의 로직을 이해하는 데 활용한다.
