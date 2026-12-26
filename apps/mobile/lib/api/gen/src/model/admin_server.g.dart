// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_server.dart';

// **************************************************************************
// BuiltValueGenerator
// **************************************************************************

class _$AdminServer extends AdminServer {
  @override
  final String address;
  @override
  final String? version;
  @override
  final bool newUsersEncrypted;
  @override
  final bool guestSignup;
  @override
  final bool assistantsEncrypted;
  @override
  final int adminCount;
  @override
  final bool ipLimited;

  factory _$AdminServer([void Function(AdminServerBuilder)? updates]) =>
      (AdminServerBuilder()..update(updates))._build();

  _$AdminServer._({
    required this.address,
    this.version,
    required this.newUsersEncrypted,
    required this.guestSignup,
    required this.assistantsEncrypted,
    required this.adminCount,
    required this.ipLimited,
  }) : super._();
  @override
  AdminServer rebuild(void Function(AdminServerBuilder) updates) =>
      (toBuilder()..update(updates)).build();

  @override
  AdminServerBuilder toBuilder() => AdminServerBuilder()..replace(this);

  @override
  bool operator ==(Object other) {
    if (identical(other, this)) return true;
    return other is AdminServer &&
        address == other.address &&
        version == other.version &&
        newUsersEncrypted == other.newUsersEncrypted &&
        guestSignup == other.guestSignup &&
        assistantsEncrypted == other.assistantsEncrypted &&
        adminCount == other.adminCount &&
        ipLimited == other.ipLimited;
  }

  @override
  int get hashCode {
    var _$hash = 0;
    _$hash = $jc(_$hash, address.hashCode);
    _$hash = $jc(_$hash, version.hashCode);
    _$hash = $jc(_$hash, newUsersEncrypted.hashCode);
    _$hash = $jc(_$hash, guestSignup.hashCode);
    _$hash = $jc(_$hash, assistantsEncrypted.hashCode);
    _$hash = $jc(_$hash, adminCount.hashCode);
    _$hash = $jc(_$hash, ipLimited.hashCode);
    _$hash = $jf(_$hash);
    return _$hash;
  }

  @override
  String toString() {
    return (newBuiltValueToStringHelper(r'AdminServer')
          ..add('address', address)
          ..add('version', version)
          ..add('newUsersEncrypted', newUsersEncrypted)
          ..add('guestSignup', guestSignup)
          ..add('assistantsEncrypted', assistantsEncrypted)
          ..add('adminCount', adminCount)
          ..add('ipLimited', ipLimited))
        .toString();
  }
}

class AdminServerBuilder implements Builder<AdminServer, AdminServerBuilder> {
  _$AdminServer? _$v;

  String? _address;
  String? get address => _$this._address;
  set address(String? address) => _$this._address = address;

  String? _version;
  String? get version => _$this._version;
  set version(String? version) => _$this._version = version;

  bool? _newUsersEncrypted;
  bool? get newUsersEncrypted => _$this._newUsersEncrypted;
  set newUsersEncrypted(bool? newUsersEncrypted) => _$this._newUsersEncrypted = newUsersEncrypted;

  bool? _guestSignup;
  bool? get guestSignup => _$this._guestSignup;
  set guestSignup(bool? guestSignup) => _$this._guestSignup = guestSignup;

  bool? _assistantsEncrypted;
  bool? get assistantsEncrypted => _$this._assistantsEncrypted;
  set assistantsEncrypted(bool? assistantsEncrypted) =>
      _$this._assistantsEncrypted = assistantsEncrypted;

  int? _adminCount;
  int? get adminCount => _$this._adminCount;
  set adminCount(int? adminCount) => _$this._adminCount = adminCount;

  bool? _ipLimited;
  bool? get ipLimited => _$this._ipLimited;
  set ipLimited(bool? ipLimited) => _$this._ipLimited = ipLimited;

  AdminServerBuilder() {
    AdminServer._defaults(this);
  }

  AdminServerBuilder get _$this {
    final $v = _$v;
    if ($v != null) {
      _address = $v.address;
      _version = $v.version;
      _newUsersEncrypted = $v.newUsersEncrypted;
      _guestSignup = $v.guestSignup;
      _assistantsEncrypted = $v.assistantsEncrypted;
      _adminCount = $v.adminCount;
      _ipLimited = $v.ipLimited;
      _$v = null;
    }
    return this;
  }

  @override
  void replace(AdminServer other) {
    _$v = other as _$AdminServer;
  }

  @override
  void update(void Function(AdminServerBuilder)? updates) {
    if (updates != null) updates(this);
  }

  @override
  AdminServer build() => _build();

  _$AdminServer _build() {
    final _$result =
        _$v ??
        _$AdminServer._(
          address: BuiltValueNullFieldError.checkNotNull(address, r'AdminServer', 'address'),
          version: version,
          newUsersEncrypted: BuiltValueNullFieldError.checkNotNull(
            newUsersEncrypted,
            r'AdminServer',
            'newUsersEncrypted',
          ),
          guestSignup: BuiltValueNullFieldError.checkNotNull(
            guestSignup,
            r'AdminServer',
            'guestSignup',
          ),
          assistantsEncrypted: BuiltValueNullFieldError.checkNotNull(
            assistantsEncrypted,
            r'AdminServer',
            'assistantsEncrypted',
          ),
          adminCount: BuiltValueNullFieldError.checkNotNull(
            adminCount,
            r'AdminServer',
            'adminCount',
          ),
          ipLimited: BuiltValueNullFieldError.checkNotNull(ipLimited, r'AdminServer', 'ipLimited'),
        );
    replace(_$result);
    return _$result;
  }
}

// ignore_for_file: deprecated_member_use_from_same_package,type=lint
