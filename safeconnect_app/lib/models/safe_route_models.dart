import 'package:latlong2/latlong.dart';

class AlertPoint {
  final String id;
  final LatLng position;
  final String type;
  final bool active;
  final String status; // ✅ added

  AlertPoint({
    required this.id,
    required this.position,
    required this.type,
    required this.active,
    this.status = "sent", // default
  });
}

class DangerZone {
  final LatLng center;
  final double radius; // meters
  final double dangerScore;

  DangerZone({
    required this.center,
    required this.radius,
    required this.dangerScore,
  });
}

class RouteOption {
  final List<LatLng> points;
  double dangerScore = 0;

  RouteOption({required this.points});
}