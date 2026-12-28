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
import 'package:intl/intl.dart' show DateFormat;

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

/// A template a phone must forget (`GET /v1/me` `captureTemplates.pulled`).
typedef PulledTemplate = ({String package, String pattern, String kind});

/// A bank's notice Wambi read: [text] is exactly what left the phone when [sent] (its numbers
/// hidden), else the notice as it arrived, which stayed.
typedef LoggedNotice = ({String package, String label, String text, DateTime at, bool sent});

abstract interface class CaptureAppsPlatform {
  /// Whether the signed-in account learns to read new notices. Without it the phone reads only the
  /// built-in banks, and none of this is drawn.
  Future<bool> templates();

  /// What `GET /v1/me` says of it; [on] false also deletes what was learned and the log.
  Future<void> setTemplates(bool on, List<PulledTemplate> pulled);

  /// The notices of the last 7 days, newest first.
  Future<List<LoggedNotice>> log();

  /// The apps added, by name.
  Future<List<CaptureApp>> added();

  /// The phone's launchable apps, by name.
  Future<List<CaptureApp>> installed();

  Future<void> add(String package);

  Future<void> remove(String package);

  /// Pauses an added app (off) or reads it again (on).
  Future<void> setOn(String package, bool on);

  /// The banks listed from the start that the person removed from the list.
  Future<Set<String>> hidden();

  Future<void> setHidden(String package, bool hidden);

  /// The app's own icon (PNG), or null when it is not installed.
  Future<Uint8List?> icon(String package);
}

class ChannelCaptureAppsPlatform implements CaptureAppsPlatform {
  const ChannelCaptureAppsPlatform();

  static const _channel = MethodChannel('wambito/capture_apps');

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

  @override
  Future<bool> templates() => _call<bool>('templates', false);

  @override
  Future<void> setTemplates(bool on, List<PulledTemplate> pulled) =>
      _call<void>('setTemplates', null, {
        'on': on,
        'pulled': [
          for (final t in pulled) {'package': t.package, 'pattern': t.pattern, 'kind': t.kind},
        ],
      });

  @override
  Future<List<LoggedNotice>> log() async => [
    for (final m in (await _call<List<Object?>>(
      'log',
      const [],
    )).whereType<Map<Object?, Object?>>())
      (
        package: m['package']! as String,
        label: m['label']! as String,
        text: m['text']! as String,
        at: DateTime.fromMillisecondsSinceEpoch(m['at']! as int),
        sent: m['sent']! as bool,
      ),
  ];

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
  Future<Set<String>> hidden() async =>
      (await _call<List<Object?>>('hidden', const [])).whereType<String>().toSet();

  @override
  Future<void> setHidden(String package, bool hidden) =>
      _call<void>('setHidden', null, {'package': package, 'hidden': hidden});

  @override
  Future<Uint8List?> icon(String package) => _call<Uint8List?>('icon', null, {'package': package});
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

/// "Agregar banco": [known] (the listed banks the person removed) under «Wambi ya las conoce», the
/// phone's other apps not in the list ([skip]), a search, and one tap to the confirm sheet. The app
/// the person said «Agregar» to, or null; the caller adds it.
Future<CaptureApp?> pickAppToAdd(
  BuildContext context,
  CaptureAppsPlatform platform, {
  required Set<String> skip,
  List<CaptureApp> known = const [],
}) async {
  final apps = [
    for (final app in await platform.installed())
      if (!skip.contains(app.package)) app,
  ];
  if (!context.mounted) return null;
  final picked = await LkSheet.show<CaptureApp>(
    context,
    title: AppLocalizations.of(context).autoCaptureAddTitle,
    children: [_AppPicker(known: known, apps: apps)],
  );
  if (picked == null || !context.mounted) return null;
  // shortcut: every app reads as new to Wambi here until the shared templates say which ones it
  // knows (phase 3).
  if (!await confirmAddApp(context, picked)) return null;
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

/// "Avisos de tus bancos": first what left the phone, word for word, then what stayed.
Future<void> showNoticeLog(BuildContext context, CaptureAppsPlatform platform) async {
  final log = await platform.log();
  if (!context.mounted) return;
  final l10n = AppLocalizations.of(context);
  final colors = context.lkColors;
  final muted = LkText.body.copyWith(color: colors.inkMuted);
  List<Widget> group(String title, String about, String none, Iterable<LoggedNotice> notices) => [
    Semantics(
      header: true,
      child: Text(
        title,
        style: LkText.body.copyWith(color: colors.ink, fontWeight: FontWeight.w700),
      ),
    ),
    Text(notices.isEmpty ? none : about, style: muted),
    for (final notice in notices)
      Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        spacing: WambitoTokens.space3,
        children: [
          AppIcon(
            notice.package,
            fallback: LkIcon(LkIconName.coin, size: 20, color: colors.inkMuted),
          ),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  '${notice.label} · ${DateFormat.MMMd(l10n.localeName).add_Hm().format(notice.at)}',
                  style: LkText.label.copyWith(color: colors.inkMuted),
                ),
                Text(notice.text, style: LkText.body.copyWith(color: colors.ink)),
              ],
            ),
          ),
        ],
      ),
  ];
  await LkSheet.show<void>(
    context,
    title: l10n.autoCaptureLogTitle,
    children: [
      Padding(
        padding: const EdgeInsets.only(top: WambitoTokens.space3),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: WambitoTokens.space3,
          children: [
            Text(l10n.autoCaptureLogAbout, style: muted),
            ...group(
              l10n.autoCaptureLogSent,
              l10n.autoCaptureLogSentAbout,
              l10n.autoCaptureLogSentNone,
              log.where((notice) => notice.sent),
            ),
            const SizedBox(height: WambitoTokens.space2),
            ...group(
              l10n.autoCaptureLogKept,
              l10n.autoCaptureLogKeptAbout,
              l10n.autoCaptureLogKeptNone,
              log.where((notice) => !notice.sent),
            ),
          ],
        ),
      ),
    ],
  );
}

class _AppPicker extends StatefulWidget {
  const _AppPicker({required this.known, required this.apps});

  final List<CaptureApp> known;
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
    bool matches(CaptureApp app) => query.isEmpty || app.label.toLowerCase().contains(query);
    final known = widget.known.where(matches).toList();
    final shown = widget.apps.where(matches).toList();
    Widget label(String text) => Text(
      text,
      style: LkText.body.copyWith(color: colors.inkMuted, fontWeight: FontWeight.w700),
    );
    Widget row(CaptureApp app) => SettingsRow(
      key: Key('autoCapture.add.${app.package}'),
      icon: AppIcon(
        app.package,
        fallback: LkIcon(LkIconName.coin, size: 20, color: colors.inkMuted),
      ),
      title: app.label,
      trailing: RowCustom(LkIcon(LkIconName.plus, size: 20, color: colors.brand)),
      onTap: () => Navigator.of(context).pop(app),
    );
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
          if (known.isEmpty && shown.isEmpty)
            Text(l10n.autoCaptureAddNone, style: LkText.body.copyWith(color: colors.inkMuted)),
          if (known.isNotEmpty) ...[label(l10n.autoCaptureAddKnown), ...known.map(row)],
          if (shown.isNotEmpty) ...[label(l10n.autoCaptureAddOthers), ...shown.map(row)],
        ],
      ),
    );
  }
}
