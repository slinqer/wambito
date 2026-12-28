//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'profile_capture_templates_pulled_inner.g.dart';

/// ProfileCaptureTemplatesPulledInner
///
/// Properties:
/// * [package]
/// * [pattern]
/// * [kind]
@BuiltValue()
abstract class ProfileCaptureTemplatesPulledInner
    implements
        Built<ProfileCaptureTemplatesPulledInner, ProfileCaptureTemplatesPulledInnerBuilder> {
  @BuiltValueField(wireName: r'package')
  String get package;

  @BuiltValueField(wireName: r'pattern')
  String get pattern;

  @BuiltValueField(wireName: r'kind')
  ProfileCaptureTemplatesPulledInnerKindEnum get kind;
  // enum kindEnum {  expense,  income,  ignore,  };

  ProfileCaptureTemplatesPulledInner._();

  factory ProfileCaptureTemplatesPulledInner([
    void updates(ProfileCaptureTemplatesPulledInnerBuilder b),
  ]) = _$ProfileCaptureTemplatesPulledInner;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(ProfileCaptureTemplatesPulledInnerBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<ProfileCaptureTemplatesPulledInner> get serializer =>
      _$ProfileCaptureTemplatesPulledInnerSerializer();
}

class _$ProfileCaptureTemplatesPulledInnerSerializer
    implements PrimitiveSerializer<ProfileCaptureTemplatesPulledInner> {
  @override
  final Iterable<Type> types = const [
    ProfileCaptureTemplatesPulledInner,
    _$ProfileCaptureTemplatesPulledInner,
  ];

  @override
  final String wireName = r'ProfileCaptureTemplatesPulledInner';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    ProfileCaptureTemplatesPulledInner object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'package';
    yield serializers.serialize(object.package, specifiedType: const FullType(String));
    yield r'pattern';
    yield serializers.serialize(object.pattern, specifiedType: const FullType(String));
    yield r'kind';
    yield serializers.serialize(
      object.kind,
      specifiedType: const FullType(ProfileCaptureTemplatesPulledInnerKindEnum),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    ProfileCaptureTemplatesPulledInner object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required ProfileCaptureTemplatesPulledInnerBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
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
            specifiedType: const FullType(ProfileCaptureTemplatesPulledInnerKindEnum),
          ) as ProfileCaptureTemplatesPulledInnerKindEnum;
          result.kind = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  ProfileCaptureTemplatesPulledInner deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = ProfileCaptureTemplatesPulledInnerBuilder();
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

class ProfileCaptureTemplatesPulledInnerKindEnum extends EnumClass {
  @BuiltValueEnumConst(wireName: r'expense')
  static const ProfileCaptureTemplatesPulledInnerKindEnum expense =
      _$profileCaptureTemplatesPulledInnerKindEnum_expense;
  @BuiltValueEnumConst(wireName: r'income')
  static const ProfileCaptureTemplatesPulledInnerKindEnum income =
      _$profileCaptureTemplatesPulledInnerKindEnum_income;
  @BuiltValueEnumConst(wireName: r'ignore')
  static const ProfileCaptureTemplatesPulledInnerKindEnum ignore =
      _$profileCaptureTemplatesPulledInnerKindEnum_ignore;

  static Serializer<ProfileCaptureTemplatesPulledInnerKindEnum> get serializer =>
      _$profileCaptureTemplatesPulledInnerKindEnumSerializer;

  const ProfileCaptureTemplatesPulledInnerKindEnum._(String name) : super(name);

  static BuiltSet<ProfileCaptureTemplatesPulledInnerKindEnum> get values =>
      _$profileCaptureTemplatesPulledInnerKindEnumValues;
  static ProfileCaptureTemplatesPulledInnerKindEnum valueOf(String name) =>
      _$profileCaptureTemplatesPulledInnerKindEnumValueOf(name);
}
