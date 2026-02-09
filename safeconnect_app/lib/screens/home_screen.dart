import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:geolocator/geolocator.dart';
import 'package:latlong2/latlong.dart';
import 'package:http/http.dart' as http;

class HomePage extends StatefulWidget {
  final String token;
  const HomePage({super.key, required this.token});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  // -----------------------------
  // STATE
  // -----------------------------
  LatLng currentLocation = const LatLng(0, 0);
  bool isLoadingLocation = true;
  bool isSendingAlert = false;

  // int _selectedIndex = 0;

  final TextEditingController descriptionController = TextEditingController();
  final MapController mapController = MapController();

  // ✅ change this base url to yours
  final String baseUrl = "http://10.117.253.35:8000/api";

  @override
  void initState() {
    super.initState();
    getLocation();
  }

  @override
  void dispose() {
    descriptionController.dispose();
    super.dispose();
  }

  // -----------------------------
  // MAP TILE URL
  // -----------------------------
  String getMapURL() {
    return "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
  }

  // -----------------------------
  // GET USER LOCATION
  // -----------------------------
  Future<void> getLocation() async {
    try {
      bool serviceEnabled = await Geolocator.isLocationServiceEnabled();
      if (!serviceEnabled) {
        await Geolocator.openLocationSettings();
        return;
      }

      LocationPermission permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }

      if (permission == LocationPermission.denied ||
          permission == LocationPermission.deniedForever) {
        setState(() => isLoadingLocation = false);
        return;
      }

      Position pos = await Geolocator.getCurrentPosition(
        desiredAccuracy: LocationAccuracy.bestForNavigation,
      );

      setState(() {
        currentLocation = LatLng(pos.latitude, pos.longitude);
        isLoadingLocation = false;
      });

      mapController.move(currentLocation, 15);
    } catch (e) {
      setState(() => isLoadingLocation = false);
    }
  }

  Future<void> refreshLocation() async {
    setState(() => isLoadingLocation = true);
    await getLocation();
  }

  // -----------------------------
  // GET ADDRESS (OPTIONAL)
  // -----------------------------
  Future<String?> getAddressFromCoordinates(double lat, double lng) async {
    try {
      final response = await http.get(
        Uri.parse(
            'https://nominatim.openstreetmap.org/reverse?format=json&lat=$lat&lon=$lng&zoom=18&addressdetails=1'),
        headers: {'User-Agent': 'SafeConnect App'},
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return data['display_name']?.toString();
      }
    } catch (_) {}
    return null;
  }

  // -----------------------------
  // DIALOG: CLASSIFICATION
  // -----------------------------
  void showClassificationDialog(Map<String, dynamic> classification) {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(
          "🚨 Alert Classification",
          style: TextStyle(
            color: _getTypeColor((classification['type'] ?? '').toString()),
            fontWeight: FontWeight.bold,
          ),
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              "Type: ${classification['type'] ?? 'Unknown'}",
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            Text("Confidence: ${classification['confidence'] ?? '-'}"),
            const SizedBox(height: 8),
            Text("Method: ${_getMethodDescription(classification['method'])}"),
            if (classification['method_explanation'] != null)
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Text(
                  "Details: ${classification['method_explanation']}",
                  style: TextStyle(fontSize: 14, color: Colors.grey[600]),
                ),
              ),
            if (classification['matched_keywords'] != null &&
                classification['matched_keywords'] is List)
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Text(
                  "Keywords matched: ${(classification['matched_keywords'] as List).join(', ')}",
                  style: TextStyle(fontSize: 14, color: Colors.blue[700]),
                ),
              ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text("OK"),
          ),
        ],
      ),
    );
  }

  // -----------------------------
  // SEND SOS
  // -----------------------------
  Future<void> sendSOS() async {
    if (isLoadingLocation) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Waiting for location...")),
      );
      return;
    }

    if (descriptionController.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Please describe the emergency")),
      );
      return;
    }

    setState(() => isSendingAlert = true);

    try {
      final address = await getAddressFromCoordinates(
        currentLocation.latitude,
        currentLocation.longitude,
      );

      final url = Uri.parse("$baseUrl/alerts/send");

      final response = await http.post(
        url,
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
          "Authorization": "Bearer ${widget.token}",
        },
        body: jsonEncode({
          "description": descriptionController.text.trim(),
          "latitude": currentLocation.latitude,
          "longitude": currentLocation.longitude,
          "address": address,
        }),
      );

      final body = response.body.isNotEmpty ? jsonDecode(response.body) : null;

      if (response.statusCode == 201) {
        if (body != null && body['classification'] != null) {
          showClassificationDialog(body['classification']);
          await Future.delayed(const Duration(seconds: 2));
        }

        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text("✅ Alert sent successfully"),
            backgroundColor: Colors.green,
          ),
        );

        descriptionController.clear();
        if (mounted) Navigator.pushNamed(context, "/alertSuccess");
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text("Error: ${body?['message'] ?? response.body}"),
            backgroundColor: Colors.red,
          ),
        );
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text("Network error: $e"),
          backgroundColor: Colors.red,
        ),
      );
    } finally {
      if (mounted) setState(() => isSendingAlert = false);
    }
  }

  // -----------------------------
  // TEST CLASSIFICATION
  // -----------------------------
  Future<void> testClassification() async {
    if (descriptionController.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Enter text to test classification")),
      );
      return;
    }

    try {
      final url = Uri.parse("$baseUrl/classify-test");

      final response = await http.post(
        url,
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: jsonEncode({
          "description": descriptionController.text.trim(),
        }),
      );

      if (response.statusCode == 200) {
        final result = jsonDecode(response.body);
        final classification = result['classification'] ?? {};

        showDialog(
          context: context,
          builder: (context) => AlertDialog(
            title: const Text("🤖 AI Test Result"),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text("Input: ${result['input'] ?? ''}"),
                const SizedBox(height: 16),
                Text("Type: ${classification['type'] ?? ''}"),
                Text("Confidence: ${classification['confidence'] ?? ''}"),
                Text("Method: ${classification['method'] ?? ''}"),
                Text("Explanation: ${classification['explanation'] ?? ''}"),
              ],
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(context),
                child: const Text("OK"),
              ),
            ],
          ),
        );
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text("Test failed: ${response.body}")),
        );
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text("Test failed: $e")),
      );
    }
  }

  // -----------------------------
  // HELPERS
  // -----------------------------
  Color _getTypeColor(String type) {
    switch (type.toLowerCase()) {
      case 'medical':
        return Colors.red;
      case 'fire':
        return Colors.orange;
      case 'police':
        return Colors.blue;
      default:
        return Colors.grey;
    }
  }

  String _getMethodDescription(String? method) {
    switch (method) {
      case 'ai':
        return '🤖 AI Classification';
      case 'keyword_based':
        return '🔤 Keyword Matching';
      case 'default_fallback':
        return '⚠️ Default Fallback';
      case 'ai_failed':
        return '❌ AI Failed';
      default:
        return method ?? 'Unknown';
    }
  }

  // -----------------------------
  // UI
  // -----------------------------
  @override
  Widget build(BuildContext context) {
    final double h = MediaQuery.of(context).size.height;

    return Scaffold(
      backgroundColor: Colors.white,

     

      body: Stack(
        children: [
          SafeArea(
            child: SingleChildScrollView(
              child: Column(
                children: [
                  const SizedBox(height: 14),
                  const Text(
                    "SafeConnect",
                    style: TextStyle(
                      fontSize: 30,
                      fontWeight: FontWeight.bold,
                    ),
                  ),

                  const SizedBox(height: 16),

                  // ✅ BIGGER MAP
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(22),
                      child: Stack(
                        children: [
                          SizedBox(
                            height: h * 0.30, // ✅ bigger map (change 0.30 -> 0.33 if you want)
                            child: isLoadingLocation
                                ? const Center(
                                    child: CircularProgressIndicator(),
                                  )
                                : FlutterMap(
                                    mapController: mapController,
                                    options: MapOptions(
                                      initialCenter: currentLocation,
                                      initialZoom: 15,
                                    ),
                                    children: [
                                      TileLayer(
                                        urlTemplate: getMapURL(),
                                        userAgentPackageName:
                                            "com.example.safeconnect_app",
                                      ),
                                      MarkerLayer(
                                        markers: [
                                          Marker(
                                            point: currentLocation,
                                            width: 50,
                                            height: 50,
                                            child: const Icon(
                                              Icons.location_pin,
                                              size: 42,
                                              color: Colors.red,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ],
                                  ),
                          ),

                          // Refresh icon
                          Positioned(
                            top: 12,
                            right: 12,
                            child: InkWell(
                              onTap: refreshLocation,
                              child: Container(
                                padding: const EdgeInsets.all(10),
                                decoration: BoxDecoration(
                                  color: Colors.white,
                                  borderRadius: BorderRadius.circular(14),
                                  boxShadow: [
                                    BoxShadow(
                                      color: Colors.black.withOpacity(0.15),
                                      blurRadius: 10,
                                      offset: const Offset(0, 4),
                                    ),
                                  ],
                                ),
                                child: const Icon(Icons.refresh),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),

                  const SizedBox(height: 18),

                  // SOS Button
                  GestureDetector(
                    onTap: sendSOS,
                    child: Container(
                      width: 150,
                      height: 150,
                      decoration: BoxDecoration(
                        color: Colors.red,
                        shape: BoxShape.circle,
                        boxShadow: [
                          BoxShadow(
                            color: Colors.red.withOpacity(0.3),
                            blurRadius: 18,
                            offset: const Offset(0, 10),
                          ),
                        ],
                      ),
                      alignment: Alignment.center,
                      child: const Text(
                        "SOS",
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 38,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ),

                  const SizedBox(height: 20),

                  // Description box with search icon
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    child: TextField(
                      controller: descriptionController,
                      maxLines: 2,
                      decoration: InputDecoration(
                        hintText: "Describe the emergency...",
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(18),
                        ),
                        filled: true,
                        fillColor: Colors.white,
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: 16,
                          vertical: 16,
                        ),
                        suffixIcon: IconButton(
                          icon: const Icon(Icons.search),
                          onPressed: testClassification,
                        ),
                      ),
                    ),
                  ),

                  const SizedBox(height: 30),
                ],
              ),
            ),
          ),

          // Loading overlay when sending
          if (isSendingAlert)
            Container(
              color: Colors.black.withOpacity(0.45),
              child: const Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    CircularProgressIndicator(color: Colors.white),
                    SizedBox(height: 18),
                    Text(
                      "Sending Alert...",
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 18,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    SizedBox(height: 8),
                    Text(
                      "AI is classifying your emergency",
                      style: TextStyle(color: Colors.white70),
                    ),
                  ],
                ),
              ),
            ),
        ],
      ),
    );
  }

  
}