import 'dart:typed_data';

import 'package:wambito/background/queued_capture.dart';
import 'package:wambito/capture_auto/capture_apps.dart';
import 'package:wambito/capture_auto/capture_platform.dart';

/// Android's side of automatic capture in memory.
class FakeAutoCapturePlatform implements AutoCapturePlatform {
  FakeAutoCapturePlatform({
    this.access = false,
    Set<String>? sources,
    this.available = true,
    this.offered = AutoCaptureStatus.androidSources,
    this.configured = false,
    this.iosMajor,
  }) : sources = sources ?? {};

  /// An iPhone on [iosMajor]: Apple Pay only, access always granted.
  factory FakeAutoCapturePlatform.iphone({
    int iosMajor = 27,
    bool on = true,
    bool configured = false,
  }) => FakeAutoCapturePlatform(
    access: true,
    sources: {if (on) 'apple_wallet'},
    offered: const {'apple_wallet'},
    configured: configured,
    iosMajor: iosMajor,
  );

  /// The sources this phone has (`available` in the status).
  final Set<String> offered;
  bool configured;
  int? iosMajor;

  /// Whether the notification access is granted.
  bool access;
  final Set<String> sources;

  /// False: no Android side (the status is null).
  bool available;

  /// Every call, in order: `setSource revolut true`, `openAccessSettings`, ...
  final calls = <String>[];

  List<String> callsNamed(String name) => calls.where((c) => c.split(' ').first == name).toList();

  @override
  Future<AutoCaptureStatus?> status() async {
    calls.add('status');
    return available
        ? AutoCaptureStatus(
            access: access,
            sources: {...sources},
            available: offered,
            configured: configured,
            iosMajor: iosMajor,
          )
        : null;
  }

  @override
  Future<void> setSource(String source, bool enabled) async {
    calls.add('setSource $source $enabled');
    if (enabled) {
      sources.add(source);
    } else {
      sources.remove(source);
    }
  }

  @override
  Future<bool> openAccessSettings() async {
    calls.add('openAccessSettings');
    return true;
  }

  @override
  Future<bool> openAppInfo() async {
    calls.add('openAppInfo');
    return true;
  }

  @override
  Future<void> clearQueue() async => calls.add('clearQueue');

  /// The bodies "Probar" posted.
  final testBodies = <String>[];

  @override
  Future<bool> testCapture(String body) async {
    calls.add('testCapture');
    testBodies.add(body);
    return true;
  }

  @override
  Future<bool> openShortcuts() async {
    calls.add('openShortcuts');
    return true;
  }

  @override
  Future<void> sendQueued(String userId, {String? from}) async =>
      calls.add(from == null ? 'sendQueued $userId' : 'sendQueued $userId from $from');

  /// The `before` of each [keepOnlyNotifications], in order.
  final keepBefore = <DateTime>[];

  @override
  Future<void> dismissNotifications(List<String> ids) async =>
      calls.add('dismiss ${ids.join(',')}');

  @override
  Future<void> keepOnlyNotifications(List<String> ids, DateTime before) async {
    calls.add('keepOnly ${ids.join(',')}');
    keepBefore.add(before);
  }

  /// What [takeQueued] hands out.
  List<QueuedCapture> queuedCaptures = [];
  List<String> queuedConfirms = [];
  List<String> queuedDeletes = [];
  List<String> queuedRestores = [];

  @override
  Future<QueuedWork> takeQueued(String userId) async {
    calls.add('takeQueued $userId');
    return (
      captures: [...queuedCaptures],
      confirms: [...queuedConfirms],
      deletes: [...queuedDeletes],
      restores: [...queuedRestores],
    );
  }

  /// What [hasQueued] throws when set (Android could not read the queue).
  Object? hasQueuedError;

  @override
  Future<bool> hasQueued(String userId) async {
    calls.add('hasQueued $userId');
    final error = hasQueuedError;
    if (error != null) throw error;
    return queuedCaptures.isNotEmpty;
  }

  @override
  Future<void> ackQueued(
    List<String> keys,
    List<String> confirms,
    List<String> deletes,
    List<String> restores,
  ) async => calls.add(
    'ackQueued ${keys.join(',')} | ${confirms.join(',')} | ${deletes.join(',')} | ${restores.join(',')}',
  );
}

/// The apps automatic capture reads besides the built-in ones, in memory: none by default.
class FakeCaptureAppsPlatform implements CaptureAppsPlatform {
  FakeCaptureAppsPlatform({
    this.installedApps = const [],
    this.learns = false,
    this.notices = const [],
  });

  /// Whether the account learns to read new notices; what [setTemplates] was told last.
  bool learns;
  List<PulledTemplate>? pulled;
  final List<LoggedNotice> notices;

  @override
  Future<bool> templates() async => learns;

  @override
  Future<void> setTemplates(bool on, List<PulledTemplate> pulled) async {
    learns = on;
    this.pulled = pulled;
  }

  @override
  Future<List<LoggedNotice>> log() async => notices;

  final List<CaptureApp> installedApps;
  final addedPackages = <String>{};
  final paused = <String>{};

  @override
  Future<List<CaptureApp>> added() async => [
    for (final package in addedPackages)
      (
        package: package,
        label: installedApps
            .firstWhere(
              (app) => app.package == package,
              orElse: () => (package: package, label: package, on: false),
            )
            .label,
        on: !paused.contains(package),
      ),
  ];

  @override
  Future<List<CaptureApp>> installed() async => installedApps;

  @override
  Future<void> add(String package) async => addedPackages.add(package);

  @override
  Future<void> remove(String package) async {
    addedPackages.remove(package);
    paused.remove(package);
  }

  @override
  Future<void> setOn(String package, bool on) async =>
      on ? paused.remove(package) : paused.add(package);

  final hiddenPackages = <String>{};

  @override
  Future<Set<String>> hidden() async => {...hiddenPackages};

  @override
  Future<void> setHidden(String package, bool hidden) async =>
      hidden ? hiddenPackages.add(package) : hiddenPackages.remove(package);

  @override
  Future<Uint8List?> icon(String package) async => null;
}
