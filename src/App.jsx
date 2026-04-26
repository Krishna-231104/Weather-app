import axios from 'axios';
import { Droplet, GlassWater, Sun, Wind, Search, Moon, Star, StarOff } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Player } from '@lottiefiles/react-lottie-player';

// Lottie animation URLs (free from LottieFiles CDN)
const lottieIcons = {
  Clear:        'https://assets2.lottiefiles.com/packages/lf20_xlmz9xwm.json',
  Clouds:       'https://assets2.lottiefiles.com/packages/lf20_kn9hhsez.json',
  Rain:         'https://assets9.lottiefiles.com/packages/lf20_rpC1Rd.json',
  Drizzle:      'https://assets9.lottiefiles.com/packages/lf20_rpC1Rd.json',
  Snow:         'https://assets2.lottiefiles.com/packages/lf20_1cyi0mcy.json',
  Thunderstorm: 'https://assets9.lottiefiles.com/packages/lf20_jvhvfsfq.json',
  Mist:         'https://assets2.lottiefiles.com/packages/lf20_kn9hhsez.json',
  Fog:          'https://assets2.lottiefiles.com/packages/lf20_kn9hhsez.json',
  default:      'https://assets2.lottiefiles.com/packages/lf20_kn9hhsez.json',
};

const weatherBackgrounds = {
  Clear:        { day: 'linear-gradient(135deg, #0a2e0a 0%, #1a5c1a 30%, #2d8a2d 60%, #f59e0b 100%)', night: 'linear-gradient(135deg, #050d05 0%, #0a1a0a 40%, #0d2b0d 70%, #1a1a3e 100%)', accent: '#4ade80', label: 'Clear Sky' },
  Clouds:       { day: 'linear-gradient(135deg, #0a1a0a 0%, #1a2e1a 30%, #2a3d2a 60%, #3d5c3d 100%)', night: 'linear-gradient(135deg, #050a05 0%, #0d150d 40%, #141e14 70%, #1a2a1a 100%)', accent: '#86efac', label: 'Cloudy' },
  Rain:         { day: 'linear-gradient(135deg, #050f05 0%, #0a1f0f 30%, #0d2b1a 60%, #1a3d2a 100%)', night: 'linear-gradient(135deg, #020702 0%, #050f07 40%, #080f08 70%, #0d1a0d 100%)', accent: '#34d399', label: 'Rainy' },
  Drizzle:      { day: 'linear-gradient(135deg, #050f05 0%, #0a1f0f 30%, #0d2b1a 60%, #1a3d2a 100%)', night: 'linear-gradient(135deg, #020702 0%, #050f07 40%, #080f08 70%, #0d1a0d 100%)', accent: '#34d399', label: 'Drizzle' },
  Snow:         { day: 'linear-gradient(135deg, #0a1a0a 0%, #0f2a0f 30%, #1a3a1a 60%, #e0f0e0 100%)', night: 'linear-gradient(135deg, #050a05 0%, #0a140a 40%, #0f1e0f 70%, #1a2a1a 100%)', accent: '#a7f3d0', label: 'Snowy' },
  Thunderstorm: { day: 'linear-gradient(135deg, #020502 0%, #050a05 30%, #0a0f0a 60%, #1a1a05 100%)', night: 'linear-gradient(135deg, #010201 0%, #020502 40%, #050a05 70%, #0a0d05 100%)', accent: '#fde047', label: 'Thunderstorm' },
  Mist:         { day: 'linear-gradient(135deg, #0a150a 0%, #142014 30%, #1e2e1e 60%, #2a3d2a 100%)', night: 'linear-gradient(135deg, #050a05 0%, #0a0f0a 40%, #0f140f 70%, #141e14 100%)', accent: '#6ee7b7', label: 'Misty' },
  Fog:          { day: 'linear-gradient(135deg, #0a150a 0%, #142014 30%, #1e2e1e 60%, #2a3d2a 100%)', night: 'linear-gradient(135deg, #050a05 0%, #0a0f0a 40%, #0f140f 70%, #141e14 100%)', accent: '#6ee7b7', label: 'Foggy' },
  default:      { day: 'linear-gradient(135deg, #0a1a0a 0%, #0f2a0f 30%, #1a3d1a 60%, #0d0d0d 100%)', night: 'linear-gradient(135deg, #020502 0%, #050a05 40%, #0a0f0a 70%, #0d0d0d 100%)', accent: '#4ade80', label: 'Weather' },
};

const getBackground = (weatherMain, isNight) => {
  const config = weatherBackgrounds[weatherMain] || weatherBackgrounds.default;
  return { bg: isNight ? config.night : config.day, accent: config.accent };
};

const isNightTime = (dt, timezone) => {
  const utcSeconds = dt + timezone;
  const hour = Math.floor((utcSeconds % 86400) / 3600);
  return hour < 6 || hour >= 19;
};

const formatTime = (unix, timezone) => {
  const date = new Date((unix + timezone) * 1000);
  let h = date.getUTCHours(), m = date.getUTCMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m.toString().padStart(2, '0')} ${ampm}`;
};

const AQI_LABELS = ['', 'Good', 'Fair', 'Moderate', 'Poor', 'Very Poor'];
const AQI_COLORS = ['', '#4ade80', '#a3e635', '#fde047', '#fb923c', '#f87171'];

const App = () => {
  const apiKey = import.meta.env.VITE_OPEN_WEATHER_API_KEY;

  const [city, setCity] = useState('');
  const [weatherData, setWeatherData] = useState(null);
  const [forecastData, setForecastData] = useState(null);
  const [aqiData, setAqiData] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [darkMode, setDarkMode] = useState(true);
  const [bgStyle, setBgStyle] = useState({ bg: weatherBackgrounds.default.day, accent: '#4ade80' });
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState(() => JSON.parse(localStorage.getItem('weatherHistory') || '[]'));
  const [showHistory, setShowHistory] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);

  // Search any city via geocoding API
  const searchCitySuggestions = async (value) => {
    if (value.length < 2) { setSuggestions([]); return; }
    try {
      const res = await axios.get(
        `https://api.openweathermap.org/geo/1.0/direct?q=${value}&limit=6&appid=${apiKey}`
      );
      setSuggestions(res.data.map(c => ({
        name: c.name,
        country: c.country,
        state: c.state,
        lat: c.lat,
        lon: c.lon,
        display: `${c.name}${c.state ? ', ' + c.state : ''}, ${c.country}`,
      })));
    } catch (e) {
      setSuggestions([]);
    }
  };

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setCity(value);
    searchCitySuggestions(value);
  };

  const fetchAllData = async (lat, lon, displayName) => {
    setLoading(true);
    setSuggestions([]);
    setCity('');
    try {
      const [weatherRes, forecastRes, aqiRes] = await Promise.all([
        axios.get(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}`),
        axios.get(`https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&cnt=40`),
        axios.get(`https://api.openweathermap.org/data/2.5/air_pollution?lat=${lat}&lon=${lon}&appid=${apiKey}`),
      ]);

      setWeatherData(weatherRes.data);
      setForecastData(forecastRes.data);
      setAqiData(aqiRes.data);

      const night = isNightTime(weatherRes.data.dt, weatherRes.data.timezone);
      setBgStyle(getBackground(weatherRes.data.weather[0].main, night));

      // Save to history
      const newEntry = { name: displayName || weatherRes.data.name, lat, lon, time: Date.now() };
      setHistory(prev => {
        const filtered = prev.filter(h => h.name !== newEntry.name).slice(0, 4);
        const updated = [newEntry, ...filtered];
        localStorage.setItem('weatherHistory', JSON.stringify(updated));
        return updated;
      });
    } catch (err) {
      console.error(err);
      alert('Could not fetch weather. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestionClick = (s) => {
    fetchAllData(s.lat, s.lon, s.display);
  };

  // Geolocation
  const handleGeolocate = () => {
    if (!navigator.geolocation) { alert('Geolocation not supported.'); return; }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        // Reverse geocode to get city name
        try {
          const res = await axios.get(
            `https://api.openweathermap.org/geo/1.0/reverse?lat=${latitude}&lon=${longitude}&limit=1&appid=${apiKey}`
          );
          const name = res.data[0] ? `${res.data[0].name}, ${res.data[0].country}` : 'Your Location';
          await fetchAllData(latitude, longitude, name);
        } catch {
          await fetchAllData(latitude, longitude, 'Your Location');
        }
        setGeoLoading(false);
      },
      () => { alert('Location access denied.'); setGeoLoading(false); }
    );
  };

  const getDailyForecast = () => {
    if (!forecastData) return [];
    const days = {};
    forecastData.list.forEach((item) => {
      const date = new Date(item.dt * 1000);
      const day = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
      const hour = date.getHours();
      if (!days[day] || Math.abs(hour - 12) < Math.abs(new Date(days[day].dt * 1000).getHours() - 12)) {
        days[day] = item;
      }
    });
    return Object.entries(days).slice(0, 5);
  };

  useEffect(() => {
    // Try geolocation on load, fallback to Mumbai
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude, longitude } = pos.coords;
          try {
            const res = await axios.get(
              `https://api.openweathermap.org/geo/1.0/reverse?lat=${latitude}&lon=${longitude}&limit=1&appid=${apiKey}`
            );
            const name = res.data[0] ? `${res.data[0].name}, ${res.data[0].country}` : 'Your Location';
            fetchAllData(latitude, longitude, name);
          } catch {
            fetchAllData(latitude, longitude, 'Your Location');
          }
        },
        () => fetchAllData(19.076, 72.8777, 'Mumbai, IN')
      );
    } else {
      fetchAllData(19.076, 72.8777, 'Mumbai, IN');
    }
  }, []);

  const accent = bgStyle.accent;
  const aqi = aqiData?.list?.[0]?.main?.aqi;

  return (
    <div
      className="min-h-screen transition-all duration-700 font-mono"
      style={{ background: bgStyle.bg }}
    >
      {/* Noise texture */}
      <div
        className="fixed inset-0 pointer-events-none opacity-10"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='1'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'repeat',
          backgroundSize: '128px',
        }}
      />

      <div className="relative z-10 max-w-4xl mx-auto px-4 py-8">

        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-widest uppercase" style={{ color: accent }}>
              WeatherNow
            </h1>
            <p className="text-xs tracking-widest mt-1" style={{ color: accent + '88' }}>
              {weatherData
                ? `${weatherData.name}, ${weatherData.sys.country} · ${weatherBackgrounds[weatherData.weather[0].main]?.label || 'Weather'}`
                : 'Detecting location...'}
            </p>
          </div>
          <button
            onClick={() => setDarkMode(!darkMode)}
            className="flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-semibold transition-all duration-300"
            style={{ borderColor: accent + '55', color: accent, background: '#ffffff10' }}
          >
            {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            {darkMode ? 'Light' : 'Dark'}
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative mb-4">
          <div
            className="flex items-center rounded-2xl overflow-hidden border"
            style={{ borderColor: accent + '33', background: '#00000040' }}
          >
            <input
              type="text"
              placeholder="Search any city worldwide..."
              value={city}
              onChange={handleSearchChange}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && suggestions.length > 0) handleSuggestionClick(suggestions[0]);
              }}
              onFocus={() => history.length > 0 && setShowHistory(true)}
              onBlur={() => setTimeout(() => setShowHistory(false), 150)}
              className="flex-1 px-5 py-4 bg-transparent text-white placeholder-white/40 focus:outline-none text-sm tracking-wider"
            />
            {/* Geolocation button */}
            <button
              onClick={handleGeolocate}
              className="px-3 py-4 transition-all"
              style={{ color: accent }}
              title="Use my location"
            >
              {geoLoading
                ? <span className="animate-spin inline-block text-lg">⊙</span>
                : <span className="text-lg">◎</span>}
            </button>
            <button onClick={() => suggestions.length > 0 && handleSuggestionClick(suggestions[0])} className="px-5 py-4" style={{ color: accent }}>
              <Search size={20} />
            </button>
          </div>

          {/* Suggestions dropdown */}
          {suggestions.length > 0 && (
            <ul
              className="absolute z-20 w-full mt-2 rounded-2xl overflow-hidden shadow-2xl border"
              style={{ background: '#0a1a0a', borderColor: accent + '33' }}
            >
              {suggestions.map((s, i) => (
                <li
                  key={i}
                  onMouseDown={() => handleSuggestionClick(s)}
                  className="px-5 py-3 cursor-pointer text-sm tracking-wider transition-all hover:bg-white/5"
                  style={{ color: '#ffffffaa' }}
                >
                  📍 {s.display}
                </li>
              ))}
            </ul>
          )}

          {/* Search history dropdown */}
          {showHistory && suggestions.length === 0 && history.length > 0 && (
            <ul
              className="absolute z-20 w-full mt-2 rounded-2xl overflow-hidden shadow-2xl border"
              style={{ background: '#0a1a0a', borderColor: accent + '33' }}
            >
              <li className="px-5 py-2 text-xs tracking-widest uppercase" style={{ color: accent + '66' }}>Recent Searches</li>
              {history.map((h, i) => (
                <li
                  key={i}
                  onMouseDown={() => fetchAllData(h.lat, h.lon, h.name)}
                  className="px-5 py-3 cursor-pointer text-sm tracking-wider transition-all hover:bg-white/5 flex items-center gap-2"
                  style={{ color: '#ffffffaa' }}
                >
                  🕐 {h.name}
                </li>
              ))}
            </ul>
          )}
        </div>

        {loading && (
          <div className="text-center py-20" style={{ color: accent }}>
            <div className="text-2xl tracking-widest animate-pulse">FETCHING DATA...</div>
          </div>
        )}

        {weatherData && !loading && (
          <>
            {/* Main Card */}
            <div
              className="rounded-3xl p-8 mb-6 border relative overflow-hidden"
              style={{ borderColor: accent + '22', background: '#00000050' }}
            >
              <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full opacity-10 blur-3xl" style={{ background: accent }} />
              <div className="flex flex-col md:flex-row justify-between items-center gap-6 relative z-10">
                <div>
                  <div className="flex items-start gap-2 mb-2">
                    <span className="text-8xl font-black leading-none" style={{ color: accent }}>
                      {Math.round(weatherData.main.temp - 273.15)}
                    </span>
                    <span className="text-3xl mt-2" style={{ color: accent + 'aa' }}>°C</span>
                  </div>
                  <p className="text-white/80 text-xl font-semibold tracking-wide mb-1">
                    {weatherData.name}, {weatherData.sys.country}
                  </p>
                  <p className="text-white/50 text-sm tracking-widest uppercase">
                    {weatherData.weather[0].description}
                  </p>
                  <div className="flex gap-4 mt-4 text-sm" style={{ color: accent + 'aa' }}>
                    <span>H: {Math.round(weatherData.main.temp_max - 273.15)}°</span>
                    <span>L: {Math.round(weatherData.main.temp_min - 273.15)}°</span>
                  </div>
                </div>
                {/* Lottie animation */}
                <div className="w-32 h-32">
                  <Player
                    autoplay
                    loop
                    src={lottieIcons[weatherData.weather[0].main] || lottieIcons.default}
                    style={{ width: '100%', height: '100%' }}
                  />
                </div>
              </div>
            </div>

            {/* Info Boxes */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              {[
                { icon: <Droplet size={24} />, title: 'Humidity', value: `${weatherData.main.humidity}%` },
                { icon: <GlassWater size={24} />, title: 'Pressure', value: `${weatherData.main.pressure} hPa` },
                { icon: <Wind size={24} />, title: 'Wind', value: `${weatherData.wind.speed} m/s` },
                { icon: <Sun size={24} />, title: 'Feels Like', value: `${Math.round(weatherData.main.feels_like - 273.15)}°C` },
              ].map(({ icon, title, value }) => (
                <div
                  key={title}
                  className="rounded-2xl p-4 border flex flex-col items-center gap-2 transition-transform hover:scale-105"
                  style={{ borderColor: accent + '22', background: '#00000040' }}
                >
                  <div style={{ color: accent }}>{icon}</div>
                  <p className="text-white/40 text-xs tracking-widest uppercase">{title}</p>
                  <p className="text-white font-bold text-lg">{value}</p>
                </div>
              ))}
            </div>

            {/* Sunrise / Sunset + AQI Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              {/* Sunrise & Sunset */}
              <div
                className="rounded-2xl p-5 border flex justify-around items-center"
                style={{ borderColor: accent + '22', background: '#00000040' }}
              >
                <div className="text-center">
                  <p className="text-xs tracking-widest uppercase mb-1" style={{ color: accent + '88' }}>Sunrise</p>
                  <p className="text-2xl">🌅</p>
                  <p className="text-white font-bold mt-1">
                    {formatTime(weatherData.sys.sunrise, weatherData.timezone)}
                  </p>
                </div>
                <div className="w-px h-12 opacity-20" style={{ background: accent }} />
                <div className="text-center">
                  <p className="text-xs tracking-widest uppercase mb-1" style={{ color: accent + '88' }}>Sunset</p>
                  <p className="text-2xl">🌇</p>
                  <p className="text-white font-bold mt-1">
                    {formatTime(weatherData.sys.sunset, weatherData.timezone)}
                  </p>
                </div>
              </div>

              {/* AQI */}
              {aqi && (
                <div
                  className="rounded-2xl p-5 border flex flex-col justify-center items-center gap-2"
                  style={{ borderColor: accent + '22', background: '#00000040' }}
                >
                  <p className="text-xs tracking-widest uppercase" style={{ color: accent + '88' }}>Air Quality Index</p>
                  <div
                    className="text-3xl font-black"
                    style={{ color: AQI_COLORS[aqi] }}
                  >
                    {AQI_LABELS[aqi]}
                  </div>
                  <div className="flex gap-1 mt-1">
                    {[1, 2, 3, 4, 5].map(i => (
                      <div
                        key={i}
                        className="w-8 h-2 rounded-full"
                        style={{ background: i <= aqi ? AQI_COLORS[aqi] : '#ffffff15' }}
                      />
                    ))}
                  </div>
                  <p className="text-white/30 text-xs">
                    PM2.5: {aqiData.list[0].components.pm2_5} · PM10: {aqiData.list[0].components.pm10}
                  </p>
                </div>
              )}
            </div>

            {/* 5-Day Forecast */}
            {forecastData && (
              <div
                className="rounded-3xl p-6 border"
                style={{ borderColor: accent + '22', background: '#00000040' }}
              >
                <h2 className="text-xs tracking-widest uppercase mb-5 font-semibold" style={{ color: accent + 'aa' }}>
                  5-Day Forecast
                </h2>
                <div className="flex flex-col gap-3">
                  {getDailyForecast().map(([day, item], i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded-xl px-4 py-3"
                      style={{ background: i === 0 ? accent + '15' : 'transparent' }}
                    >
                      <span className="text-white/60 text-sm w-28 tracking-wide">{day}</span>
                      <div className="w-8 h-8">
                        <Player
                          autoplay
                          loop
                          src={lottieIcons[item.weather[0].main] || lottieIcons.default}
                          style={{ width: '100%', height: '100%' }}
                        />
                      </div>
                      <span className="text-white/40 text-xs capitalize hidden md:block w-24">
                        {item.weather[0].description}
                      </span>
                      <div className="flex gap-3 text-sm font-semibold">
                        <span style={{ color: accent }}>{Math.round(item.main.temp_max - 273.15)}°</span>
                        <span className="text-white/30">{Math.round(item.main.temp_min - 273.15)}°</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default App;