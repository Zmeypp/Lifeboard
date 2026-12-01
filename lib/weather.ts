export type WeatherData = {
    temperature: number;
    apparentTemperature: number;
    humidity: number;
    windSpeed: number;
    weatherCode: number;
    currentTime: string;
    isDay: boolean;
    timezone: string;
    forecastHourly: HourForecast[];
    daily: DayForecast[];
    hourly: {
        time: string;
        temperature: number;
        weatherCode: number;
    }[];
};

export type HourForecast = {
    time: string;
    temperature: number;
    apparentTemperature: number;
    weatherCode: number;
    precipitationProbability: number;
    windSpeed: number;
    isDay: boolean;
};

export type DayForecast = {
    date: string;
    min: number;
    max: number;
    weatherCode: number;
    precipitationProbability: number;
    sunrise: string;
    sunset: string;
};

export async function getWeather(
    latitude = 50.6292,
    longitude = 3.0573,
): Promise<WeatherData> {
    const url =
        `https://api.open-meteo.com/v1/forecast` +
        `?latitude=${latitude}` +
        `&longitude=${longitude}` +
        `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day` +
        `&hourly=temperature_2m,apparent_temperature,weather_code,precipitation_probability,wind_speed_10m,is_day` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset` +
        `&timezone=auto&forecast_days=7`;

    const response = await fetch(url, {
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) throw new Error(`Open-Meteo: HTTP ${response.status}`);
    const data = await response.json();
    if (
        !data.current ||
        !Array.isArray(data.hourly?.time) ||
        !Array.isArray(data.daily?.time)
    ) {
        throw new Error("Prévisions météo incomplètes");
    }

    const forecastHourly: HourForecast[] = data.hourly.time.map(
        (time: string, index: number) => ({
            time,
            temperature: data.hourly.temperature_2m[index],
            apparentTemperature: data.hourly.apparent_temperature[index],
            weatherCode: data.hourly.weather_code[index],
            precipitationProbability:
                data.hourly.precipitation_probability[index],
            windSpeed: data.hourly.wind_speed_10m[index],
            isDay: data.hourly.is_day[index] === 1,
        }),
    );
    const daily: DayForecast[] = data.daily.time.map(
        (date: string, index: number) => ({
            date,
            min: data.daily.temperature_2m_min[index],
            max: data.daily.temperature_2m_max[index],
            weatherCode: data.daily.weather_code[index],
            precipitationProbability:
                data.daily.precipitation_probability_max[index],
            sunrise: data.daily.sunrise[index],
            sunset: data.daily.sunset[index],
        }),
    );

    const wantedHours = [
        "00:00",
        "02:00",
        "04:00",
        "06:00",
        "08:00",
        "10:00",
        "12:00",
        "14:00",
        "16:00",
        "18:00",
        "20:00",
        "22:00",
    ];

    const hourly = wantedHours.map((hour) => {
        const index = data.hourly.time.findIndex((t: string) =>
            t.endsWith(hour),
        );

        return {
            time: hour.substring(0, 2) + "h",
            temperature: data.hourly.temperature_2m[index],
            weatherCode: data.hourly.weather_code[index],
        };
    });

    return {
        temperature: data.current.temperature_2m,
        apparentTemperature: data.current.apparent_temperature,
        humidity: data.current.relative_humidity_2m,
        windSpeed: data.current.wind_speed_10m,
        weatherCode: data.current.weather_code,
        currentTime: data.current.time,
        isDay: data.current.is_day === 1,
        timezone: data.timezone,
        forecastHourly,
        daily,
        hourly,
    };
}
