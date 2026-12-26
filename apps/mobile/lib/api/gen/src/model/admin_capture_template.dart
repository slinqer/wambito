//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'admin_capture_template.g.dart';

/// AdminCaptureTemplate
///
/// Properties:
/// * [id]
/// * [package]
/// * [pattern]
/// * [kind]
/// * [status]
/// * [uses]
/// * [createdAt]
/// * [lastUsedAt]
@BuiltValue()
abstract class AdminCaptureTemplate
    implements Built<AdminCaptureTemplate, AdminCaptureTemplateBuilder> {
  @BuiltValueField(wireName: r'id')
  String get id;

  @BuiltValueField(wireName: r'package')
  String get package;

  @BuiltValueField(wireName: r'pattern')
  String get pattern;

  @BuiltValueField(wireName: r'kind')
  AdminCaptureTemplateKindEnum get kind;
  // enum kindEnum {  expense,  income,  ignore,  };

  @BuiltValueField(wireName: r'status')
  AdminCaptureTemplateStatusEnum get status;
  // enum statusEnum {  active,  pulled,  };

  @BuiltValueField(wireName: r'uses')
  int get uses;

  @BuiltValueField(wireName: r'createdAt')
  String get createdAt;

  @BuiltValueField(wireName: r'lastUsedAt')
  String get lastUsedAt;

  AdminCaptureTemplate._();

  factory AdminCaptureTemplate([void updates(AdminCaptureTemplateBuilder b)]) =
      _$AdminCaptureTemplate;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(AdminCaptureTemplateBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<AdminCaptureTemplate> get serializer => _$AdminCaptureTemplateSerializer();
}

class _$AdminCaptureTemplateSerializer implements PrimitiveSerializer<AdminCaptureTemplate> {
  @override
  final Iterable<Type> types = const [AdminCaptureTemplate, _$AdminCaptureTemplate];

  @override
  final String wireName = r'AdminCaptureTemplate';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    AdminCaptureTemplate object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'id';
    yield serializers.serialize(object.id, specifiedType: const FullType(String));
    yield r'package';
    yield serializers.serialize(object.package, specifiedType: const FullType(String));
    yield r'pattern';
    yield serializers.serialize(object.pattern, specifiedType: const FullType(String));
    yield r'kind';
    yield serializers.serialize(
      object.kind,
      specifiedType: const FullType(AdminCaptureTemplateKindEnum),
    );
    yield r'status';
    yield serializers.serialize(
      object.status,
      specifiedType: const FullType(AdminCaptureTemplateStatusEnum),
    );
    yield r'uses';
    yield serializers.serialize(object.uses, specifiedType: const FullType(int));
    yield r'createdAt';
    yield serializers.serialize(object.createdAt, specifiedType: const FullType(String));
    yield r'lastUsedAt';
    yield serializers.serialize(object.lastUsedAt, specifiedType: const FullType(String));
  }

  @override
  Object serialize(
    Serializers serializers,
    AdminCaptureTemplate object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required AdminCaptureTemplateBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'id':
          final valueDes =
              serializers.deserialize(value, specifiedType: const FullType(String)) as String;
          result.id = valueDes;
          break;
        case r'package':
          final valueDes =
              serializers.deserialize(value, specifiedType: const FullType(String)) as String;
          result.package = valueDes;
          break;
        case r'pattern':
          final valueDes =
              serializers.deserialize(value, specifiedType: const FullType(String)) as String;
          result.pattern = valueDes;
          break;
        case r'kind':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(AdminCaptureTemplateKindEnum),
          ) as AdminCaptureTemplateKindEnum;
          result.kind = valueDes;
          break;
        case r'status':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(AdminCaptureTemplateStatusEnum),
          ) as AdminCaptureTemplateStatusEnum;
          result.status = valueDes;
          break;
        case r'uses':
          final valueDes =
              serializers.deserialize(value, specifiedType: const FullType(int)) as int;
          result.uses = valueDes;
          break;
        case r'createdAt':
          final valueDes =
              serializers.deserialize(value, specifiedType: const FullType(String)) as String;
          result.createdAt = valueDes;
          break;
        case r'lastUsedAt':
          final valueDes =
              serializers.deserialize(value, specifiedType: const FullType(String)) as String;
          result.lastUsedAt = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  AdminCaptureTemplate deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = AdminCaptureTemplateBuilder();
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

class AdminCaptureTemplateKindEnum extends EnumClass {
  @BuiltValueEnumConst(wireName: r'expense')
  static const AdminCaptureTemplateKindEnum expense = _$adminCaptureTemplateKindEnum_expense;
  @BuiltValueEnumConst(wireName: r'income')
  static const AdminCaptureTemplateKindEnum income = _$adminCaptureTemplateKindEnum_income;
  @BuiltValueEnumConst(wireName: r'ignore')
  static const AdminCaptureTemplateKindEnum ignore = _$adminCaptureTemplateKindEnum_ignore;

  static Serializer<AdminCaptureTemplateKindEnum> get serializer =>
      _$adminCaptureTemplateKindEnumSerializer;

  const AdminCaptureTemplateKindEnum._(String name) : super(name);

  static BuiltSet<AdminCaptureTemplateKindEnum> get values => _$adminCaptureTemplateKindEnumValues;
  static AdminCaptureTemplateKindEnum valueOf(String name) =>
      _$adminCaptureTemplateKindEnumValueOf(name);
}

class AdminCaptureTemplateStatusEnum extends EnumClass {
  @BuiltValueEnumConst(wireName: r'active')
  static const AdminCaptureTemplateStatusEnum active = _$adminCaptureTemplateStatusEnum_active;
  @BuiltValueEnumConst(wireName: r'pulled')
  static const AdminCaptureTemplateStatusEnum pulled = _$adminCaptureTemplateStatusEnum_pulled;

  static Serializer<AdminCaptureTemplateStatusEnum> get serializer =>
      _$adminCaptureTemplateStatusEnumSerializer;

  const AdminCaptureTemplateStatusEnum._(String name) : super(name);

  static BuiltSet<AdminCaptureTemplateStatusEnum> get values =>
      _$adminCaptureTemplateStatusEnumValues;
  static AdminCaptureTemplateStatusEnum valueOf(String name) =>
      _$adminCaptureTemplateStatusEnumValueOf(name);
}
