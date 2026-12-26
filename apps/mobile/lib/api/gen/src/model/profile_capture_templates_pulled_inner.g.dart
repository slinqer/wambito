// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'profile_capture_templates_pulled_inner.dart';

// **************************************************************************
// BuiltValueGenerator
// **************************************************************************

class _$ProfileCaptureTemplatesPulledInner extends ProfileCaptureTemplatesPulledInner {
  @override
  final String package;
  @override
  final String pattern;

  factory _$ProfileCaptureTemplatesPulledInner([
    void Function(ProfileCaptureTemplatesPulledInnerBuilder)? updates,
  ]) => (ProfileCaptureTemplatesPulledInnerBuilder()..update(updates))._build();

  _$ProfileCaptureTemplatesPulledInner._({required this.package, required this.pattern})
    : super._();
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
        pattern == other.pattern;
  }

  @override
  int get hashCode {
    var _$hash = 0;
    _$hash = $jc(_$hash, package.hashCode);
    _$hash = $jc(_$hash, pattern.hashCode);
    _$hash = $jf(_$hash);
    return _$hash;
  }

  @override
  String toString() {
    return (newBuiltValueToStringHelper(r'ProfileCaptureTemplatesPulledInner')
          ..add('package', package)
          ..add('pattern', pattern))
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

  ProfileCaptureTemplatesPulledInnerBuilder() {
    ProfileCaptureTemplatesPulledInner._defaults(this);
  }

  ProfileCaptureTemplatesPulledInnerBuilder get _$this {
    final $v = _$v;
    if ($v != null) {
      _package = $v.package;
      _pattern = $v.pattern;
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
        );
    replace(_$result);
    return _$result;
  }
}

// ignore_for_file: deprecated_member_use_from_same_package,type=lint
