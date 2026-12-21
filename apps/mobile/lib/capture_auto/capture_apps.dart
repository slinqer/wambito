// The apps Wambi reads besides the built-in ones (spec 2026-12-07, 5.1 screens 1 to 4): the rows in
// "Captura automática" (the app's own icon, on/off, remove), "Agregar otro banco o app", its confirm
// sheet, Android's permission sheet and "Más sobre privacidad". Android only
// (`wambito/capture_apps`, CaptureAppsChannel.kt): where the channel is missing the lists are empty
// and nothing is drawn.
import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../l10n/app_localizations.dart';
import '../settings/settings_parts.dart';
import '../theme/text_styles.dart';
import '../theme/tokens.g.dart';
import '../ui/lk_icons.dart';
import '../ui/lk_theme.dart';
import '../ui/press_button.dart';
import '../ui/sheet.dart';
import '../ui/web_text_field.dart';

/// An app on the phone: its package, the name the phone gives it and, once added, whether Wambi
/// reads it (false while paused, and for an app not added).
typedef CaptureApp = ({String package, String label, bool on});

/// What Wambi learned on this phone (debug builds only): its templates per app, the notices still
/// waiting for an answer (masked) and how many shapes were answered «No enviar».
typedef Learned = ({
  List<({CaptureApp app, String pattern, String kind})> templates,
  List<({CaptureApp app, String masked})> waiting,
  int refused,
});

abstract interface class CaptureAppsPlatform {
  /// The apps added, by name.
  Future<List<CaptureApp>> added();

  /// The phone's launchable apps, by name.
  Future<List<CaptureApp>> installed();

  Future<void> add(String package);

  Future<void> remove(String package);

  /// Pauses an added app (off) or reads it again (on).
  Future<void> setOn(String package, bool on);

  /// The app's own icon (PNG), or null when it is not installed.
  Future<Uint8List?> icon(String package);

  Future<Learned> learned();

  /// «Olvidar»: drops one template; the next notice of its shape asks again.
  Future<void> forget(String package, String pattern);

  /// Debug builds: the built-in banks read with templates too, instead of their parsers.
  Future<bool> templatesOnly();

  Future<void> setTemplatesOnly(bool on);
}

class ChannelCaptureAppsPlatform implements CaptureAppsPlatform {
  const ChannelCaptureAppsPlatform();

  static const _channel = MethodChannel('wambito/capture_apps');

  static const _nothingLearned = (
    templates: <({CaptureApp app, String pattern, String kind})>[],
    waiting: <({CaptureApp app, String masked})>[],
    refused: 0,
  );

  static CaptureApp _app(Map<Object?, Object?> m) => (
    package: m['package'] as String? ?? '',
    label: m['label'] as String? ?? m['package'] as String? ?? '',
    on: m['on'] as bool? ?? false,
  );

  /// The channel's answer, or [fallback] where it is missing or fails.
  Future<T> _call<T>(String method, T fallback, [Map<String, Object?>? args]) async {
    try {
      return await _channel.invokeMethod<T>(method, args) ?? fallback;
    } on MissingPluginException {
      return fallback;
    } on PlatformException {
      return fallback;
    }
  }

  Future<List<CaptureApp>> _list(String method) async => [
    for (final item in (await _call<List<Object?>>(
      method,
      const [],
    )).whereType<Map<Object?, Object?>>())
      if (item['package'] is String) _app(item),
  ];

  @override
  Future<List<CaptureApp>> added() => _list('added');

  @override
  Future<List<CaptureApp>> installed() => _list('installed');

  @override
  Future<void> add(String package) => _call<void>('add', null, {'package': package});

  @override
  Future<void> remove(String package) => _call<void>('remove', null, {'package': package});

  @override
  Future<void> setOn(String package, bool on) =>
      _call<void>('setOn', null, {'package': package, 'on': on});

  @override
  Future<Uint8List?> icon(String package) => _call<Uint8List?>('icon', null, {'package': package});

  @override
  Future<Learned> learned() async {
    final raw = await _call<Map<Object?, Object?>>('learned', const {});
    if (raw.isEmpty) return _nothingLearned;
    List<Map<Object?, Object?>> list(String key) => [
      ...(raw[key] as List<Object?>? ?? const []).whereType<Map<Object?, Object?>>(),
    ];
    return (
      templates: [
        for (final m in list('templates'))
          (app: _app(m), pattern: m['pattern'] as String? ?? '', kind: m['kind'] as String? ?? ''),
      ],
      waiting: [
        for (final m in list('waiting')) (app: _app(m), masked: m['masked'] as String? ?? ''),
      ],
      refused: raw['refused'] as int? ?? 0,
    );
  }

  @override
  Future<void> forget(String package, String pattern) =>
      _call<void>('forget', null, {'package': package, 'pattern': pattern});

  @override
  Future<bool> templatesOnly() => _call<bool>('templatesOnly', false);

  @override
  Future<void> setTemplatesOnly(bool on) => _call<void>('setTemplatesOnly', null, {'on': on});
}

final captureAppsPlatformProvider = Provider<CaptureAppsPlatform>(
  (ref) => const ChannelCaptureAppsPlatform(),
);

/// Each app's icon, asked once per package.
final appIconProvider = FutureProvider.family<Uint8List?, String>(
  (ref, package) => ref.read(captureAppsPlatformProvider).icon(package),
);

/// The app's own icon at [size], or [fallback] while it loads or when the app is not installed.
class AppIcon extends ConsumerWidget {
  const AppIcon(this.package, {super.key, required this.fallback, this.size = 28});

  final String package;
  final Widget fallback;
  final double size;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final bytes = ref.watch(appIconProvider(package)).value;
    if (bytes == null) {
      return SizedBox.square(
        dimension: size,
        child: Center(child: fallback),
      );
    }
    return ClipRRect(
      borderRadius: BorderRadius.circular(size * 0.28),
      child: Image.memory(bytes, width: size, height: size, gaplessPlayback: true),
    );
  }
}

/// One sentence of a sheet with its icon in front (the mockup's `point`).
class _Point extends StatelessWidget {
  const _Point(this.icon, this.text, {this.color});

  final LkIconName icon;
  final String text;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final colors = context.lkColors;
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: WambitoTokens.space3,
      children: [
        Padding(
          padding: const EdgeInsets.only(top: 2),
          child: LkIcon(icon, size: 20, color: color ?? colors.good),
        ),
        Expanded(
          child: Text(text, style: LkText.body.copyWith(color: colors.ink)),
        ),
      ],
    );
  }
}

Widget _points(List<Widget> points) => Padding(
  padding: const EdgeInsets.only(top: WambitoTokens.space3),
  child: Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    spacing: WambitoTokens.space4,
    children: points,
  ),
);

/// "¿Quitar Nequi?": whether the person said "Quitar".
Future<bool> confirmRemoveApp(BuildContext context, CaptureApp app) async {
  final l10n = AppLocalizations.of(context);
  final colors = context.lkColors;
  final remove = await LkSheet.show<bool>(
    context,
    title: l10n.autoCaptureRemoveTitle(app.label),
    children: [
      Padding(
        padding: const EdgeInsets.only(top: WambitoTokens.space3),
        child: Text(l10n.autoCaptureRemoveBody, style: LkText.body.copyWith(color: colors.ink)),
      ),
    ],
    footer: [
      Builder(
        builder: (context) => PressButton.text(
          l10n.autoCaptureRemoveButton,
          key: const Key('autoCapture.remove.confirm'),
          tone: PressTone.danger,
          expanded: true,
          onPressed: () => Navigator.of(context).pop(true),
        ),
      ),
      Builder(
        builder: (context) => PressButton.text(
          l10n.cancel,
          key: const Key('autoCapture.remove.cancel'),
          tone: PressTone.secondary,
          expanded: true,
          onPressed: () => Navigator.of(context).pop(false),
        ),
      ),
    ],
  );
  return remove ?? false;
}

/// "Agregar banco": the phone's apps not in the list yet ([skip]), a search, and one tap to the
/// confirm sheet. The app the person added, or null.
Future<CaptureApp?> pickAppToAdd(
  BuildContext context,
  CaptureAppsPlatform platform, {
  required Set<String> skip,
}) async {
  final apps = [
    for (final app in await platform.installed())
      if (!skip.contains(app.package)) app,
  ];
  if (!context.mounted) return null;
  final picked = await LkSheet.show<CaptureApp>(
    context,
    title: AppLocalizations.of(context).autoCaptureAddTitle,
    children: [_AppPicker(apps: apps)],
  );
  if (picked == null || !context.mounted) return null;
  // shortcut: every app here is new to Wambi until the shared templates exist (phase 3).
  if (!await confirmAddApp(context, picked)) return null;
  await platform.add(picked.package);
  return picked;
}

/// "Agregar Nequi": what reading it means, then «Agregar». Whether the person said yes.
Future<bool> confirmAddApp(BuildContext context, CaptureApp app) async {
  final l10n = AppLocalizations.of(context);
  final colors = context.lkColors;
  final add = await LkSheet.show<bool>(
    context,
    title: l10n.autoCaptureAddConfirm(app.label),
    children: [
      Padding(
        padding: const EdgeInsets.only(top: WambitoTokens.space3),
        child: AppIcon(
          app.package,
          size: 48,
          fallback: LkIcon(LkIconName.coin, size: 32, color: colors.inkMuted),
        ),
      ),
      _points([
        _Point(LkIconName.shield, l10n.autoCaptureAddEncrypted),
        _Point(LkIconName.eyeOff, l10n.autoCaptureAddAmounts),
        _Point(LkIconName.wand, l10n.autoCaptureAddFirst, color: colors.gold),
      ]),
    ],
    footer: [
      Builder(
        builder: (context) => PressButton.text(
          l10n.autoCaptureAddButton,
          key: const Key('autoCapture.add.confirm'),
          expanded: true,
          onPressed: () => Navigator.of(context).pop(true),
        ),
      ),
      Builder(
        builder: (context) => PressButton.text(
          l10n.autoCapturePrivacyMore,
          key: const Key('autoCapture.add.privacy'),
          tone: PressTone.secondary,
          expanded: true,
          onPressed: () => unawaited(showCapturePrivacy(context)),
        ),
      ),
    ],
  );
  return add ?? false;
}

/// "Falta un permiso de Android", before the access screen: whether the person tapped
/// «Activar acceso».
Future<bool> askNotificationAccess(BuildContext context) async {
  final l10n = AppLocalizations.of(context);
  final colors = context.lkColors;
  final go = await LkSheet.show<bool>(
    context,
    title: l10n.autoCaptureAccessTitle,
    children: [
      Padding(
        padding: const EdgeInsets.only(top: WambitoTokens.space3),
        child: Text(l10n.autoCaptureAccessBody, style: LkText.body.copyWith(color: colors.ink)),
      ),
      _points([_Point(LkIconName.chat, l10n.autoCaptureAccessChats)]),
    ],
    footer: [
      Builder(
        builder: (context) => PressButton.text(
          l10n.autoCaptureExplainerConfirm,
          key: const Key('autoCapture.access.go'),
          expanded: true,
          onPressed: () => Navigator.of(context).pop(true),
        ),
      ),
      Builder(
        builder: (context) => PressButton.text(
          l10n.notNow,
          key: const Key('autoCapture.access.later'),
          tone: PressTone.secondary,
          expanded: true,
          onPressed: () => Navigator.of(context).pop(false),
        ),
      ),
    ],
  );
  return go ?? false;
}

/// "Privacidad": what automatic capture keeps and what leaves the phone.
Future<void> showCapturePrivacy(BuildContext context) {
  final l10n = AppLocalizations.of(context);
  final colors = context.lkColors;
  return LkSheet.show<void>(
    context,
    title: l10n.autoCapturePrivacyTitle,
    children: [
      _points([
        _Point(LkIconName.shield, l10n.autoCapturePrivacyEncrypted),
        _Point(LkIconName.eyeOff, l10n.autoCapturePrivacyAmounts),
        _Point(LkIconName.chat, l10n.autoCapturePrivacyChats),
        _Point(LkIconName.wand, l10n.autoCapturePrivacyNew, color: colors.gold),
      ]),
    ],
  );
}

class _AppPicker extends StatefulWidget {
  const _AppPicker({required this.apps});

  final List<CaptureApp> apps;

  @override
  State<_AppPicker> createState() => _AppPickerState();
}

class _AppPickerState extends State<_AppPicker> {
  final _query = TextEditingController();
  final _focus = FocusNode();

  @override
  void dispose() {
    _query.dispose();
    _focus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final colors = context.lkColors;
    final query = _query.text.trim().toLowerCase();
    final shown = [
      for (final app in widget.apps)
        if (query.isEmpty || app.label.toLowerCase().contains(query)) app,
    ];
    return Padding(
      padding: const EdgeInsets.only(top: WambitoTokens.space3),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: WambitoTokens.space3,
        children: [
          WebTextField(
            controller: _query,
            focusNode: _focus,
            fieldKey: const Key('autoCapture.add.search'),
            label: l10n.autoCaptureAddSearch,
            placeholder: l10n.autoCaptureAddSearch,
            leading: LkIcon(LkIconName.search, size: 18, color: colors.inkMuted),
            onChanged: (_) => setState(() {}),
          ),
          if (shown.isEmpty)
            Text(l10n.autoCaptureAddNone, style: LkText.body.copyWith(color: colors.inkMuted))
          else
            Text(
              l10n.autoCaptureAddOthers,
              style: LkText.body.copyWith(color: colors.inkMuted, fontWeight: FontWeight.w700),
            ),
          for (final app in shown)
            SettingsRow(
              key: Key('autoCapture.add.${app.package}'),
              icon: AppIcon(
                app.package,
                fallback: LkIcon(LkIconName.coin, size: 20, color: colors.inkMuted),
              ),
              title: app.label,
              trailing: RowCustom(LkIcon(LkIconName.plus, size: 20, color: colors.brand)),
              onTap: () => Navigator.of(context).pop(app),
            ),
        ],
      ),
    );
  }
}

/// «Lo que Wambi aprendió» (plan 0.12): debug builds only, in Spanish, never leaves the phone.
Future<void> showLearned(BuildContext context, CaptureAppsPlatform platform) async {
  final learned = await platform.learned();
  var templatesOnly = await platform.templatesOnly();
  if (!context.mounted) return;
  final colors = context.lkColors;
  final small = LkText.body.copyWith(color: colors.inkMuted);
  final bold = LkText.body.copyWith(fontWeight: FontWeight.w700);
  await LkSheet.show<void>(
    context,
    title: 'Lo que Wambi aprendió',
    children: [
      Padding(
        padding: const EdgeInsets.only(top: WambitoTokens.space3),
        child: StatefulBuilder(
          builder: (context, setState) => Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: WambitoTokens.space2,
            children: [
              SettingsRow(
                key: const Key('learned.templatesOnly'),
                icon: LkIcon(LkIconName.sliders, size: 20, color: colors.inkMuted),
                title: 'Leer también los bancos conocidos con plantillas',
                line: 'Sin sus lectores propios: Revolut, Google Wallet, ActivoBank',
                trailing: RowSwitch(
                  value: templatesOnly,
                  onChanged: (on) async {
                    await platform.setTemplatesOnly(on);
                    setState(() => templatesOnly = on);
                  },
                ),
              ),
              Text('Plantillas', style: bold),
              if (learned.templates.isEmpty) Text('Ninguna todavía', style: small),
              for (final t in learned.templates)
                SettingsRow(
                  key: Key('learned.${t.app.package}.${t.pattern.hashCode}'),
                  icon: AppIcon(
                    t.app.package,
                    fallback: LkIcon(LkIconName.coin, size: 20, color: colors.inkMuted),
                  ),
                  title: '${t.app.label} · ${t.kind}',
                  line: t.pattern,
                  trailing: RowTrash(
                    label: 'Olvidar',
                    buttonKey: Key('learned.${t.app.package}.${t.pattern.hashCode}.forget'),
                    onTap: () async {
                      await platform.forget(t.app.package, t.pattern);
                      setState(() => learned.templates.remove(t));
                    },
                  ),
                ),
              Text('Esperando respuesta', style: bold),
              if (learned.waiting.isEmpty) Text('Ninguno', style: small),
              for (final w in learned.waiting) Text('${w.app.label}: ${w.masked}', style: small),
              Text('Avisos con «No enviar»: ${learned.refused}', style: small),
            ],
          ),
        ),
      ),
    ],
  );
}
