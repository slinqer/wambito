//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:wambito/api/gen/src/model/profile_capture_templates_pulled_inner.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'profile_capture_templates.g.dart';

/// ProfileCaptureTemplates
///
/// Properties:
/// * [pulled]
@BuiltValue()
abstract class ProfileCaptureTemplates
    implements Built<ProfileCaptureTemplates, ProfileCaptureTemplatesBuilder> {
  @BuiltValueField(wireName: r'pulled')
  BuiltList<ProfileCaptureTemplatesPulledInner> get pulled;

  ProfileCaptureTemplates._();

  factory ProfileCaptureTemplates([void updates(ProfileCaptureTemplatesBuilder b)]) =
      _$ProfileCaptureTemplates;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(ProfileCaptureTemplatesBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<ProfileCaptureTemplates> get serializer =>
      _$ProfileCaptureTemplatesSerializer();
}

class _$ProfileCaptureTemplatesSerializer implements PrimitiveSerializer<ProfileCaptureTemplates> {
  @override
  final Iterable<Type> types = const [ProfileCaptureTemplates, _$ProfileCaptureTemplates];

  @override
  final String wireName = r'ProfileCaptureTemplates';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    ProfileCaptureTemplates object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'pulled';
    yield serializers.serialize(
      object.pulled,
      specifiedType: const FullType(BuiltList, [FullType(ProfileCaptureTemplatesPulledInner)]),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    ProfileCaptureTemplates object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required ProfileCaptureTemplatesBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'pulled':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [
              FullType(ProfileCaptureTemplatesPulledInner),
            ]),
          ) as BuiltList<ProfileCaptureTemplatesPulledInner>;
          result.pulled.replace(valueDes);
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  ProfileCaptureTemplates deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = ProfileCaptureTemplatesBuilder();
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
