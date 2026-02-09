import 'dart:convert';
import 'package:http/http.dart' as http;
import '../models/weather_model.dart';

class WeatherService {
  final String apiKey = "f86d17c8e0ba3c38ec4276278d34ec74";

  Future<WeatherModel> getFullWeather(double lat, double lon) async {
    // Current weather
    final weatherUrl =
        "https://api.openweathermap.org/data/2.5/weather?lat=$lat&lon=$lon&appid=$apiKey&units=metric";

    // OneCall (UV + alerts)
    final oneCallUrl =
        "https://api.openweathermap.org/data/3.0/onecall?lat=$lat&lon=$lon&appid=$apiKey&units=metric";

    // AQI (Air pollution)
    final aqiUrl =
        "https://api.openweathermap.org/data/2.5/air_pollution?lat=$lat&lon=$lon&appid=$apiKey";

    final weatherRes = await http.get(Uri.parse(weatherUrl));
    final oneCallRes = await http.get(Uri.parse(oneCallUrl));
    final aqiRes = await http.get(Uri.parse(aqiUrl));

    final weatherJson = jsonDecode(weatherRes.body);
    final oneCallJson = jsonDecode(oneCallRes.body);
    final aqiJson = jsonDecode(aqiRes.body);

    return WeatherModel.fromJson(weatherJson, oneCallJson, aqiJson);
  }

  Future<List<dynamic>> getWeatherAlerts(double lat, double lon) async {
    final url =
        "https://api.openweathermap.org/data/3.0/onecall?lat=$lat&lon=$lon&appid=$apiKey&units=metric";

    final res = await http.get(Uri.parse(url));
    final jsonData = jsonDecode(res.body);

    return jsonData["alerts"] ?? [];
  }
}
