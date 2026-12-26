//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:wambito/api/gen/src/model/admin_capture_template.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'admin_capture_templates.g.dart';

/// AdminCaptureTemplates
///
/// Properties:
/// * [templates]
@BuiltValue()
abstract class AdminCaptureTemplates
    implements Built<AdminCaptureTemplates, AdminCaptureTemplatesBuilder> {
  @BuiltValueField(wireName: r'templates')
  BuiltList<AdminCaptureTemplate> get templates;

  AdminCaptureTemplates._();

  factory AdminCaptureTemplates([void updates(AdminCaptureTemplatesBuilder b)]) =
      _$AdminCaptureTemplates;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(AdminCaptureTemplatesBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<AdminCaptureTemplates> get serializer => _$AdminCaptureTemplatesSerializer();
}

class _$AdminCaptureTemplatesSerializer implements PrimitiveSerializer<AdminCaptureTemplates> {
  @override
  final Iterable<Type> types = const [AdminCaptureTemplates, _$AdminCaptureTemplates];

  @override
  final String wireName = r'AdminCaptureTemplates';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    AdminCaptureTemplates object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'templates';
    yield serializers.serialize(
      object.templates,
      specifiedType: const FullType(BuiltList, [FullType(AdminCaptureTemplate)]),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    AdminCaptureTemplates object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required AdminCaptureTemplatesBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'templates':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(BuiltList, [FullType(AdminCaptureTemplate)]),
          ) as BuiltList<AdminCaptureTemplate>;
          result.templates.replace(valueDes);
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  AdminCaptureTemplates deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = AdminCaptureTemplatesBuilder();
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
