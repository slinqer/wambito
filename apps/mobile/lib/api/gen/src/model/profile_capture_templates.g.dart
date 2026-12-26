// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'profile_capture_templates.dart';

// **************************************************************************
// BuiltValueGenerator
// **************************************************************************

class _$ProfileCaptureTemplates extends ProfileCaptureTemplates {
  @override
  final BuiltList<ProfileCaptureTemplatesPulledInner> pulled;

  factory _$ProfileCaptureTemplates([void Function(ProfileCaptureTemplatesBuilder)? updates]) =>
      (ProfileCaptureTemplatesBuilder()..update(updates))._build();

  _$ProfileCaptureTemplates._({required this.pulled}) : super._();
  @override
  ProfileCaptureTemplates rebuild(void Function(ProfileCaptureTemplatesBuilder) updates) =>
      (toBuilder()..update(updates)).build();

  @override
  ProfileCaptureTemplatesBuilder toBuilder() => ProfileCaptureTemplatesBuilder()..replace(this);

  @override
  bool operator ==(Object other) {
    if (identical(other, this)) return true;
    return other is ProfileCaptureTemplates && pulled == other.pulled;
  }

  @override
  int get hashCode {
    var _$hash = 0;
    _$hash = $jc(_$hash, pulled.hashCode);
    _$hash = $jf(_$hash);
    return _$hash;
  }

  @override
  String toString() {
    return (newBuiltValueToStringHelper(
      r'ProfileCaptureTemplates',
    )..add('pulled', pulled)).toString();
  }
}

class ProfileCaptureTemplatesBuilder
    implements Builder<ProfileCaptureTemplates, ProfileCaptureTemplatesBuilder> {
  _$ProfileCaptureTemplates? _$v;

  ListBuilder<ProfileCaptureTemplatesPulledInner>? _pulled;
  ListBuilder<ProfileCaptureTemplatesPulledInner> get pulled =>
      _$this._pulled ??= ListBuilder<ProfileCaptureTemplatesPulledInner>();
  set pulled(ListBuilder<ProfileCaptureTemplatesPulledInner>? pulled) => _$this._pulled = pulled;

  ProfileCaptureTemplatesBuilder() {
    ProfileCaptureTemplates._defaults(this);
  }

  ProfileCaptureTemplatesBuilder get _$this {
    final $v = _$v;
    if ($v != null) {
      _pulled = $v.pulled.toBuilder();
      _$v = null;
    }
    return this;
  }

  @override
  void replace(ProfileCaptureTemplates other) {
    _$v = other as _$ProfileCaptureTemplates;
  }

  @override
  void update(void Function(ProfileCaptureTemplatesBuilder)? updates) {
    if (updates != null) updates(this);
  }

  @override
  ProfileCaptureTemplates build() => _build();

  _$ProfileCaptureTemplates _build() {
    _$ProfileCaptureTemplates _$result;
    try {
      _$result = _$v ?? _$ProfileCaptureTemplates._(pulled: pulled.build());
    } catch (_) {
      late String _$failedField;
      try {
        _$failedField = 'pulled';
        pulled.build();
      } catch (e) {
        throw BuiltValueNestedFieldError(r'ProfileCaptureTemplates', _$failedField, e.toString());
      }
      rethrow;
    }
    replace(_$result);
    return _$result;
  }
}

// ignore_for_file: deprecated_member_use_from_same_package,type=lint
