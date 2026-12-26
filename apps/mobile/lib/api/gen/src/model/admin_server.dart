//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'admin_server.g.dart';

/// AdminServer
///
/// Properties:
/// * [address]
/// * [version]
/// * [newUsersEncrypted]
/// * [guestSignup]
/// * [assistantsEncrypted]
/// * [adminCount]
/// * [ipLimited]
@BuiltValue()
abstract class AdminServer implements Built<AdminServer, AdminServerBuilder> {
  @BuiltValueField(wireName: r'address')
  String get address;

  @BuiltValueField(wireName: r'version')
  String? get version;

  @BuiltValueField(wireName: r'newUsersEncrypted')
  bool get newUsersEncrypted;

  @BuiltValueField(wireName: r'guestSignup')
  bool get guestSignup;

  @BuiltValueField(wireName: r'assistantsEncrypted')
  bool get assistantsEncrypted;

  @BuiltValueField(wireName: r'adminCount')
  int get adminCount;

  @BuiltValueField(wireName: r'ipLimited')
  bool get ipLimited;

  AdminServer._();

  factory AdminServer([void updates(AdminServerBuilder b)]) = _$AdminServer;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(AdminServerBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<AdminServer> get serializer => _$AdminServerSerializer();
}

class _$AdminServerSerializer implements PrimitiveSerializer<AdminServer> {
  @override
  final Iterable<Type> types = const [AdminServer, _$AdminServer];

  @override
  final String wireName = r'AdminServer';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    AdminServer object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'address';
    yield serializers.serialize(object.address, specifiedType: const FullType(String));
    yield r'version';
    yield object.version == null
        ? null
        : serializers.serialize(object.version, specifiedType: const FullType.nullable(String));
    yield r'newUsersEncrypted';
    yield serializers.serialize(object.newUsersEncrypted, specifiedType: const FullType(bool));
    yield r'guestSignup';
    yield serializers.serialize(object.guestSignup, specifiedType: const FullType(bool));
    yield r'assistantsEncrypted';
    yield serializers.serialize(object.assistantsEncrypted, specifiedType: const FullType(bool));
    yield r'adminCount';
    yield serializers.serialize(object.adminCount, specifiedType: const FullType(int));
    yield r'ipLimited';
    yield serializers.serialize(object.ipLimited, specifiedType: const FullType(bool));
  }

  @override
  Object serialize(
    Serializers serializers,
    AdminServer object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required AdminServerBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'address':
          final valueDes =
              serializers.deserialize(value, specifiedType: const FullType(String)) as String;
          result.address = valueDes;
          break;
        case r'version':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType.nullable(String),
          ) as String?;
          if (valueDes == null) continue;
          result.version = valueDes;
          break;
        case r'newUsersEncrypted':
          final valueDes =
              serializers.deserialize(value, specifiedType: const FullType(bool)) as bool;
          result.newUsersEncrypted = valueDes;
          break;
        case r'guestSignup':
          final valueDes =
              serializers.deserialize(value, specifiedType: const FullType(bool)) as bool;
          result.guestSignup = valueDes;
          break;
        case r'assistantsEncrypted':
          final valueDes =
              serializers.deserialize(value, specifiedType: const FullType(bool)) as bool;
          result.assistantsEncrypted = valueDes;
          break;
        case r'adminCount':
          final valueDes =
              serializers.deserialize(value, specifiedType: const FullType(int)) as int;
          result.adminCount = valueDes;
          break;
        case r'ipLimited':
          final valueDes =
              serializers.deserialize(value, specifiedType: const FullType(bool)) as bool;
          result.ipLimited = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  AdminServer deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = AdminServerBuilder();
    final serializedList = (serialized as Iterable<Object?>).toList();
    final unhandled = <Object?>[];
    _deserializeProperties(
      serializers,
      serialized,
      specifiedType: specifiedType,
      serializedList: serializedList,
      unhandled: unhandled,
      result: result,
    );
    return result.build();
  }
}
