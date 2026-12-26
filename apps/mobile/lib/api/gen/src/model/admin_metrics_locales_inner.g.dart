// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_metrics_locales_inner.dart';

// **************************************************************************
// BuiltValueGenerator
// **************************************************************************

class _$AdminMetricsLocalesInner extends AdminMetricsLocalesInner {
  @override
  final String locale;
  @override
  final int count;

  factory _$AdminMetricsLocalesInner([void Function(AdminMetricsLocalesInnerBuilder)? updates]) =>
      (AdminMetricsLocalesInnerBuilder()..update(updates))._build();

  _$AdminMetricsLocalesInner._({required this.locale, required this.count}) : super._();
  @override
  AdminMetricsLocalesInner rebuild(void Function(AdminMetricsLocalesInnerBuilder) updates) =>
      (toBuilder()..update(updates)).build();

  @override
  AdminMetricsLocalesInnerBuilder toBuilder() => AdminMetricsLocalesInnerBuilder()..replace(this);

  @override
  bool operator ==(Object other) {
    if (identical(other, this)) return true;
    return other is AdminMetricsLocalesInner && locale == other.locale && count == other.count;
  }

  @override
  int get hashCode {
    var _$hash = 0;
    _$hash = $jc(_$hash, locale.hashCode);
    _$hash = $jc(_$hash, count.hashCode);
    _$hash = $jf(_$hash);
    return _$hash;
  }

  @override
  String toString() {
    return (newBuiltValueToStringHelper(r'AdminMetricsLocalesInner')
          ..add('locale', locale)
          ..add('count', count))
        .toString();
  }
}

class AdminMetricsLocalesInnerBuilder
    implements Builder<AdminMetricsLocalesInner, AdminMetricsLocalesInnerBuilder> {
  _$AdminMetricsLocalesInner? _$v;

  String? _locale;
  String? get locale => _$this._locale;
  set locale(String? locale) => _$this._locale = locale;

  int? _count;
  int? get count => _$this._count;
  set count(int? count) => _$this._count = count;

  AdminMetricsLocalesInnerBuilder() {
    AdminMetricsLocalesInner._defaults(this);
  }

  AdminMetricsLocalesInnerBuilder get _$this {
    final $v = _$v;
    if ($v != null) {
      _locale = $v.locale;
      _count = $v.count;
      _$v = null;
    }
    return this;
  }

  @override
  void replace(AdminMetricsLocalesInner other) {
    _$v = other as _$AdminMetricsLocalesInner;
  }

  @override
  void update(void Function(AdminMetricsLocalesInnerBuilder)? updates) {
    if (updates != null) updates(this);
  }

  @override
  AdminMetricsLocalesInner build() => _build();

  _$AdminMetricsLocalesInner _build() {
    final _$result =
        _$v ??
        _$AdminMetricsLocalesInner._(
          locale: BuiltValueNullFieldError.checkNotNull(
            locale,
            r'AdminMetricsLocalesInner',
            'locale',
          ),
          count: BuiltValueNullFieldError.checkNotNull(count, r'AdminMetricsLocalesInner', 'count'),
        );
    replace(_$result);
    return _$result;
  }
}

// ignore_for_file: deprecated_member_use_from_same_package,type=lint
