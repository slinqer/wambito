// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'capture_template.dart';

// **************************************************************************
// BuiltValueGenerator
// **************************************************************************

const CaptureTemplateKindEnum _$captureTemplateKindEnum_expense = const CaptureTemplateKindEnum._(
  'expense',
);
const CaptureTemplateKindEnum _$captureTemplateKindEnum_income = const CaptureTemplateKindEnum._(
  'income',
);
const CaptureTemplateKindEnum _$captureTemplateKindEnum_ignore = const CaptureTemplateKindEnum._(
  'ignore',
);

CaptureTemplateKindEnum _$captureTemplateKindEnumValueOf(String name) {
  switch (name) {
    case 'expense':
      return _$captureTemplateKindEnum_expense;
    case 'income':
      return _$captureTemplateKindEnum_income;
    case 'ignore':
      return _$captureTemplateKindEnum_ignore;
    default:
      throw ArgumentError(name);
  }
}

final BuiltSet<CaptureTemplateKindEnum> _$captureTemplateKindEnumValues =
    BuiltSet<CaptureTemplateKindEnum>(const <CaptureTemplateKindEnum>[
      _$captureTemplateKindEnum_expense,
      _$captureTemplateKindEnum_income,
      _$captureTemplateKindEnum_ignore,
    ]);

Serializer<CaptureTemplateKindEnum> _$captureTemplateKindEnumSerializer =
    _$CaptureTemplateKindEnumSerializer();

class _$CaptureTemplateKindEnumSerializer implements PrimitiveSerializer<CaptureTemplateKindEnum> {
  static const Map<String, Object> _toWire = const <String, Object>{
    'expense': 'expense',
    'income': 'income',
    'ignore': 'ignore',
  };
  static const Map<Object, String> _fromWire = const <Object, String>{
    'expense': 'expense',
    'income': 'income',
    'ignore': 'ignore',
  };

  @override
  final Iterable<Type> types = const <Type>[CaptureTemplateKindEnum];
  @override
  final String wireName = 'CaptureTemplateKindEnum';

  @override
  Object serialize(
    Serializers serializers,
    CaptureTemplateKindEnum object, {
    FullType specifiedType = FullType.unspecified,
  }) => _toWire[object.name] ?? object.name;

  @override
  CaptureTemplateKindEnum deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) => CaptureTemplateKindEnum.valueOf(
    _fromWire[serialized] ?? (serialized is String ? serialized : ''),
  );
}

class _$CaptureTemplate extends CaptureTemplate {
  @override
  final String pattern;
  @override
  final CaptureTemplateKindEnum kind;

  factory _$CaptureTemplate([void Function(CaptureTemplateBuilder)? updates]) =>
      (CaptureTemplateBuilder()..update(updates))._build();

  _$CaptureTemplate._({required this.pattern, required this.kind}) : super._();
  @override
  CaptureTemplate rebuild(void Function(CaptureTemplateBuilder) updates) =>
      (toBuilder()..update(updates)).build();

  @override
  CaptureTemplateBuilder toBuilder() => CaptureTemplateBuilder()..replace(this);

  @override
  bool operator ==(Object other) {
    if (identical(other, this)) return true;
    return other is CaptureTemplate && pattern == other.pattern && kind == other.kind;
  }

  @override
  int get hashCode {
    var _$hash = 0;
    _$hash = $jc(_$hash, pattern.hashCode);
    _$hash = $jc(_$hash, kind.hashCode);
    _$hash = $jf(_$hash);
    return _$hash;
  }

  @override
  String toString() {
    return (newBuiltValueToStringHelper(r'CaptureTemplate')
          ..add('pattern', pattern)
          ..add('kind', kind))
        .toString();
  }
}

class CaptureTemplateBuilder implements Builder<CaptureTemplate, CaptureTemplateBuilder> {
  _$CaptureTemplate? _$v;

  String? _pattern;
  String? get pattern => _$this._pattern;
  set pattern(String? pattern) => _$this._pattern = pattern;

  CaptureTemplateKindEnum? _kind;
  CaptureTemplateKindEnum? get kind => _$this._kind;
  set kind(CaptureTemplateKindEnum? kind) => _$this._kind = kind;

  CaptureTemplateBuilder() {
    CaptureTemplate._defaults(this);
  }

  CaptureTemplateBuilder get _$this {
    final $v = _$v;
    if ($v != null) {
      _pattern = $v.pattern;
      _kind = $v.kind;
      _$v = null;
    }
    return this;
  }

  @override
  void replace(CaptureTemplate other) {
    _$v = other as _$CaptureTemplate;
  }

  @override
  void update(void Function(CaptureTemplateBuilder)? updates) {
    if (updates != null) updates(this);
  }

  @override
  CaptureTemplate build() => _build();

  _$CaptureTemplate _build() {
    final _$result =
        _$v ??
        _$CaptureTemplate._(
          pattern: BuiltValueNullFieldError.checkNotNull(pattern, r'CaptureTemplate', 'pattern'),
          kind: BuiltValueNullFieldError.checkNotNull(kind, r'CaptureTemplate', 'kind'),
        );
    replace(_$result);
    return _$result;
  }
}

// ignore_for_file: deprecated_member_use_from_same_package,type=lint
