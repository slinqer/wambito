//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'profile_capture_templates_pulled_inner.g.dart';

/// ProfileCaptureTemplatesPulledInner
///
/// Properties:
/// * [package]
/// * [pattern]
@BuiltValue()
abstract class ProfileCaptureTemplatesPulledInner
    implements
        Built<ProfileCaptureTemplatesPulledInner, ProfileCaptureTemplatesPulledInnerBuilder> {
  @BuiltValueField(wireName: r'package')
  String get package;

  @BuiltValueField(wireName: r'pattern')
  String get pattern;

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
