//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:built_collection/built_collection.dart';
import 'package:built_value/built_value.dart';
import 'package:built_value/serializer.dart';

part 'capture_template.g.dart';

/// CaptureTemplate
///
/// Properties:
/// * [pattern]
/// * [kind]
@BuiltValue()
abstract class CaptureTemplate implements Built<CaptureTemplate, CaptureTemplateBuilder> {
  @BuiltValueField(wireName: r'pattern')
  String get pattern;

  @BuiltValueField(wireName: r'kind')
  CaptureTemplateKindEnum get kind;
  // enum kindEnum {  expense,  income,  ignore,  };

  CaptureTemplate._();

  factory CaptureTemplate([void updates(CaptureTemplateBuilder b)]) = _$CaptureTemplate;

  @BuiltValueHook(initializeBuilder: true)
  static void _defaults(CaptureTemplateBuilder b) => b;

  @BuiltValueSerializer(custom: true)
  static Serializer<CaptureTemplate> get serializer => _$CaptureTemplateSerializer();
}

class _$CaptureTemplateSerializer implements PrimitiveSerializer<CaptureTemplate> {
  @override
  final Iterable<Type> types = const [CaptureTemplate, _$CaptureTemplate];

  @override
  final String wireName = r'CaptureTemplate';

  Iterable<Object?> _serializeProperties(
    Serializers serializers,
    CaptureTemplate object, {
    FullType specifiedType = FullType.unspecified,
  }) sync* {
    yield r'pattern';
    yield serializers.serialize(object.pattern, specifiedType: const FullType(String));
    yield r'kind';
    yield serializers.serialize(
      object.kind,
      specifiedType: const FullType(CaptureTemplateKindEnum),
    );
  }

  @override
  Object serialize(
    Serializers serializers,
    CaptureTemplate object, {
    FullType specifiedType = FullType.unspecified,
  }) {
    return _serializeProperties(serializers, object, specifiedType: specifiedType).toList();
  }

  void _deserializeProperties(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
    required List<Object?> serializedList,
    required CaptureTemplateBuilder result,
    required List<Object?> unhandled,
  }) {
    for (var i = 0; i < serializedList.length; i += 2) {
      final key = serializedList[i] as String;
      final value = serializedList[i + 1];
      switch (key) {
        case r'pattern':
          final valueDes =
              serializers.deserialize(value, specifiedType: const FullType(String)) as String;
          result.pattern = valueDes;
          break;
        case r'kind':
          final valueDes = serializers.deserialize(
            value,
            specifiedType: const FullType(CaptureTemplateKindEnum),
          ) as CaptureTemplateKindEnum;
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
  CaptureTemplate deserialize(
    Serializers serializers,
    Object serialized, {
    FullType specifiedType = FullType.unspecified,
  }) {
    final result = CaptureTemplateBuilder();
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

class CaptureTemplateKindEnum extends EnumClass {
  @BuiltValueEnumConst(wireName: r'expense')
  static const CaptureTemplateKindEnum expense = _$captureTemplateKindEnum_expense;
  @BuiltValueEnumConst(wireName: r'income')
  static const CaptureTemplateKindEnum income = _$captureTemplateKindEnum_income;
  @BuiltValueEnumConst(wireName: r'ignore')
  static const CaptureTemplateKindEnum ignore = _$captureTemplateKindEnum_ignore;

  static Serializer<CaptureTemplateKindEnum> get serializer => _$captureTemplateKindEnumSerializer;

  const CaptureTemplateKindEnum._(String name) : super(name);

  static BuiltSet<CaptureTemplateKindEnum> get values => _$captureTemplateKindEnumValues;
  static CaptureTemplateKindEnum valueOf(String name) => _$captureTemplateKindEnumValueOf(name);
}
