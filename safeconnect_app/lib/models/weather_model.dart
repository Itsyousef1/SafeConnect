class WeatherModel {
  final double temperature;
  final double feelsLike;
  final String condition;
  final String icon;
  final double humidity;
  final double wind;
  final double rainAmount;
  final double uvi;
  final int aqi;

  WeatherModel({
    required this.temperature,
    required this.feelsLike,
    required this.condition,
    required this.icon,
    required this.humidity,
    required this.wind,
    required this.rainAmount,
    required this.uvi,
    required this.aqi,
  });

  factory WeatherModel.fromJson(
      Map<String, dynamic> weatherJson,
      Map<String, dynamic> oneCallJson,
      Map<String, dynamic> aqiJson) {
    return WeatherModel(
      temperature: weatherJson['main']['temp']?.toDouble() ?? 0.0,
      feelsLike: weatherJson['main']['feels_like']?.toDouble() ?? 0.0,
      condition: weatherJson['weather'][0]['main'] ?? "",
      icon: weatherJson['weather'][0]['icon'] ?? "01d",
      humidity: weatherJson['main']['humidity']?.toDouble() ?? 0.0,
      wind: weatherJson['wind']['speed']?.toDouble() ?? 0.0,
      rainAmount: weatherJson["rain"]?["1h"]?.toDouble() ?? 0.0,
      uvi: oneCallJson['current']?['uvi']?.toDouble() ?? 0.0,
      aqi: aqiJson["list"][0]["main"]["aqi"] ?? 1,
    );
  }

  String get aqiDescription {
    switch (aqi) {
      case 1:
        return "Good";
      case 2:
        return "Fair";
      case 3:
        return "Moderate";
      case 4:
        return "Poor";
      case 5:
        return "Very Poor";
      default:
        return "Unknown";
    }
  }
}
