//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'learn_capture_template.g.dart';

/// LearnCaptureTemplate
///
/// Properties:
/// * [package]
/// * [text]
@BuiltValue()
abstract class LearnCaptureTemplate
    implements Built<LearnCaptureTemplate, LearnCaptureTemplateBuilder> {
  @BuiltValueField(wireName: r'package')
  String get package;

  @BuiltValueField(wireName: r'text')
  String get text;

  LearnCaptureTemplate._();

  factory LearnCaptureTemplate([void updates(LearnCaptureTemplateBuilder b)]) =
      _$LearnCaptureTemplate;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(LearnCaptureTemplateBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<LearnCaptureTemplate> get serializer => _$LearnCaptureTemplateSerializer();
}

class _$LearnCaptureTemplateSerializer implements PrimitiveSerializer<LearnCaptureTemplate> {
  @override
  final Iterable<Type> types = const [LearnCaptureTemplate, _$LearnCaptureTemplate];

  @override
  final String wireName = r'LearnCaptureTemplate';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    LearnCaptureTemplate object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'package';
    yield serializers.serialize(object.package, specifiedType: const FullType(String));
    yield r'text';
    yield serializers.serialize(object.text, specifiedType: const FullType(String));
  }

  @override
  Object serialize(
    Serializers serializers,
    LearnCaptureTemplate object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required LearnCaptureTemplateBuilder result,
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
        case r'text':
          final valueDes =
              serializers.deserialize(value, specifiedType: const FullType(String)) as String;
          result.text = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  LearnCaptureTemplate deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = LearnCaptureTemplateBuilder();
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
