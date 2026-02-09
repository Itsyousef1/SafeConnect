import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';

class AlertDetailsPage extends StatelessWidget {
  final Map<String, dynamic> alert;

  const AlertDetailsPage({super.key, required this.alert});

  @override
  Widget build(BuildContext context) {
    final LatLng position = LatLng(
      (alert["latitude"] ?? 0).toDouble(),
      (alert["longitude"] ?? 0).toDouble(),
    );

    final String type = alert["type"] ?? "SOS";
    final String status = alert["status"] ?? "active";
    final String description =
        alert["description"] ?? "No description provided";
    final String date =
        alert["created_at"]?.toString().replaceFirst("T", " ").substring(0, 16) ??
            "Unknown date";

    final int confidence = alert["category_confidence"] ?? 0;

    IconData icon;
    Color color;

    switch (type.toLowerCase()) {
      case "fire":
        icon = Icons.local_fire_department;
        color = Colors.red;
        break;
      case "medical":
        icon = Icons.medical_services;
        color = Colors.green;
        break;
      default:
        icon = Icons.local_police;
        color = Colors.blue;
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text("Alert Details"),
        centerTitle: true,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // -----------------------
            // HEADER
            // -----------------------
            Row(
              children: [
                Icon(icon, color: color, size: 40),
                const SizedBox(width: 12),
                Text(
                  type.toUpperCase(),
                  style: TextStyle(
                    fontSize: 26,
                    fontWeight: FontWeight.bold,
                    color: color,
                  ),
                ),
              ],
            ),

            const SizedBox(height: 20),

            // -----------------------
            // STATUS
            // -----------------------
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              decoration: BoxDecoration(
                color: status == "active"
                    ? Colors.orange.shade100
                    : Colors.green.shade100,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text(
                "Status: ${status.toUpperCase()}",
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  color: status == "active"
                      ? Colors.orange
                      : Colors.green,
                ),
              ),
            ),

            const SizedBox(height: 20),

            // -----------------------
            // DESCRIPTION
            // -----------------------
            const Text(
              "Description",
              style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            Text(
              description,
              style: const TextStyle(fontSize: 16),
            ),

            const SizedBox(height: 20),

            // -----------------------
            // AI CONFIDENCE
            // -----------------------
            const Text(
              "AI Classification Confidence",
              style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            LinearProgressIndicator(
              value: confidence / 100,
              backgroundColor: Colors.grey.shade300,
              color: color,
              minHeight: 10,
            ),
            const SizedBox(height: 6),
            Text("$confidence% confidence"),

            const SizedBox(height: 20),

            // -----------------------
            // DATE & TIME
            // -----------------------
            const Text(
              "Date & Time",
              style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            Text(
              date,
              style: TextStyle(fontSize: 16, color: Colors.grey.shade700),
            ),

            const SizedBox(height: 25),

            // -----------------------
            // MAP
            // -----------------------
            const Text(
              "Location",
              style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 10),

            SizedBox(
              height: 220,
              child: ClipRRect(
                borderRadius: BorderRadius.circular(12),
                child: FlutterMap(
                  options: MapOptions(
                    initialCenter: position,
                    initialZoom: 15,
                  ),
                  children: [
                    TileLayer(
                      urlTemplate:
                          "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
                      userAgentPackageName:
                          "com.example.safeconnect_app",
                    ),
                    MarkerLayer(
                      markers: [
                        Marker(
                          point: position,
                          width: 50,
                          height: 50,
                          child: const Icon(
                            Icons.location_pin,
                            size: 40,
                            color: Colors.red,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
