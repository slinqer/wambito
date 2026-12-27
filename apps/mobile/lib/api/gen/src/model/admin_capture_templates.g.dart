// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_capture_templates.dart';

// **************************************************************************
// BuiltValueGenerator
// **************************************************************************

class _$AdminCaptureTemplates extends AdminCaptureTemplates {
  @override
  final BuiltList<AdminCaptureTemplate> templates;

  factory _$AdminCaptureTemplates([void Function(AdminCaptureTemplatesBuilder)? updates]) =>
      (AdminCaptureTemplatesBuilder()..update(updates))._build();

  _$AdminCaptureTemplates._({required this.templates}) : super._();
  @override
  AdminCaptureTemplates rebuild(void Function(AdminCaptureTemplatesBuilder) updates) =>
      (toBuilder()..update(updates)).build();

  @override
  AdminCaptureTemplatesBuilder toBuilder() => AdminCaptureTemplatesBuilder()..replace(this);

  @override
  bool operator ==(Object other) {
    if (identical(other, this)) return true;
    return other is AdminCaptureTemplates && templates == other.templates;
  }

  @override
  int get hashCode {
    var _$hash = 0;
    _$hash = $jc(_$hash, templates.hashCode);
    _$hash = $jf(_$hash);
    return _$hash;
  }

  @override
  String toString() {
    return (newBuiltValueToStringHelper(
      r'AdminCaptureTemplates',
    )..add('templates', templates)).toString();
  }
}

class AdminCaptureTemplatesBuilder
    implements Builder<AdminCaptureTemplates, AdminCaptureTemplatesBuilder> {
  _$AdminCaptureTemplates? _$v;

  ListBuilder<AdminCaptureTemplate>? _templates;
  ListBuilder<AdminCaptureTemplate> get templates =>
      _$this._templates ??= ListBuilder<AdminCaptureTemplate>();
  set templates(ListBuilder<AdminCaptureTemplate>? templates) => _$this._templates = templates;

  AdminCaptureTemplatesBuilder() {
    AdminCaptureTemplates._defaults(this);
  }

  AdminCaptureTemplatesBuilder get _$this {
    final $v = _$v;
    if ($v != null) {
      _templates = $v.templates.toBuilder();
      _$v = null;
    }
    return this;
  }

  @override
  void replace(AdminCaptureTemplates other) {
    _$v = other as _$AdminCaptureTemplates;
  }

  @override
  void update(void Function(AdminCaptureTemplatesBuilder)? updates) {
    if (updates != null) updates(this);
  }

  @override
  AdminCaptureTemplates build() => _build();

  _$AdminCaptureTemplates _build() {
    _$AdminCaptureTemplates _$result;
    try {
      _$result = _$v ?? _$AdminCaptureTemplates._(templates: templates.build());
    } catch (_) {
      late String _$failedField;
      try {
        _$failedField = 'templates';
        templates.build();
      } catch (e) {
        throw BuiltValueNestedFieldError(r'AdminCaptureTemplates', _$failedField, e.toString());
      }
      rethrow;
    }
    replace(_$result);
    return _$result;
  }
}

// ignore_for_file: deprecated_member_use_from_same_package,type=lint
