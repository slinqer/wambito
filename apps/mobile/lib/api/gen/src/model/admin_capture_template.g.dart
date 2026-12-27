// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_capture_template.dart';

// **************************************************************************
// BuiltValueGenerator
// **************************************************************************

const AdminCaptureTemplateKindEnum _$adminCaptureTemplateKindEnum_expense =
    const AdminCaptureTemplateKindEnum._('expense');
const AdminCaptureTemplateKindEnum _$adminCaptureTemplateKindEnum_income =
    const AdminCaptureTemplateKindEnum._('income');
const AdminCaptureTemplateKindEnum _$adminCaptureTemplateKindEnum_ignore =
    const AdminCaptureTemplateKindEnum._('ignore');

AdminCaptureTemplateKindEnum _$adminCaptureTemplateKindEnumValueOf(String name) {
  switch (name) {
    case 'expense':
      return _$adminCaptureTemplateKindEnum_expense;
    case 'income':
      return _$adminCaptureTemplateKindEnum_income;
    case 'ignore':
      return _$adminCaptureTemplateKindEnum_ignore;
    default:
      throw ArgumentError(name);
  }
}

final BuiltSet<AdminCaptureTemplateKindEnum> _$adminCaptureTemplateKindEnumValues =
    BuiltSet<AdminCaptureTemplateKindEnum>(const <AdminCaptureTemplateKindEnum>[
      _$adminCaptureTemplateKindEnum_expense,
      _$adminCaptureTemplateKindEnum_income,
      _$adminCaptureTemplateKindEnum_ignore,
    ]);

const AdminCaptureTemplateStatusEnum _$adminCaptureTemplateStatusEnum_active =
    const AdminCaptureTemplateStatusEnum._('active');
const AdminCaptureTemplateStatusEnum _$adminCaptureTemplateStatusEnum_pulled =
    const AdminCaptureTemplateStatusEnum._('pulled');

AdminCaptureTemplateStatusEnum _$adminCaptureTemplateStatusEnumValueOf(String name) {
  switch (name) {
    case 'active':
      return _$adminCaptureTemplateStatusEnum_active;
    case 'pulled':
      return _$adminCaptureTemplateStatusEnum_pulled;
    default:
      throw ArgumentError(name);
  }
}

final BuiltSet<AdminCaptureTemplateStatusEnum> _$adminCaptureTemplateStatusEnumValues =
    BuiltSet<AdminCaptureTemplateStatusEnum>(const <AdminCaptureTemplateStatusEnum>[
      _$adminCaptureTemplateStatusEnum_active,
      _$adminCaptureTemplateStatusEnum_pulled,
    ]);

Serializer<AdminCaptureTemplateKindEnum> _$adminCaptureTemplateKindEnumSerializer =
    _$AdminCaptureTemplateKindEnumSerializer();
Serializer<AdminCaptureTemplateStatusEnum> _$adminCaptureTemplateStatusEnumSerializer =
    _$AdminCaptureTemplateStatusEnumSerializer();

class _$AdminCaptureTemplateKindEnumSerializer
    implements PrimitiveSerializer<AdminCaptureTemplateKindEnum> {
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
  final Iterable<Type> types = const <Type>[AdminCaptureTemplateKindEnum];
  @override
  final String wireName = 'AdminCaptureTemplateKindEnum';

  @override
  Object serialize(
    Serializers serializers,
    AdminCaptureTemplateKindEnum object, {
    FullType specifiedType = FullType.unspecified,
  }) => _toWire[object.name] ?? object.name;

  @override
  AdminCaptureTemplateKindEnum deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) => AdminCaptureTemplateKindEnum.valueOf(
    _fromWire[serialized] ?? (serialized is String ? serialized : ''),
  );
}

class _$AdminCaptureTemplateStatusEnumSerializer
    implements PrimitiveSerializer<AdminCaptureTemplateStatusEnum> {
  static const Map<String, Object> _toWire = const <String, Object>{
    'active': 'active',
    'pulled': 'pulled',
  };
  static const Map<Object, String> _fromWire = const <Object, String>{
    'active': 'active',
    'pulled': 'pulled',
  };

  @override
  final Iterable<Type> types = const <Type>[AdminCaptureTemplateStatusEnum];
  @override
  final String wireName = 'AdminCaptureTemplateStatusEnum';

  @override
  Object serialize(
    Serializers serializers,
    AdminCaptureTemplateStatusEnum object, {
    FullType specifiedType = FullType.unspecified,
  }) => _toWire[object.name] ?? object.name;

  @override
  AdminCaptureTemplateStatusEnum deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) => AdminCaptureTemplateStatusEnum.valueOf(
    _fromWire[serialized] ?? (serialized is String ? serialized : ''),
  );
}

class _$AdminCaptureTemplate extends AdminCaptureTemplate {
  @override
  final String id;
  @override
  final String package;
  @override
  final String pattern;
  @override
  final AdminCaptureTemplateKindEnum kind;
  @override
  final AdminCaptureTemplateStatusEnum status;
  @override
  final int uses;
  @override
  final String createdAt;
  @override
  final String lastUsedAt;

  factory _$AdminCaptureTemplate([void Function(AdminCaptureTemplateBuilder)? updates]) =>
      (AdminCaptureTemplateBuilder()..update(updates))._build();

  _$AdminCaptureTemplate._({
    required this.id,
    required this.package,
    required this.pattern,
    required this.kind,
    required this.status,
    required this.uses,
    required this.createdAt,
    required this.lastUsedAt,
  }) : super._();
  @override
  AdminCaptureTemplate rebuild(void Function(AdminCaptureTemplateBuilder) updates) =>
      (toBuilder()..update(updates)).build();

  @override
  AdminCaptureTemplateBuilder toBuilder() => AdminCaptureTemplateBuilder()..replace(this);

  @override
  bool operator ==(Object other) {
    if (identical(other, this)) return true;
    return other is AdminCaptureTemplate &&
        id == other.id &&
        package == other.package &&
        pattern == other.pattern &&
        kind == other.kind &&
        status == other.status &&
        uses == other.uses &&
        createdAt == other.createdAt &&
        lastUsedAt == other.lastUsedAt;
  }

  @override
  int get hashCode {
    var _$hash = 0;
    _$hash = $jc(_$hash, id.hashCode);
    _$hash = $jc(_$hash, package.hashCode);
    _$hash = $jc(_$hash, pattern.hashCode);
    _$hash = $jc(_$hash, kind.hashCode);
    _$hash = $jc(_$hash, status.hashCode);
    _$hash = $jc(_$hash, uses.hashCode);
    _$hash = $jc(_$hash, createdAt.hashCode);
    _$hash = $jc(_$hash, lastUsedAt.hashCode);
    _$hash = $jf(_$hash);
    return _$hash;
  }

  @override
  String toString() {
    return (newBuiltValueToStringHelper(r'AdminCaptureTemplate')
          ..add('id', id)
          ..add('package', package)
          ..add('pattern', pattern)
          ..add('kind', kind)
          ..add('status', status)
          ..add('uses', uses)
          ..add('createdAt', createdAt)
          ..add('lastUsedAt', lastUsedAt))
        .toString();
  }
}

class AdminCaptureTemplateBuilder
    implements Builder<AdminCaptureTemplate, AdminCaptureTemplateBuilder> {
  _$AdminCaptureTemplate? _$v;

  String? _id;
  String? get id => _$this._id;
  set id(String? id) => _$this._id = id;

  String? _package;
  String? get package => _$this._package;
  set package(String? package) => _$this._package = package;

  String? _pattern;
  String? get pattern => _$this._pattern;
  set pattern(String? pattern) => _$this._pattern = pattern;

  AdminCaptureTemplateKindEnum? _kind;
  AdminCaptureTemplateKindEnum? get kind => _$this._kind;
  set kind(AdminCaptureTemplateKindEnum? kind) => _$this._kind = kind;

  AdminCaptureTemplateStatusEnum? _status;
  AdminCaptureTemplateStatusEnum? get status => _$this._status;
  set status(AdminCaptureTemplateStatusEnum? status) => _$this._status = status;

  int? _uses;
  int? get uses => _$this._uses;
  set uses(int? uses) => _$this._uses = uses;

  String? _createdAt;
  String? get createdAt => _$this._createdAt;
  set createdAt(String? createdAt) => _$this._createdAt = createdAt;

  String? _lastUsedAt;
  String? get lastUsedAt => _$this._lastUsedAt;
  set lastUsedAt(String? lastUsedAt) => _$this._lastUsedAt = lastUsedAt;

  AdminCaptureTemplateBuilder() {
    AdminCaptureTemplate._defaults(this);
  }

  AdminCaptureTemplateBuilder get _$this {
    final $v = _$v;
    if ($v != null) {
      _id = $v.id;
      _package = $v.package;
      _pattern = $v.pattern;
      _kind = $v.kind;
      _status = $v.status;
      _uses = $v.uses;
      _createdAt = $v.createdAt;
      _lastUsedAt = $v.lastUsedAt;
      _$v = null;
    }
    return this;
  }

  @override
  void replace(AdminCaptureTemplate other) {
    _$v = other as _$AdminCaptureTemplate;
  }

  @override
  void update(void Function(AdminCaptureTemplateBuilder)? updates) {
    if (updates != null) updates(this);
  }

  @override
  AdminCaptureTemplate build() => _build();

  _$AdminCaptureTemplate _build() {
    final _$result =
        _$v ??
        _$AdminCaptureTemplate._(
          id: BuiltValueNullFieldError.checkNotNull(id, r'AdminCaptureTemplate', 'id'),
          package: BuiltValueNullFieldError.checkNotNull(
            package,
            r'AdminCaptureTemplate',
            'package',
          ),
          pattern: BuiltValueNullFieldError.checkNotNull(
            pattern,
            r'AdminCaptureTemplate',
            'pattern',
          ),
          kind: BuiltValueNullFieldError.checkNotNull(kind, r'AdminCaptureTemplate', 'kind'),
          status: BuiltValueNullFieldError.checkNotNull(status, r'AdminCaptureTemplate', 'status'),
          uses: BuiltValueNullFieldError.checkNotNull(uses, r'AdminCaptureTemplate', 'uses'),
          createdAt: BuiltValueNullFieldError.checkNotNull(
            createdAt,
            r'AdminCaptureTemplate',
            'createdAt',
          ),
          lastUsedAt: BuiltValueNullFieldError.checkNotNull(
            lastUsedAt,
            r'AdminCaptureTemplate',
            'lastUsedAt',
          ),
        );
    replace(_$result);
    return _$result;
  }
}

// ignore_for_file: deprecated_member_use_from_same_package,type=lint
