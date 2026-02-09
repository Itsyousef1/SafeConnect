import 'dart:async';
import 'dart:convert';
import 'dart:math';

import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:latlong2/latlong.dart';

import '../models/safe_route_models.dart';

class SafeRouteService {
  final _distance = const Distance();

  // ✅ IMPORTANT: change this depending on emulator/real phone
  //static const String baseUrl = "http://10.0.2.2:8000"; // Android emulator
   static const String baseUrl = "http://192.168.0.106:8000"; // real phone

  double alertWeight(String type) {
    switch (type.toLowerCase()) {
      case "killing":
        return 30;
      case "robbery":
        return 20;
      case "assault":
        return 15;
      default:
        return 10;
    }
  }

  // ---------------------------
  // 1) OSRM ROUTES
  // ---------------------------
  Future<List<RouteOption>> getAlternativeRoutes(LatLng start, LatLng end) async {
    final url = Uri.parse(
      "https://router.project-osrm.org/route/v1/driving/"
      "${start.longitude},${start.latitude};"
      "${end.longitude},${end.latitude}"
      "?alternatives=true&overview=full&geometries=geojson",
    );

    final res = await http.get(url).timeout(const Duration(seconds: 15));

    if (res.statusCode != 200) {
      throw Exception("OSRM error ${res.statusCode}: ${res.body}");
    }

    final json = jsonDecode(res.body);
    final routes = (json["routes"] as List?) ?? [];

    return routes.map((r) {
      final coords = r["geometry"]["coordinates"] as List;
      return RouteOption(
        points: coords
            .map<LatLng>((c) => LatLng(c[1].toDouble(), c[0].toDouble()))
            .toList(),
      );
    }).toList();
  }

  // ---------------------------
  // 2) ALERT HISTORY FROM BACKEND
  // ---------------------------
  Future<List<AlertPoint>> getAlertHistory(LatLng areaCenter, String token) async {
    final url = Uri.parse("$baseUrl/api/alerts/history");

    final res = await http.get(
      url,
      headers: {
        "Accept": "application/json",
        "Authorization": "Bearer $token",
      },
    ).timeout(const Duration(seconds: 15));

    if (res.statusCode != 200) {
      throw Exception("alerts/history ${res.statusCode}: ${res.body}");
    }

    final data = jsonDecode(res.body);

    // If your API returns {success:true, alerts:[...]} adjust here
    final list = (data is List) ? data : (data["alerts"] ?? data["data"] ?? []);

    return (list as List).map((a) {
      return AlertPoint(
        id: a["id"].toString(),
        position: LatLng(
          double.parse(a["latitude"].toString()),
          double.parse(a["longitude"].toString()),
        ),
        type: (a["type"] ?? "unknown").toString(),
        active: (a["status"]?.toString().toLowerCase() == "active"),
      );
    }).toList();
  }

  // ---------------------------
  // 3) DANGER ZONES FROM DB
  // ---------------------------
  Future<List<DangerZone>> getDangerZonesFromDb({
    required LatLng center,
    required String token,
    double radiusKm = 2.0,
  }) async {
    final minLat = center.latitude - (radiusKm / 111.0);
    final maxLat = center.latitude + (radiusKm / 111.0);

    final lonFactor = 111.0 * cos(center.latitude * pi / 180.0);
    final minLon = center.longitude - (radiusKm / lonFactor);
    final maxLon = center.longitude + (radiusKm / lonFactor);

    final url = Uri.parse("$baseUrl/api/danger-zones").replace(
      queryParameters: {
        "minLat": minLat.toString(),
        "maxLat": maxLat.toString(),
        "minLon": minLon.toString(),
        "maxLon": maxLon.toString(),
      },
    );

    final res = await http.get(
      url,
      headers: {
        "Accept": "application/json",
        "Authorization": "Bearer $token",
      },
    ).timeout(const Duration(seconds: 15));

    if (res.statusCode != 200) {
      throw Exception("danger-zones ${res.statusCode}: ${res.body}");
    }

    final data = jsonDecode(res.body);
    final zonesJson = data["zones"] as List? ?? [];

    return zonesJson.map((z) {
      return DangerZone(
        center: LatLng(
          double.parse(z["latitude"].toString()),
          double.parse(z["longitude"].toString()),
        ),
        radius: double.parse(z["radius_meters"].toString()),
        dangerScore: double.parse(z["danger_score"].toString()),
      );
    }).toList();
  }

  // ---------------------------
  // 4) ROUTE DANGER (alerts + DB zones)
  // ---------------------------
  double computeRouteDanger(
    List<LatLng> route,
    List<AlertPoint> alerts,
    List<DangerZone> zones,
  ) {
    double total = 0;

    for (final p in route) {
      for (final a in alerts) {
        if (_distance(p, a.position) <= 30) {
          total += alertWeight(a.type);
        }
      }

      for (final z in zones) {
        if (_distance(p, z.center) <= z.radius) {
          total += (z.dangerScore * 0.15);
        }
      }
    }

    return total.clamp(0, 100);
  }
}

Color dangerColor(double score) {
  if (score < 20) return Colors.green;
  if (score < 60) return Colors.orange;
  return Colors.red;
}