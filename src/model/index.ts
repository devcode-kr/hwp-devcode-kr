/**
 * HWP 문서 모델 - 모든 타입 re-export
 */

export type {
  HwpUnit,
  SHwpUnit,
  HwpUnit16,
  ColorRef,
  Point,
  Rect,
  Padding,
} from './types';

export {
  UnderlineType,
  HeadType,
  Alignment,
  LineSpacingType,
  BorderLineType,
  FillType,
  ImageFillMode,
} from './style';
export type {
  Font,
  CharShape,
  ParaShape,
  Numbering,
  NumberingHead,
  Bullet,
  TabDef,
  TabItem,
  Style,
  BorderFill,
  BorderLine,
  DiagonalLine,
  Fill,
  SolidFill,
  GradientFill,
  ImageFill,
  ShapeBorderLine,
} from './style';

export { BindingMethod, ColumnType, ColumnDirection } from './page';
export type {
  PageDef,
  PageBorderFill,
  ColumnDef,
  PageAreas,
} from './page';

export { BinDataType, BinDataCompression, BinDataStatus } from './bin-data';
export type { BinData, BinDataContent } from './bin-data';

export {
  NumberFormat,
  FootnoteNumbering,
  FootnotePlacement,
} from './footnote';
export type { Footnote, Endnote, FootnoteShape } from './footnote';

export { HeaderFooterApply } from './header-footer';
export type { Header, Footer, MasterPage } from './header-footer';

export {
  VertRelTo,
  VertAlign,
  HorzRelTo,
  HorzAlign,
  SizeCriterion,
  TextWrap,
  LinkLineType,
  CaptionDirection,
  CaptionVertAlign,
} from './shape';
export type {
  CommonObjAttr,
  ShapeComponentAttr,
  DrawingObjAttr,
  TextBox,
  Caption,
  ConnectorControlPoint,
  ConnectorData,
  LineShape,
  RectangleShape,
  EllipseShape,
  ArcShape,
  PolygonShape,
  CurveShape,
  GroupShape,
  ShapeObject,
} from './shape';

export { ImageEffect, ImageFormat } from './image';
export type {
  Picture,
  CropInfo,
  ImageAttr,
  ImageData,
} from './image';

export { AutoNumberType, FieldType, FormType } from './control';
export type {
  Control,
  Equation,
  AutoNumber,
  NewNumber,
  PageNumberPos,
  Bookmark,
  Hyperlink,
  Ruby,
  CharOverlap,
  PageHide,
  HiddenComment,
  Field,
  FormObject,
  UnknownControl,
} from './control';

export { TablePageBreak, VerticalAlign } from './table';
export type { Table, Cell, TableZone } from './table';

export { ColumnBreakType } from './paragraph';
export type {
  NumberingRestart,
  Paragraph,
  CharShapeRef,
  LineSeg,
  RangeTag,
  FieldRange,
} from './paragraph';

export { PreviewImageFormat } from './document';
export type {
  Document,
  Section,
  SectionDef,
  DocInfo,
  DocProperties,
  FileHeader,
  HwpVersion,
  Preview,
  PreviewImage,
} from './document';
