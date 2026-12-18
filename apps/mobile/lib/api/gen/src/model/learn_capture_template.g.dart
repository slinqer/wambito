// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'learn_capture_template.dart';

// **************************************************************************
// BuiltValueGenerator
// **************************************************************************

class _$LearnCaptureTemplate extends LearnCaptureTemplate {
  @override
  final String package;
  @override
  final String text;

  factory _$LearnCaptureTemplate([void Function(LearnCaptureTemplateBuilder)? updates]) =>
      (LearnCaptureTemplateBuilder()..update(updates))._build();

  _$LearnCaptureTemplate._({required this.package, required this.text}) : super._();
  @override
  LearnCaptureTemplate rebuild(void Function(LearnCaptureTemplateBuilder) updates) =>
      (toBuilder()..update(updates)).build();

  @override
  LearnCaptureTemplateBuilder toBuilder() => LearnCaptureTemplateBuilder()..replace(this);

  @override
  bool operator ==(Object other) {
    if (identical(other, this)) return true;
    return other is LearnCaptureTemplate && package == other.package && text == other.text;
  }

  @override
  int get hashCode {
    var _$hash = 0;
    _$hash = $jc(_$hash, package.hashCode);
    _$hash = $jc(_$hash, text.hashCode);
    _$hash = $jf(_$hash);
    return _$hash;
  }

  @override
  String toString() {
    return (newBuiltValueToStringHelper(r'LearnCaptureTemplate')
          ..add('package', package)
          ..add('text', text))
        .toString();
  }
}

class LearnCaptureTemplateBuilder
    implements Builder<LearnCaptureTemplate, LearnCaptureTemplateBuilder> {
  _$LearnCaptureTemplate? _$v;

  String? _package;
  String? get package => _$this._package;
  set package(String? package) => _$this._package = package;

  String? _text;
  String? get text => _$this._text;
  set text(String? text) => _$this._text = text;

  LearnCaptureTemplateBuilder() {
    LearnCaptureTemplate._defaults(this);
  }

  LearnCaptureTemplateBuilder get _$this {
    final $v = _$v;
    if ($v != null) {
      _package = $v.package;
      _text = $v.text;
      _$v = null;
    }
    return this;
  }

  @override
  void replace(LearnCaptureTemplate other) {
    _$v = other as _$LearnCaptureTemplate;
  }

  @override
  void update(void Function(LearnCaptureTemplateBuilder)? updates) {
    if (updates != null) updates(this);
  }

  @override
  LearnCaptureTemplate build() => _build();

  _$LearnCaptureTemplate _build() {
    final _$result =
        _$v ??
        _$LearnCaptureTemplate._(
          package: BuiltValueNullFieldError.checkNotNull(
            package,
            r'LearnCaptureTemplate',
            'package',
          ),
          text: BuiltValueNullFieldError.checkNotNull(text, r'LearnCaptureTemplate', 'text'),
        );
    replace(_$result);
    return _$result;
  }
}

// ignore_for_file: deprecated_member_use_from_same_package,type=lint
