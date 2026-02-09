import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:geolocator/geolocator.dart';
import 'package:latlong2/latlong.dart';

import 'package:safeconnect_app/models/safe_route_models.dart';
import 'package:safeconnect_app/services/safe_route_service.dart';

class SafeRoutePage extends StatefulWidget {
  final String token;

  const SafeRoutePage({
    super.key,
    required this.token,
  });

  @override
  State<SafeRoutePage> createState() => _SafeRoutePageState();
}

class _SafeRoutePageState extends State<SafeRoutePage> {
  final MapController mapController = MapController();
  final SafeRouteService safeRouteService = SafeRouteService();

  final TextEditingController fromController = TextEditingController();
  final TextEditingController toController = TextEditingController();

  LatLng? userPos;
  LatLng? destination;

  List<RouteOption> routes = [];
  List<AlertPoint> alerts = [];
  List<DangerZone> zones = [];

  int selectedRouteIndex = 0;
  bool loadingRoutes = false;

  @override
  void initState() {
    super.initState();
    _loadUserLocation();
  }

  @override
  void dispose() {
    fromController.dispose();
    toController.dispose();
    super.dispose();
  }

  // ----------------------------------
  // LOAD USER LOCATION
  // ----------------------------------
  Future<void> _loadUserLocation() async {
    final enabled = await Geolocator.isLocationServiceEnabled();
    if (!enabled) {
      _snack("Location services are disabled");
      return;
    }

    var perm = await Geolocator.checkPermission();
    if (perm == LocationPermission.denied) {
      perm = await Geolocator.requestPermission();
      if (perm == LocationPermission.denied) {
        _snack("Location permission denied");
        return;
      }
    }

    if (perm == LocationPermission.deniedForever) {
      _snack("Location permission denied forever. Enable it in settings.");
      return;
    }

    final pos = await Geolocator.getCurrentPosition(
      desiredAccuracy: LocationAccuracy.high,
    );

    setState(() {
      userPos = LatLng(pos.latitude, pos.longitude);
      fromController.text = "Your Location";
    });

    mapController.move(userPos!, 15);
  }

  // ----------------------------------
  // MAP TAP → DESTINATION
  // ----------------------------------
  Future<void> _onMapTap(TapPosition tapPos, LatLng latlng) async {
    if (userPos == null) return;

    setState(() {
      destination = latlng;
      toController.text =
          "Lat: ${latlng.latitude.toStringAsFixed(5)}, "
          "Lon: ${latlng.longitude.toStringAsFixed(5)}";

      routes.clear();
      alerts.clear();
      zones.clear();
      selectedRouteIndex = 0;
    });
  }

  // ----------------------------------
  // BUILD SAFE ROUTES (Option B: DB zones)
  // ----------------------------------
  Future<void> _buildRoutes() async {
    if (userPos == null || destination == null) {
      _snack("Tap the map to choose a destination");
      return;
    }

    setState(() => loadingRoutes = true);

    try {
      // 1) Routes from OSRM
      final alternatives =
          await safeRouteService.getAlternativeRoutes(userPos!, destination!);

      if (alternatives.isEmpty) {
        _snack("No route found");
        return;
      }

      // ✅ 2) Use MIDPOINT of the first route to fetch alerts/zones around route area
      final first = alternatives.first;
      final mid = first.points[first.points.length ~/ 2];

      // 3) Alerts history from backend (token)
      final history = await safeRouteService.getAlertHistory(mid, widget.token);

      // 4) Danger zones from DB (token)
      final dbZones = await safeRouteService.getDangerZonesFromDb(
        center: mid,
        token: widget.token,
        radiusKm: 2.0, // you can change to 3-5 if you want more zones
      );

      // 5) Compute danger score for each route using alerts + DB zones
      for (final route in alternatives) {
        route.dangerScore = safeRouteService.computeRouteDanger(
          route.points,
          history,
          dbZones,
        );
      }

      // 6) Sort routes by safest first
      alternatives.sort((a, b) => a.dangerScore.compareTo(b.dangerScore));

      setState(() {
        routes = alternatives;
        alerts = history;
        zones = dbZones;
        selectedRouteIndex = 0;
      });

      _fitToRoute(routes.first.points);
    } catch (e) {
      // ✅ Show real error so we can debug quickly
      _snack("Error: $e");
    } finally {
      if (mounted) setState(() => loadingRoutes = false);
    }
  }

  // ----------------------------------
  // HELPERS
  // ----------------------------------
  void _snack(String msg) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
  }

  void _fitToRoute(List<LatLng> points) {
    if (points.isEmpty) return;

    double minLat = points.first.latitude;
    double maxLat = points.first.latitude;
    double minLng = points.first.longitude;
    double maxLng = points.first.longitude;

    for (final p in points) {
      if (p.latitude < minLat) minLat = p.latitude;
      if (p.latitude > maxLat) maxLat = p.latitude;
      if (p.longitude < minLng) minLng = p.longitude;
      if (p.longitude > maxLng) maxLng = p.longitude;
    }

    final bounds = LatLngBounds(
      LatLng(minLat, minLng),
      LatLng(maxLat, maxLng),
    );

    mapController.fitCamera(
      CameraFit.bounds(
        bounds: bounds,
        padding: const EdgeInsets.all(40),
      ),
    );
  }

  String _routeLabel(int index, double dangerScore) {
  final safety = (100 - dangerScore).clamp(0, 100);

  if (index == 0) return "Safest (${safety.toStringAsFixed(0)})";
  return "Option ${index + 1} (${safety.toStringAsFixed(0)})";
}

  // ----------------------------------
  // UI
  // ----------------------------------
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text("Safe Route"),
        backgroundColor: Colors.white,
        foregroundColor: Colors.black,
        elevation: 0.5,
      ),
      body: userPos == null
          ? const Center(child: CircularProgressIndicator())
          : Column(
              children: [
                Padding(
                  padding: const EdgeInsets.all(12),
                  child: Column(
                    children: [
                      TextField(
                        controller: fromController,
                        readOnly: true,
                        decoration: InputDecoration(
                          labelText: "From",
                          prefixIcon: const Icon(Icons.my_location),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextField(
                        controller: toController,
                        readOnly: true,
                        decoration: InputDecoration(
                          labelText: "To",
                          hintText: "Tap on the map",
                          prefixIcon: const Icon(Icons.location_on),
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      SizedBox(
                        width: double.infinity,
                        child: ElevatedButton(
                          onPressed:
                              destination == null || loadingRoutes
                                  ? null
                                  : _buildRoutes,
                          child: loadingRoutes
                              ? const SizedBox(
                                  height: 18,
                                  width: 18,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    color: Colors.white,
                                  ),
                                )
                              : const Text("Get Directions"),
                        ),
                      ),
                      if (routes.isNotEmpty) ...[
                        const SizedBox(height: 10),
                        SizedBox(
                          height: 40,
                          child: ListView.separated(
                            scrollDirection: Axis.horizontal,
                            itemCount: routes.length,
                            separatorBuilder: (_, __) =>
                                const SizedBox(width: 8),
                            itemBuilder: (context, i) {
                              final selected = i == selectedRouteIndex;
                              final score = routes[i].dangerScore;

                              return ChoiceChip(
                                label: Text(_routeLabel(i, score)),
                                selected: selected,
                                onSelected: (_) {
                                  setState(() => selectedRouteIndex = i);
                                  _fitToRoute(routes[i].points);
                                },
                              );
                            },
                          ),
                        ),
                      ],
                    ],
                  ),
                ),

                Expanded(
                  child: FlutterMap(
                    mapController: mapController,
                    options: MapOptions(
                      initialCenter: userPos!,
                      initialZoom: 15,
                      onTap: _onMapTap,
                    ),
                    children: [
                      TileLayer(
                        urlTemplate:
                            "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
                        userAgentPackageName: "com.safeconnect.app",
                      ),

                      if (routes.isNotEmpty)
                        PolylineLayer(
                          polylines: [
                            for (int i = 0; i < routes.length; i++)
                              Polyline(
                                points: routes[i].points,
                                strokeWidth: i == selectedRouteIndex ? 6 : 4,
                                color: dangerColor(routes[i].dangerScore)
                                    .withOpacity(
                                      i == selectedRouteIndex ? 1 : 0.45,
                                    ),
                              ),
                          ],
                        ),

                      if (zones.isNotEmpty)
                        CircleLayer(
                          circles: zones
                              .map(
                                (z) => CircleMarker(
                                  point: z.center,
                                  radius: z.radius,
                                  useRadiusInMeter: true,
                                  color: Colors.red.withOpacity(0.22),
                                  borderColor: Colors.red,
                                  borderStrokeWidth: 2,
                                ),
                              )
                              .toList(),
                        ),

                      MarkerLayer(
                        markers: [
                          Marker(
                            point: userPos!,
                            width: 45,
                            height: 45,
                            child: const Icon(
                              Icons.person_pin_circle,
                              size: 45,
                              color: Colors.blue,
                            ),
                          ),
                          if (destination != null)
                            Marker(
                              point: destination!,
                              width: 45,
                              height: 45,
                              child: const Icon(
                                Icons.location_pin,
                                size: 45,
                                color: Colors.green,
                              ),
                            ),

                          ...alerts.map((alert) {
                            String emoji = "⚠️";
                            final t = alert.type.toLowerCase();
                            if (t == "killing") emoji = "💀";
                            if (t == "robbery") emoji = "💰";
                            if (t == "assault") emoji = "🥊";

                            return Marker(
                              point: alert.position,
                              width: 40,
                              height: 40,
                              child: Text(
                                emoji,
                                style: const TextStyle(fontSize: 30),
                              ),
                            );
                          }),

                          ...zones.map(
                            (zone) => Marker(
                              point: zone.center,
                              width: 40,
                              height: 40,
                              child: const Text(
                                "🚫",
                                style: TextStyle(fontSize: 32),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
    );
  }
}