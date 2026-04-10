/**
 * HWP 5.0 태그 상수 정의
 *
 * HWP 레코드의 태그 ID 값. HWPTAG_BEGIN (0x010) 기준 오프셋으로 정의.
 */

// ============================================================
// 태그 시작 기준값
// ============================================================

/** 태그 시작 기준값 */
export const HWPTAG_BEGIN = 0x010; // 16

// ============================================================
// DocInfo 태그 (HWPTAG_BEGIN + 0 ~ 49)
// ============================================================

/** 문서 속성 (섹션 수, 시작 번호 등) */
export const HWPTAG_DOCUMENT_PROPERTIES = HWPTAG_BEGIN; // 16
/** ID 매핑 테이블 (각 타입별 개수) */
export const HWPTAG_ID_MAPPINGS = HWPTAG_BEGIN + 1; // 17
/** 바이너리 데이터 참조 */
export const HWPTAG_BIN_DATA = HWPTAG_BEGIN + 2; // 18
/** 글꼴 이름 */
export const HWPTAG_FACE_NAME = HWPTAG_BEGIN + 3; // 19
/** 테두리/채우기 */
export const HWPTAG_BORDER_FILL = HWPTAG_BEGIN + 4; // 20
/** 글자 모양 */
export const HWPTAG_CHAR_SHAPE = HWPTAG_BEGIN + 5; // 21
/** 탭 정의 */
export const HWPTAG_TAB_DEF = HWPTAG_BEGIN + 6; // 22
/** 번호 매기기 */
export const HWPTAG_NUMBERING = HWPTAG_BEGIN + 7; // 23
/** 글머리표 */
export const HWPTAG_BULLET = HWPTAG_BEGIN + 8; // 24
/** 문단 모양 */
export const HWPTAG_PARA_SHAPE = HWPTAG_BEGIN + 9; // 25
/** 스타일 */
export const HWPTAG_STYLE = HWPTAG_BEGIN + 10; // 26
/** 문서 데이터 */
export const HWPTAG_DOC_DATA = HWPTAG_BEGIN + 11; // 27
/** 배포용 문서 데이터 (복호화 시드) */
export const HWPTAG_DISTRIBUTE_DOC_DATA = HWPTAG_BEGIN + 12; // 28
// (HWPTAG_BEGIN + 13 예약)
/** 호환 문서 */
export const HWPTAG_COMPATIBLE_DOCUMENT = HWPTAG_BEGIN + 14; // 30
/** 레이아웃 호환성 */
export const HWPTAG_LAYOUT_COMPATIBILITY = HWPTAG_BEGIN + 15; // 31
/** 변경 추적 */
export const HWPTAG_TRACKCHANGE = HWPTAG_BEGIN + 16; // 32

// ============================================================
// BodyText 태그 (HWPTAG_BEGIN + 50 ~)
// ============================================================

/** 문단 헤더 */
export const HWPTAG_PARA_HEADER = HWPTAG_BEGIN + 50; // 66
/** 문단 텍스트 (UTF-16LE) */
export const HWPTAG_PARA_TEXT = HWPTAG_BEGIN + 51; // 67
/** 문단 글자 모양 참조 */
export const HWPTAG_PARA_CHAR_SHAPE = HWPTAG_BEGIN + 52; // 68
/** 문단 줄 세그먼트 */
export const HWPTAG_PARA_LINE_SEG = HWPTAG_BEGIN + 53; // 69
/** 문단 범위 태그 */
export const HWPTAG_PARA_RANGE_TAG = HWPTAG_BEGIN + 54; // 70
/** 컨트롤 헤더 */
export const HWPTAG_CTRL_HEADER = HWPTAG_BEGIN + 55; // 71
/** 리스트 헤더 (셀, 머리말/꼬리말 등의 문단 목록) */
export const HWPTAG_LIST_HEADER = HWPTAG_BEGIN + 56; // 72
/** 용지 설정 */
export const HWPTAG_PAGE_DEF = HWPTAG_BEGIN + 57; // 73
/** 각주/미주 모양 */
export const HWPTAG_FOOTNOTE_SHAPE = HWPTAG_BEGIN + 58; // 74
/** 쪽 테두리/배경 */
export const HWPTAG_PAGE_BORDER_FILL = HWPTAG_BEGIN + 59; // 75
/** 그리기 개체 속성 */
export const HWPTAG_SHAPE_COMPONENT = HWPTAG_BEGIN + 60; // 76
/** 표 속성 */
export const HWPTAG_TABLE = HWPTAG_BEGIN + 61; // 77
/** 직선 */
export const HWPTAG_SHAPE_COMPONENT_LINE = HWPTAG_BEGIN + 62; // 78
/** 사각형 */
export const HWPTAG_SHAPE_COMPONENT_RECTANGLE = HWPTAG_BEGIN + 63; // 79
/** 타원 */
export const HWPTAG_SHAPE_COMPONENT_ELLIPSE = HWPTAG_BEGIN + 64; // 80
/** 호 */
export const HWPTAG_SHAPE_COMPONENT_ARC = HWPTAG_BEGIN + 65; // 81
/** 다각형 */
export const HWPTAG_SHAPE_COMPONENT_POLYGON = HWPTAG_BEGIN + 66; // 82
/** 곡선 */
export const HWPTAG_SHAPE_COMPONENT_CURVE = HWPTAG_BEGIN + 67; // 83
/** OLE 개체 */
export const HWPTAG_SHAPE_COMPONENT_OLE = HWPTAG_BEGIN + 68; // 84
/** 그림 */
export const HWPTAG_SHAPE_COMPONENT_PICTURE = HWPTAG_BEGIN + 69; // 85
/** 컨테이너 (그리기 묶음) */
export const HWPTAG_SHAPE_COMPONENT_CONTAINER = HWPTAG_BEGIN + 70; // 86
/** 컨트롤 데이터 */
export const HWPTAG_CTRL_DATA = HWPTAG_BEGIN + 71; // 87
/** 수식 */
export const HWPTAG_EQEDIT = HWPTAG_BEGIN + 72; // 88
// (HWPTAG_BEGIN + 73 예약)
/** 글맵시 */
export const HWPTAG_SHAPE_COMPONENT_TEXTART = HWPTAG_BEGIN + 74; // 90
/** 양식 개체 */
export const HWPTAG_FORM_OBJECT = HWPTAG_BEGIN + 75; // 91
/** 메모 모양 */
export const HWPTAG_MEMO_SHAPE = HWPTAG_BEGIN + 76; // 92
/** 메모 리스트 */
export const HWPTAG_MEMO_LIST = HWPTAG_BEGIN + 77; // 93
/** 금칙 문자 */
export const HWPTAG_FORBIDDEN_CHAR = HWPTAG_BEGIN + 78; // 94
/** 차트 데이터 */
export const HWPTAG_CHART_DATA = HWPTAG_BEGIN + 79; // 95

// ============================================================
// 인라인 컨트롤 코드 (텍스트 내 특수 문자)
// ============================================================

/** 구역/단 정의 컨트롤 */
export const CHAR_SECTION_COLUMN_DEF = 0x0002;
/** 필드 시작 */
export const CHAR_FIELD_BEGIN = 0x0003;
/** 필드 끝 */
export const CHAR_FIELD_END = 0x0004;
/** 인라인 컨트롤 (비텍스트) */
export const CHAR_INLINE_NON_TEXT = 0x0008;
/** 컨트롤 삽입 위치 (표, 도형, 그림 등) */
export const CHAR_EXTENDED_CTRL = 0x000b;
/** 문단 끝/나눔 */
export const CHAR_LINE_BREAK = 0x000a;
/** 문단 나눔 */
export const CHAR_PARA_BREAK = 0x000d;
/** 하이픈 */
export const CHAR_HYPHEN = 0x001e;
/** 고정폭 공백 */
export const CHAR_NBSPACE = 0x0018;
/** 고정폭 하이픈 */
export const CHAR_FIXED_WIDTH_SPACE = 0x0019;
/** 고정폭 빈칸 (스펙 코드 31) */
export const CHAR_FIXED_WIDTH_SPACE_31 = 0x001f;

// ============================================================
// 컨트롤 ID (4바이트 ASCII 문자열 → big-endian u32)
// ============================================================

/**
 * 4바이트 ASCII 문자열을 u32 컨트롤 ID로 변환 (big-endian)
 *
 * HWP 파일에서 ctrl_id는 첫 문자가 MSB에 위치하는 big-endian 문자열 인코딩이다.
 * 예: "secd" -> 0x73656364 ('s'=MSB, 'd'=LSB)
 * 파일에서는 DWORD(LE)로 저장되므로 바이트 순서: [0x64, 0x63, 0x65, 0x73]
 */
function ctrlId(s: string): number {
  if (s.length !== 4) {
    throw new Error(`ctrlId requires exactly 4 characters, got "${s}"`);
  }
  return (
    ((s.charCodeAt(0) << 24) |
      (s.charCodeAt(1) << 16) |
      (s.charCodeAt(2) << 8) |
      s.charCodeAt(3)) >>>
    0
  );
}

/** 구역 정의 */
export const CTRL_SECTION_DEF = ctrlId('secd');
/** 단 정의 */
export const CTRL_COLUMN_DEF = ctrlId('cold');
/** 표 */
export const CTRL_TABLE = ctrlId('tbl ');
/** 수식 */
export const CTRL_EQUATION = ctrlId('eqed');
/** 그리기 개체 */
export const CTRL_GEN_SHAPE = ctrlId('gso ');
/** 그림 도형 (SHAPE_COMPONENT 내부 ctrl_id) */
export const SHAPE_PICTURE_ID = ctrlId('$pic');
/** 사각형 (SHAPE_COMPONENT 내부 ctrl_id) */
export const SHAPE_RECT_ID = ctrlId('$rec');
/** 직선 (SHAPE_COMPONENT 내부 ctrl_id) */
export const SHAPE_LINE_ID = ctrlId('$lin');
/** 타원 (SHAPE_COMPONENT 내부 ctrl_id) */
export const SHAPE_ELLIPSE_ID = ctrlId('$ell');
/** 다각형 (SHAPE_COMPONENT 내부 ctrl_id) */
export const SHAPE_POLYGON_ID = ctrlId('$pol');
/** 호 (SHAPE_COMPONENT 내부 ctrl_id) */
export const SHAPE_ARC_ID = ctrlId('$arc');
/** 곡선 (SHAPE_COMPONENT 내부 ctrl_id) */
export const SHAPE_CURVE_ID = ctrlId('$cur');
/** 연결선 (SHAPE_COMPONENT 내부 ctrl_id) */
export const SHAPE_CONNECTOR_ID = ctrlId('$col');
/** 머리말 */
export const CTRL_HEADER = ctrlId('head');
/** 꼬리말 */
export const CTRL_FOOTER = ctrlId('foot');
/** 각주 */
export const CTRL_FOOTNOTE = ctrlId('fn  ');
/** 미주 */
export const CTRL_ENDNOTE = ctrlId('en  ');
/** 자동 번호 */
export const CTRL_AUTO_NUMBER = ctrlId('atno');
/** 새 번호 */
export const CTRL_NEW_NUMBER = ctrlId('nwno');
/** 쪽 번호 위치 */
export const CTRL_PAGE_NUM_POS = ctrlId('pgnp');
/** 감추기 */
export const CTRL_PAGE_HIDE = ctrlId('pghd');
/** 찾아보기 표식 */
export const CTRL_INDEX_MARK = ctrlId('idxm');
/** 책갈피 */
export const CTRL_BOOKMARK = ctrlId('bokm');
/** 글자 겹침 */
export const CTRL_TCPS = ctrlId('tcps');
/** 양식 개체 */
export const CTRL_FORM = ctrlId('form');
/** 덧말 */
export const CTRL_CHAR_OVERLAP = ctrlId('tdut');
/** 숨은 설명 */
export const CTRL_HIDDEN_COMMENT = ctrlId('tcmt');

// ============================================================
// 필드 컨트롤 ID (% 접두어)
// ============================================================

/** 필드: 누름틀 */
export const FIELD_CLICKHERE = ctrlId('%clk');
/** 필드: 하이퍼링크 */
export const FIELD_HYPERLINK = ctrlId('%hlk');
/** 필드: 책갈피 */
export const FIELD_BOOKMARK = ctrlId('%bmk');
/** 필드: 현재 날짜/시간 */
export const FIELD_DATE = ctrlId('%dte');
/** 필드: 문서 날짜/시간 */
export const FIELD_DOCDATE = ctrlId('%ddt');
/** 필드: 파일 경로 */
export const FIELD_PATH = ctrlId('%pat');
/** 필드: 메일 머지 */
export const FIELD_MAILMERGE = ctrlId('%mmg');
/** 필드: 상호 참조 */
export const FIELD_CROSSREF = ctrlId('%xrf');
/** 필드: 표 계산식 */
export const FIELD_FORMULA = ctrlId('%fmu');
/** 필드: 문서 요약 */
export const FIELD_SUMMARY = ctrlId('%smr');
/** 필드: 사용자 정보 */
export const FIELD_USERINFO = ctrlId('%usr');
/** 필드: 메모 */
export const FIELD_MEMO = ctrlId('%%me');
/** 필드: 개인정보 보안 */
export const FIELD_PRIVATE_INFO = ctrlId('%cpr');
/** 필드: 차례 */
export const FIELD_TOC = ctrlId('%toc');
/** 필드: 알 수 없음 */
export const FIELD_UNKNOWN = ctrlId('%unk');

// ============================================================
// 유틸리티 함수
// ============================================================

/** ctrl_id가 필드 컨트롤인지 확인 (첫 바이트가 '%') */
export function isFieldCtrlId(id: number): boolean {
  return (id >>> 24) === 0x25; // '%' = 0x25
}

/** 태그 ID → 사람이 읽을 수 있는 이름 */
export function tagName(tagId: number): string {
  switch (tagId) {
    case HWPTAG_DOCUMENT_PROPERTIES:
      return 'DOCUMENT_PROPERTIES';
    case HWPTAG_ID_MAPPINGS:
      return 'ID_MAPPINGS';
    case HWPTAG_BIN_DATA:
      return 'BIN_DATA';
    case HWPTAG_FACE_NAME:
      return 'FACE_NAME';
    case HWPTAG_BORDER_FILL:
      return 'BORDER_FILL';
    case HWPTAG_CHAR_SHAPE:
      return 'CHAR_SHAPE';
    case HWPTAG_TAB_DEF:
      return 'TAB_DEF';
    case HWPTAG_NUMBERING:
      return 'NUMBERING';
    case HWPTAG_BULLET:
      return 'BULLET';
    case HWPTAG_PARA_SHAPE:
      return 'PARA_SHAPE';
    case HWPTAG_STYLE:
      return 'STYLE';
    case HWPTAG_DOC_DATA:
      return 'DOC_DATA';
    case HWPTAG_DISTRIBUTE_DOC_DATA:
      return 'DISTRIBUTE_DOC_DATA';
    case HWPTAG_COMPATIBLE_DOCUMENT:
      return 'COMPATIBLE_DOCUMENT';
    case HWPTAG_LAYOUT_COMPATIBILITY:
      return 'LAYOUT_COMPATIBILITY';
    case HWPTAG_TRACKCHANGE:
      return 'TRACKCHANGE';
    case HWPTAG_PARA_HEADER:
      return 'PARA_HEADER';
    case HWPTAG_PARA_TEXT:
      return 'PARA_TEXT';
    case HWPTAG_PARA_CHAR_SHAPE:
      return 'PARA_CHAR_SHAPE';
    case HWPTAG_PARA_LINE_SEG:
      return 'PARA_LINE_SEG';
    case HWPTAG_PARA_RANGE_TAG:
      return 'PARA_RANGE_TAG';
    case HWPTAG_CTRL_HEADER:
      return 'CTRL_HEADER';
    case HWPTAG_LIST_HEADER:
      return 'LIST_HEADER';
    case HWPTAG_PAGE_DEF:
      return 'PAGE_DEF';
    case HWPTAG_FOOTNOTE_SHAPE:
      return 'FOOTNOTE_SHAPE';
    case HWPTAG_PAGE_BORDER_FILL:
      return 'PAGE_BORDER_FILL';
    case HWPTAG_SHAPE_COMPONENT:
      return 'SHAPE_COMPONENT';
    case HWPTAG_TABLE:
      return 'TABLE';
    case HWPTAG_SHAPE_COMPONENT_LINE:
      return 'SHAPE_LINE';
    case HWPTAG_SHAPE_COMPONENT_RECTANGLE:
      return 'SHAPE_RECTANGLE';
    case HWPTAG_SHAPE_COMPONENT_ELLIPSE:
      return 'SHAPE_ELLIPSE';
    case HWPTAG_SHAPE_COMPONENT_ARC:
      return 'SHAPE_ARC';
    case HWPTAG_SHAPE_COMPONENT_POLYGON:
      return 'SHAPE_POLYGON';
    case HWPTAG_SHAPE_COMPONENT_CURVE:
      return 'SHAPE_CURVE';
    case HWPTAG_SHAPE_COMPONENT_OLE:
      return 'SHAPE_OLE';
    case HWPTAG_SHAPE_COMPONENT_PICTURE:
      return 'SHAPE_PICTURE';
    case HWPTAG_SHAPE_COMPONENT_CONTAINER:
      return 'SHAPE_CONTAINER';
    case HWPTAG_CTRL_DATA:
      return 'CTRL_DATA';
    case HWPTAG_EQEDIT:
      return 'EQEDIT';
    case HWPTAG_SHAPE_COMPONENT_TEXTART:
      return 'SHAPE_TEXTART';
    case HWPTAG_FORM_OBJECT:
      return 'FORM_OBJECT';
    case HWPTAG_MEMO_SHAPE:
      return 'MEMO_SHAPE';
    case HWPTAG_MEMO_LIST:
      return 'MEMO_LIST';
    case HWPTAG_FORBIDDEN_CHAR:
      return 'FORBIDDEN_CHAR';
    case HWPTAG_CHART_DATA:
      return 'CHART_DATA';
    default:
      return 'UNKNOWN';
  }
}

/** 컨트롤 ID → 사람이 읽을 수 있는 이름 */
export function ctrlName(ctrlIdValue: number): string {
  switch (ctrlIdValue) {
    case CTRL_SECTION_DEF:
      return 'SectionDef';
    case CTRL_COLUMN_DEF:
      return 'ColumnDef';
    case CTRL_TABLE:
      return 'Table';
    case CTRL_EQUATION:
      return 'Equation';
    case CTRL_GEN_SHAPE:
      return 'GenShape';
    case CTRL_HEADER:
      return 'Header';
    case CTRL_FOOTER:
      return 'Footer';
    case CTRL_FOOTNOTE:
      return 'Footnote';
    case CTRL_ENDNOTE:
      return 'Endnote';
    case CTRL_AUTO_NUMBER:
      return 'AutoNumber';
    case CTRL_NEW_NUMBER:
      return 'NewNumber';
    case CTRL_PAGE_NUM_POS:
      return 'PageNumPos';
    case CTRL_PAGE_HIDE:
      return 'PageHide';
    case CTRL_INDEX_MARK:
      return 'IndexMark';
    case CTRL_BOOKMARK:
      return 'Bookmark';
    case CTRL_TCPS:
      return 'Tcps';
    case CTRL_FORM:
      return 'Form';
    case CTRL_CHAR_OVERLAP:
      return 'CharOverlap';
    case CTRL_HIDDEN_COMMENT:
      return 'HiddenComment';
    default:
      return 'Unknown';
  }
}
