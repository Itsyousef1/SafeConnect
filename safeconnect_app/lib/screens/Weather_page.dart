import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import '../services/weather_service.dart';
import '../models/weather_model.dart';

class WeatherPage extends StatefulWidget {
  const WeatherPage({super.key});

  @override
  State<WeatherPage> createState() => _WeatherPageState();
}

class _WeatherPageState extends State<WeatherPage> {
  WeatherModel? weather;
  List<dynamic> alerts = [];
  bool loading = true;
  bool loadedOnce = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (!loadedOnce) {
      loadWeather();
      loadedOnce = true;
    }
  }

  Future<bool> handleLocationPermission() async {
    bool enabled = await Geolocator.isLocationServiceEnabled();
    if (!enabled) return false;

    LocationPermission p = await Geolocator.checkPermission();
    if (p == LocationPermission.denied) {
      p = await Geolocator.requestPermission();
      if (p == LocationPermission.denied) return false;
    }

    if (p == LocationPermission.deniedForever) return false;
    return true;
  }

  Future<void> loadWeather() async {
    try {
      setState(() => loading = true);

      bool allowed = await handleLocationPermission();
      if (!allowed) {
        setState(() => loading = false);
        return;
      }

      Position pos = await Geolocator.getCurrentPosition();

      final fullWeather =
          await WeatherService().getFullWeather(pos.latitude, pos.longitude);

      final alertData =
          await WeatherService().getWeatherAlerts(pos.latitude, pos.longitude);

      setState(() {
        weather = fullWeather;
        alerts = alertData;
        loading = false;
      });
    } catch (e) {
      setState(() => loading = false);
      print("Weather error: $e");
    }
  }

  /// SMART safety system generating multiple warnings
  List<String> getSafetyWarnings(WeatherModel w) {
    final warnings = <String>[];
    // TEST ALERT (remove later)
     warnings.add("💨 Strong Wind Alert\nDriving may be dangerous. Stay alert.");
    
    final c = w.condition.toLowerCase();

    if (w.rainAmount > 1 || c.contains("rain") || c.contains("shower")) {
      warnings.add("🌧 Flood Risk Warning\nHeavy rain expected. Roads may flood.");
    }

    if (c.contains("thunder")) {
      warnings.add("⚡ Thunderstorm Warning\nStay indoors and avoid metal objects.");
    }

    if (w.wind > 12) {
      warnings.add("💨 Strong Wind Alert\nDriving may be dangerous. Stay alert.");
    }

    if (w.temperature >= 38) {
      warnings.add("🥵 Extreme Heat Warning\nRisk of heatstroke. Stay hydrated.");
    }

    if (w.uvi >= 7) {
      warnings.add("🌞 High UV Warning\nUV Index is ${w.uvi}. Avoid direct sunlight.");
    }

    if (w.aqi >= 4) {
      warnings.add("💨 Poor Air Quality (${w.aqiDescription})\nLimit outdoor activity.");
    }

    if (w.temperature <= 5) {
      warnings.add("❄ Cold Weather Alert\nRisk of icy roads. Dress warmly.");
    }

    if (c.contains("fog") || c.contains("mist") || c.contains("haze")) {
      warnings.add("🌫 Low Visibility Alert\nDrive slowly and use fog lights.");
    }

    return warnings;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text(
          "Weather",
          style: TextStyle(fontSize: 26, fontWeight: FontWeight.w600),
        ),
        backgroundColor: Colors.white,
        foregroundColor: Colors.black,
        elevation: 0,
        actions: [
          IconButton(icon: const Icon(Icons.refresh), onPressed: loadWeather)
        ],
      ),

      body: loading
          ? const Center(child: CircularProgressIndicator())
          : weather == null
              ? const Center(child: Text("Unable to load weather data."))
              : SingleChildScrollView(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    children: [

                      // MAIN WEATHER CARD (old design)
                      Container(
                        padding: const EdgeInsets.all(25),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFFF4C8),
                          borderRadius: BorderRadius.circular(25),
                        ),
                        child: Column(
                          children: [
                            Image.network(
                              "https://openweathermap.org/img/wn/${weather!.icon}@2x.png",
                              width: 80,
                              height: 80,
                            ),
                            const SizedBox(height: 5),

                            Text(
                              "${weather!.temperature.toInt()}°C",
                              style: const TextStyle(
                                fontSize: 45,
                                fontWeight: FontWeight.bold,
                              ),
                            ),

                            const SizedBox(height: 4),

                            Text(
                              weather!.condition,
                              style: TextStyle(
                                fontSize: 20,
                                color: Colors.grey[700],
                              ),
                            ),

                            const SizedBox(height: 10),

                            Text(
                              "Feels like ${weather!.feelsLike.toInt()}°   High: ${weather!.temperature.toInt()}°",
                              style: TextStyle(
                                fontSize: 16,
                                color: Colors.grey[700],
                              ),
                            ),
                          ],
                        ),
                      ),

                      const SizedBox(height: 25),

                      // SAFETY ALERT CARD (multiple warnings)
                      Builder(
                        builder: (_) {
                          final warnings = getSafetyWarnings(weather!);
                          if (warnings.isEmpty) return const SizedBox.shrink();

                          return Container(
                            padding: const EdgeInsets.all(25),
                            decoration: BoxDecoration(
                              color: const Color(0xFFFFEDB8),
                              borderRadius: BorderRadius.circular(25),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Row(
                                  children: [
                                    Icon(Icons.warning_amber_rounded,
                                        color: Colors.black87),
                                    SizedBox(width: 8),
                                    Text(
                                      "Weather Safety Alert",
                                      style: TextStyle(
                                        fontSize: 20,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                  ],
                                ),

                                const SizedBox(height: 18),

                                // Show all warnings
                                for (var w in warnings) ...[
                                  Text(
                                    w,
                                    style: const TextStyle(
                                      fontSize: 16,
                                      height: 1.5,
                                    ),
                                  ),
                                  const SizedBox(height: 14),
                                ],

                                const SizedBox(height: 10),

                                SizedBox(
                                  width: 80,
                                  height: 40,
                                  child: ElevatedButton(
                                    onPressed: () {},
                                    style: ElevatedButton.styleFrom(
                                      backgroundColor: Colors.white,
                                      foregroundColor: Colors.black,
                                      elevation: 0,
                                      shape: RoundedRectangleBorder(
                                        borderRadius: BorderRadius.circular(12),
                                      ),
                                    ),
                                    child: const Text("OK",
                                        style: TextStyle(fontSize: 16)),
                                  ),
                                )
                              ],
                            ),
                          );
                        },
                      ),
                    ],
                  ),
                ),
    );
  }
}
