// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'profile_capture_templates_pulled_inner.dart';

// **************************************************************************
// BuiltValueGenerator
// **************************************************************************

const ProfileCaptureTemplatesPulledInnerKindEnum
_$profileCaptureTemplatesPulledInnerKindEnum_expense =
    const ProfileCaptureTemplatesPulledInnerKindEnum._('expense');
const ProfileCaptureTemplatesPulledInnerKindEnum
_$profileCaptureTemplatesPulledInnerKindEnum_income =
    const ProfileCaptureTemplatesPulledInnerKindEnum._('income');
const ProfileCaptureTemplatesPulledInnerKindEnum
_$profileCaptureTemplatesPulledInnerKindEnum_ignore =
    const ProfileCaptureTemplatesPulledInnerKindEnum._('ignore');

ProfileCaptureTemplatesPulledInnerKindEnum _$profileCaptureTemplatesPulledInnerKindEnumValueOf(
  String name,
) {
  switch (name) {
    case 'expense':
      return _$profileCaptureTemplatesPulledInnerKindEnum_expense;
    case 'income':
      return _$profileCaptureTemplatesPulledInnerKindEnum_income;
    case 'ignore':
      return _$profileCaptureTemplatesPulledInnerKindEnum_ignore;
    default:
      throw ArgumentError(name);
  }
}

final BuiltSet<ProfileCaptureTemplatesPulledInnerKindEnum>
_$profileCaptureTemplatesPulledInnerKindEnumValues =
    BuiltSet<ProfileCaptureTemplatesPulledInnerKindEnum>(
      const <ProfileCaptureTemplatesPulledInnerKindEnum>[
        _$profileCaptureTemplatesPulledInnerKindEnum_expense,
        _$profileCaptureTemplatesPulledInnerKindEnum_income,
        _$profileCaptureTemplatesPulledInnerKindEnum_ignore,
      ],
    );

Serializer<ProfileCaptureTemplatesPulledInnerKindEnum>
_$profileCaptureTemplatesPulledInnerKindEnumSerializer =
    _$ProfileCaptureTemplatesPulledInnerKindEnumSerializer();

class _$ProfileCaptureTemplatesPulledInnerKindEnumSerializer
    implements PrimitiveSerializer<ProfileCaptureTemplatesPulledInnerKindEnum> {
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
  final Iterable<Type> types = const <Type>[ProfileCaptureTemplatesPulledInnerKindEnum];
  @override
  final String wireName = 'ProfileCaptureTemplatesPulledInnerKindEnum';

  @override
  Object serialize(
    Serializers serializers,
    ProfileCaptureTemplatesPulledInnerKindEnum object, {
    FullType specifiedType = FullType.unspecified,
  }) => _toWire[object.name] ?? object.name;

  @override
  ProfileCaptureTemplatesPulledInnerKindEnum deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) => ProfileCaptureTemplatesPulledInnerKindEnum.valueOf(
    _fromWire[serialized] ?? (serialized is String ? serialized : ''),
  );
}

class _$ProfileCaptureTemplatesPulledInner extends ProfileCaptureTemplatesPulledInner {
  @override
  final String package;
  @override
  final String pattern;
  @override
  final ProfileCaptureTemplatesPulledInnerKindEnum kind;

  factory _$ProfileCaptureTemplatesPulledInner([
    void Function(ProfileCaptureTemplatesPulledInnerBuilder)? updates,
  ]) => (ProfileCaptureTemplatesPulledInnerBuilder()..update(updates))._build();

  _$ProfileCaptureTemplatesPulledInner._({
    required this.package,
    required this.pattern,
    required this.kind,
  }) : super._();
  @override
  ProfileCaptureTemplatesPulledInner rebuild(
    void Function(ProfileCaptureTemplatesPulledInnerBuilder) updates,
  ) => (toBuilder()..update(updates)).build();

  @override
  ProfileCaptureTemplatesPulledInnerBuilder toBuilder() =>
      ProfileCaptureTemplatesPulledInnerBuilder()..replace(this);

  @override
  bool operator ==(Object other) {
    if (identical(other, this)) return true;
    return other is ProfileCaptureTemplatesPulledInner &&
        package == other.package &&
        pattern == other.pattern &&
        kind == other.kind;
  }

  @override
  int get hashCode {
    var _$hash = 0;
    _$hash = $jc(_$hash, package.hashCode);
    _$hash = $jc(_$hash, pattern.hashCode);
    _$hash = $jc(_$hash, kind.hashCode);
    _$hash = $jf(_$hash);
    return _$hash;
  }

  @override
  String toString() {
    return (newBuiltValueToStringHelper(r'ProfileCaptureTemplatesPulledInner')
          ..add('package', package)
          ..add('pattern', pattern)
          ..add('kind', kind))
        .toString();
  }
}

class ProfileCaptureTemplatesPulledInnerBuilder
    implements
        Builder<ProfileCaptureTemplatesPulledInner, ProfileCaptureTemplatesPulledInnerBuilder> {
  _$ProfileCaptureTemplatesPulledInner? _$v;

  String? _package;
  String? get package => _$this._package;
  set package(String? package) => _$this._package = package;

  String? _pattern;
  String? get pattern => _$this._pattern;
  set pattern(String? pattern) => _$this._pattern = pattern;

  ProfileCaptureTemplatesPulledInnerKindEnum? _kind;
  ProfileCaptureTemplatesPulledInnerKindEnum? get kind => _$this._kind;
  set kind(ProfileCaptureTemplatesPulledInnerKindEnum? kind) => _$this._kind = kind;

  ProfileCaptureTemplatesPulledInnerBuilder() {
    ProfileCaptureTemplatesPulledInner._defaults(this);
  }

  ProfileCaptureTemplatesPulledInnerBuilder get _$this {
    final $v = _$v;
    if ($v != null) {
      _package = $v.package;
      _pattern = $v.pattern;
      _kind = $v.kind;
      _$v = null;
    }
    return this;
  }

  @override
  void replace(ProfileCaptureTemplatesPulledInner other) {
    _$v = other as _$ProfileCaptureTemplatesPulledInner;
  }

  @override
  void update(void Function(ProfileCaptureTemplatesPulledInnerBuilder)? updates) {
    if (updates != null) updates(this);
  }

  @override
  ProfileCaptureTemplatesPulledInner build() => _build();

  _$ProfileCaptureTemplatesPulledInner _build() {
    final _$result =
        _$v ??
        _$ProfileCaptureTemplatesPulledInner._(
          package: BuiltValueNullFieldError.checkNotNull(
            package,
            r'ProfileCaptureTemplatesPulledInner',
            'package',
          ),
          pattern: BuiltValueNullFieldError.checkNotNull(
            pattern,
            r'ProfileCaptureTemplatesPulledInner',
            'pattern',
          ),
          kind: BuiltValueNullFieldError.checkNotNull(
            kind,
            r'ProfileCaptureTemplatesPulledInner',
            'kind',
          ),
        );
    replace(_$result);
    return _$result;
  }
}

// ignore_for_file: deprecated_member_use_from_same_package,type=lint
