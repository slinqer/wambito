//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'admin_metrics_locales_inner.g.dart';

/// AdminMetricsLocalesInner
///
/// Properties:
/// * [locale]
/// * [count]
@BuiltValue()
abstract class AdminMetricsLocalesInner
    implements Built<AdminMetricsLocalesInner, AdminMetricsLocalesInnerBuilder> {
  @BuiltValueField(wireName: r'locale')
  String get locale;

  @BuiltValueField(wireName: r'count')
  int get count;

  AdminMetricsLocalesInner._();

  factory AdminMetricsLocalesInner([void updates(AdminMetricsLocalesInnerBuilder b)]) =
      _$AdminMetricsLocalesInner;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(AdminMetricsLocalesInnerBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<AdminMetricsLocalesInner> get serializer =>
      _$AdminMetricsLocalesInnerSerializer();
}

class _$AdminMetricsLocalesInnerSerializer
    implements PrimitiveSerializer<AdminMetricsLocalesInner> {
  @override
  final Iterable<Type> types = const [AdminMetricsLocalesInner, _$AdminMetricsLocalesInner];

  @override
  final String wireName = r'AdminMetricsLocalesInner';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    AdminMetricsLocalesInner object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'locale';
    yield serializers.serialize(object.locale, specifiedType: const FullType(String));
    yield r'count';
    yield serializers.serialize(object.count, specifiedType: const FullType(int));
  }

  @override
  Object serialize(
    Serializers serializers,
    AdminMetricsLocalesInner object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required AdminMetricsLocalesInnerBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'locale':
          final valueDes =
              serializers.deserialize(value, specifiedType: const FullType(String)) as String;
          result.locale = valueDes;
          break;
        case r'count':
          final valueDes =
              serializers.deserialize(value, specifiedType: const FullType(int)) as int;
          result.count = valueDes;
          break;
        default:
          unhandled.add(key);
          unhandled.add(value);
          break;
      }
    }
  }

  @override
  AdminMetricsLocalesInner deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = AdminMetricsLocalesInnerBuilder();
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
