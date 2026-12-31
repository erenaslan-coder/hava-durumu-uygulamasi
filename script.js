let aramaController = null;
const form = document.querySelector("#arama-formu");
const sehirInput = document.querySelector("#sehir");
const sehirOnerileri = document.querySelector("#sehir-onerileri");
let onerıZamanlayici;

sehirInput.addEventListener("input", () => {
  clearTimeout(onerıZamanlayici);

  const arananSehir = sehirInput.value.trim();

  sehirOnerileri.innerHTML = "";

  if (arananSehir.length < 2) return;

  onerıZamanlayici = setTimeout(async () => {
    try {
      const cevap = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(arananSehir)}&count=5&language=${dil}&format=json`
      );

      const veri = await cevap.json();

      sehirOnerileri.innerHTML = "";

      (veri.results || []).forEach((sehir) => {
        const onerı = document.createElement("div");
        onerı.className = "sehir-onerisi";
        onerı.textContent = `${sehir.name}${sehir.admin1 ? ", " + sehir.admin1 : ""}, ${sehir.country}`;

        onerı.addEventListener("click", () => {
          sehirInput.value = sehir.name;
          sehirOnerileri.innerHTML = "";
          havaDurumunuGetir(sehir.name);
        });

        sehirOnerileri.appendChild(onerı);
      });
    } catch (hata) {
      console.error("Şehir önerileri alınamadı:", hata);
    }
  }, 300);
});
sehirInput.addEventListener("keydown", (olay) => {
  const oneriler = sehirOnerileri.querySelectorAll(".sehir-onerisi");

  if (oneriler.length === 0) return;

  let seciliIndex = [...oneriler].findIndex((oge) =>
    oge.classList.contains("secili")
  );

  if (olay.key === "ArrowDown") {
    olay.preventDefault();

    seciliIndex = (seciliIndex + 1) % oneriler.length;
  } 
  else if (olay.key === "ArrowUp") {
    olay.preventDefault();

    seciliIndex =
      (seciliIndex - 1 + oneriler.length) % oneriler.length;
  } 
  else if (olay.key === "Enter" && seciliIndex !== -1) {
    olay.preventDefault();
    oneriler[seciliIndex].click();
    return;
  } 
  else if (olay.key === "Escape") {
    sehirOnerileri.innerHTML = "";
    return;
  } 
  else {
    return;
  }

  oneriler.forEach((oge, index) => {
    oge.classList.toggle("secili", index === seciliIndex);
  });
});
const yuklemeEkrani = document.querySelector("#yukleme-ekrani");
const mesaj = document.querySelector("#mesaj");
const sonuc = document.querySelector("#sonuc");
const gecmisAlani = document.querySelector("#gecmis-alani");
const gecmisKutusu = document.querySelector("#gecmis");
const konumButonu = document.querySelector("#konum-butonu");
const birimSecici = document.querySelector("#birim");
const dilSecici = document.querySelector("#dil");
const temaButonu = document.querySelector("#tema-butonu");
const favoriAlani = document.querySelector("#favori-alani");
const favorilerKutusu = document.querySelector("#favoriler");
const havaUyarilari = document.querySelector("#hava-uyarilari");
const uyariListesi = document.querySelector("#uyari-listesi");
let sicaklikGrafigi = null;
let sonArama = null;
let dil = localStorage.getItem("dil") || "tr";
function yuklemeyiGoster() {
  yuklemeEkrani.classList.remove("gizli");
}

function yuklemeyiGizle() {
  yuklemeEkrani.classList.add("gizli");
}

const havaKodlari = {
  0: ["Açık", "Clear sky", "☀️"],
  1: ["Çoğunlukla açık", "Mainly clear", "🌤️"],
  2: ["Parçalı bulutlu", "Partly cloudy", "⛅"],
  3: ["Kapalı", "Overcast", "☁️"],

  45: ["Sisli", "Fog", "🌫️"],
  48: ["Kırağılı sis", "Rime fog", "🌫️"],

  51: ["Hafif çiseleme", "Light drizzle", "🌦️"],
  53: ["Orta şiddetli çiseleme", "Moderate drizzle", "🌦️"],
  55: ["Yoğun çiseleme", "Dense drizzle", "🌧️"],
  56: ["Hafif donan çiseleme", "Light freezing drizzle", "🌧️❄️"],
  57: ["Yoğun donan çiseleme", "Dense freezing drizzle", "🌧️❄️"],

  61: ["Hafif yağmur", "Slight rain", "🌧️"],
  63: ["Orta şiddetli yağmur", "Moderate rain", "🌧️"],
  65: ["Kuvvetli yağmur", "Heavy rain", "🌧️"],
  66: ["Hafif donan yağmur", "Light freezing rain", "🌧️❄️"],
  67: ["Kuvvetli donan yağmur", "Heavy freezing rain", "🌧️❄️"],

  71: ["Hafif kar yağışı", "Slight snowfall", "🌨️"],
  73: ["Orta şiddetli kar", "Moderate snowfall", "🌨️"],
  75: ["Yoğun kar yağışı", "Heavy snowfall", "❄️"],
  77: ["Kar taneleri", "Snow grains", "❄️"],

  80: ["Hafif sağanak", "Slight rain showers", "🌦️"],
  81: ["Orta şiddetli sağanak", "Moderate rain showers", "🌧️"],
  82: ["Kuvvetli sağanak", "Violent rain showers", "⛈️"],

  85: ["Hafif kar sağanağı", "Slight snow showers", "🌨️"],
  86: ["Yoğun kar sağanağı", "Heavy snow showers", "❄️"],

  95: ["Gök gürültülü fırtına", "Thunderstorm", "⛈️"],
  96: ["Hafif dolulu fırtına", "Thunderstorm with slight hail", "⛈️"],
  97: ["Kuvvetli gök gürültülü fırtına", "Heavy thunderstorm", "⛈️"],
  99: ["Yoğun dolulu fırtına", "Thunderstorm with heavy hail", "⛈️"]
};

const metinler = {
  tr: { pageTitle: "Hava Durumu", title: "Hava Durumu", subtitle: "Bir şehir yaz ve güncel hava durumunu öğren.", cityLabel: "Şehir adı", placeholder: "Örnek: İstanbul", search: "Ara", useLocation: "📍 Konumumu kullan", unit: "Sıcaklık birimi:", language: "Dil:", humidity: "Nem", feelsLike: "Hissedilen sıcaklık", wind: "Rüzgâr",humidity: "Nem",
wind: "Rüzgâr",
uvIndex: "UV İndeksi", uvRisk: "UV Risk Seviyesi",
  airQuality: "Hava Kalitesi",
aqi: "Hava Kalitesi İndeksi (AQI)",
pm25: "PM2.5",
pm10: "PM10",
aqiRisk: "Hava Kalitesi Durumu",
moonPhase: "Ay Evreleri",
moonPhaseName: "Mevcut Ay Evresi",
moonIllumination: "Aydınlanma Oranı",
nextFullMoon: "Sonraki Dolunay",
nextNewMoon: "Sonraki Yeni Ay",      
uvLow: "Düşük",
uvModerate: "Orta",
uvHigh: "Yüksek",
uvVeryHigh: "Çok yüksek",
uvExtreme: "Aşırı yüksek",forecast: "7 günlük tahmin", hourlyForecast:"Saatlik Tahmin",recentSearches: "Son aramalar", loading: "Yükleniyor...", cityNotFound: "Şehir bulunamadı. Yazımı kontrol edip tekrar dene.", genericError: "Bir sorun oluştu. Tekrar dene.", currentLocation: "Mevcut konum", gettingLocation: "Konumun alınıyor...", noGeolocation: "Tarayıcın konum özelliğini desteklemiyor.", weatherError: "Hava durumu alınamadı. Tekrar dene.", locationDenied: "Konum izni verilmedi. Bir şehir adıyla arama yapabilirsin.", themeLabel: "Karanlık temayı aç", themeLabelDark: "Aydınlık temayı aç", windUnit: "km/sa", temperatureChart: "Saaatlik Sıcaklık Grafiği",rain: "yağmur",
sunrise: "Gün doğumu",
sunset: "Gün batımı",
   snow: "kar",
light: "Hafif",
moderate: "Orta şiddetli",
heavy: "Kuvvetli",
expected: "bekleniyor",
noAlerts: "☀️ Bu şehir için yağmur veya kar uyarısı yok.",
 storm: "gök gürültülü fırtına",      
favoriteNoAlerts: "☀️ Favori şehirlerinde yağmur veya kar uyarısı yok." ,locale: "tr-TR" },
  en: { pageTitle: "Weather", title: "Weather", subtitle: "Enter a city to see the current weather.", cityLabel: "City name", placeholder: "Example: London", search: "Search", useLocation: "📍 Use my location", unit: "Temperature unit:", language: "Language:", humidity: "Humidity", feelsLike: "Feels like", wind: "Wind",humidity: "Humidity",
wind: "Wind",
uvIndex: "UV Index",uvRisk: "UV Risk Level",
 airQuality: "Air Quality",
aqi: "Air Quality Index (AQI)",
pm25: "PM2.5",
pm10: "PM10",
aqiRisk: "Air Quality Status",
moonPhase: "Moon Phases",
moonPhaseName: "Current Moon Phase",
moonIllumination: "Illumination",
nextFullMoon: "Next Full Moon",
nextNewMoon: "Next New Moon",       
uvLow: "Low",
uvModerate: "Moderate",
uvHigh: "High",
uvVeryHigh: "Very high",
uvExtreme: "Extreme", forecast: "7-day forecast", hourlyForecast: "Hourly Forecast",recentSearches: "Recent searches", loading: "Loading...", cityNotFound: "City not found. Check the spelling and try again.", genericError: "Something went wrong. Please try again.", currentLocation: "Current location", gettingLocation: "Getting your location...", noGeolocation: "Your browser does not support location services.", weatherError: "Weather data could not be retrieved. Please try again.", locationDenied: "Location permission was not granted. You can search by city name.", themeLabel: "Enable dark theme", themeLabelDark: "Enable light theme", windUnit: "km/h", temperatureChart: "Hourly Temperature Chart", rain: "rain",
  sunrise: "Sunrise",
sunset: "Sunset",      
snow: "snow",
light: "Light",
moderate: "Moderate",
heavy: "Heavy",
expected: "expected",
noAlerts: "☀️ No rain or snow alerts for this city.",
 storm: "thunderstorm",      
favoriteNoAlerts: "☀️ No rain or snow alerts in your favorite cities.",locale: "en-US" }
};

function t(anahtar) {
  return metinler[dil][anahtar];
}

async function veriGetir(url) {
  const yanit = await fetch(url);

  if (!yanit.ok) {
    throw new Error(t("genericError"));
  }

  return await yanit.json();
}

form.addEventListener("submit", async (olay) => {
  olay.preventDefault();
  havaDurumunuGetir(sehirInput.value.trim());
});

async function havaDurumunuGetir(sehir) {
  console.log("havaDurumunuGetir çalıştı:", sehir);
  if (!sehir) return;
  
yuklemeyiGoster();
  
  mesaj.textContent = t("loading");
  sonuc.classList.add("gizli");

  try {
    const konumVerisi = await veriGetir(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(sehir)}&count=1&language=${dil}&format=json`
    );

    const konum = konumVerisi.results?.[0];

    if (!konum) {
      throw new Error(t("cityNotFound"));
    }

     const havaVerisi = await veriGetir(
  `https://api.open-meteo.com/v1/forecast?latitude=${konum.latitude}&longitude=${konum.longitude},timezone: sonuc.results[0].timezone,
  &current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m&&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max&forecast_days=7&timezone=auto`
);
    const havaKalitesiVerisi = await veriGetir(
  `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${konum.latitude}&longitude=${konum.longitude},timezone: sonuc.results[0].timezone,
  &current=us_aqi,pm2_5,pm10&timezone=auto`
);
    console.log("Hava kalitesi API yanıtı:", havaKalitesiVerisi);

    if (!havaVerisi.current || !havaVerisi.daily || !havaVerisi.hourly) {
      throw new Error(t("weatherError"));
    }

    sonArama = {
  konum: {
    name: konum.name,
    country: konum.country
  },
  hava: havaVerisi.current,
  gunluk: havaVerisi.daily,
  saatlik: havaVerisi.hourly,
   havaKalitesi: havaKalitesiVerisi.current   
};

    ekranaYaz();
gecmiseEkle(konum.name);
mesaj.textContent = dil === "tr"
  ? "✓ Hava durumu başarıyla yüklendi."
  : "✓ Weather loaded successfully.";

mesaj.className = "mesaj basarili";
const uyarilar = havaUyarisiGoster(konum.name, havaVerisi.hourly);

uyariListesi.innerHTML = "";

if (uyarilar.length > 0) {
  uyarilar.forEach((uyari) => {
    const p = document.createElement("p");
    p.textContent = uyari;
    uyariListesi.appendChild(p);
  });
} else {
  const p = document.createElement("p");
  p.textContent = t("noAlerts");
  uyariListesi.appendChild(p);
}

havaUyarilari.classList.remove("gizli");

  } catch (hata) {
    mesaj.textContent = hata.message || t("genericError");
    mesaj.className = "mesaj hata";
  } finally {
    yuklemeyiGizle();
  }
}

function uvRiskiniHesapla(uv) {
  if (uv <= 2) return t("uvLow");
  if (uv <= 5) return t("uvModerate");
  if (uv <= 7) return t("uvHigh");
  if (uv <= 10) return t("uvVeryHigh");
  return t("uvExtreme");
}

function ekranaYaz() {
  if (!sonArama) return;

  const { konum, hava, gunluk, saatlik, havaKalitesi } = sonArama;
  // Gün doğumu ve gün batımı saatleri
const gunDogumu = gunluk.sunrise?.[0];
const gunBatimi = gunluk.sunset?.[0];
  const uvIndeksi = gunluk.uv_index_max?.[0];

document.querySelector("#uv-indeksi").textContent =
  uvIndeksi !== undefined ? uvIndeksi : "--";
  const uvRiskAlani = document.querySelector("#uv-risk");

uvRiskAlani.textContent =
  uvIndeksi !== undefined ? uvRiskiniHesapla(uvIndeksi) : "--";

if (uvIndeksi !== undefined) {
  if (uvIndeksi <= 2) {
    uvRiskAlani.style.color = "green";
  } else if (uvIndeksi <= 5) {
    uvRiskAlani.style.color = "gold";
  } else if (uvIndeksi <= 7) {
    uvRiskAlani.style.color = "darkorange";
  } else if (uvIndeksi <= 10) {
    uvRiskAlani.style.color = "red";
  } else {
    uvRiskAlani.style.color = "purple";
  }
} else {
  uvRiskAlani.style.color = "";
}
  document.querySelector("#aqi-degeri").textContent =
  havaKalitesi?.us_aqi ?? "--";

document.querySelector("#pm25-degeri").textContent =
  havaKalitesi?.pm2_5 ?? "--";

document.querySelector("#pm10-degeri").textContent =
  havaKalitesi?.pm10 ?? "--";
  const aqiRiskAlani = document.querySelector("#aqi-risk");
const aqi = havaKalitesi?.us_aqi;

if (aqi !== undefined && aqi !== null) {
  if (aqi <= 50) {
    aqiRiskAlani.textContent = dil === "tr" ? "İyi" : "Good";
    aqiRiskAlani.style.color = "green";
  } else if (aqi <= 100) {
    aqiRiskAlani.textContent = dil === "tr" ? "Orta" : "Moderate";
    aqiRiskAlani.style.color = "gold";
  } else if (aqi <= 150) {
    aqiRiskAlani.textContent =
      dil === "tr" ? "Hassas Gruplar İçin Sağlıksız" : "Unhealthy for Sensitive Groups";
    aqiRiskAlani.style.color = "darkorange";
  } else if (aqi <= 200) {
    aqiRiskAlani.textContent = dil === "tr" ? "Sağlıksız" : "Unhealthy";
    aqiRiskAlani.style.color = "red";
  } else if (aqi <= 300) {
    aqiRiskAlani.textContent = dil === "tr" ? "Çok Sağlıksız" : "Very Unhealthy";
    aqiRiskAlani.style.color = "purple";
  } else {
    aqiRiskAlani.textContent = dil === "tr" ? "Tehlikeli" : "Hazardous";
    aqiRiskAlani.style.color = "maroon";
  }
} else {
  aqiRiskAlani.textContent = "--";
  aqiRiskAlani.style.color = "";
}

document.querySelector("#gun-dogumu").textContent =
  gunDogumu ? gunDogumu.slice(11, 16) : "--:--";

document.querySelector("#gun-batimi").textContent =
  gunBatimi ? gunBatimi.slice(11, 16) : "--:--";
  const havaBilgisi = havaKodlari[hava.weather_code] || ["Bilinmiyor", "Unknown", "🌡️"];
  const aciklama = dil === "tr" ? havaBilgisi[0] : havaBilgisi[1];
  const emoji = havaBilgisi[2];

  document.querySelector("#sehir-adi").textContent =
    konum.country ? `${konum.name}, ${konum.country}` : konum.name;

  document.querySelector("#sicaklik").textContent = sicaklikYaz(hava.temperature_2m);
  document.querySelector("#hissedilen-sicaklik").textContent =
  sicaklikYaz(hava.apparent_temperature);
  document.querySelector("#ikon").textContent = emoji;
  document.querySelector("#durum").textContent = aciklama;
  document.querySelector("#nem").textContent = `%${hava.relative_humidity_2m}`;
  document.querySelector("#ruzgar").textContent = `${hava.wind_speed_10m} ${t("windUnit")}`;
const favoriButonu = document.querySelector("#favori-ekle");

if (favoriButonu) {
  favoriButonu.remove();
}

const yeniButon = document.createElement("button");
yeniButon.id = "favori-ekle";
yeniButon.textContent = "⭐ Favorilere ekle";

yeniButon.addEventListener("click", () => {
  favoriyeEkle(konum.name);
});

document.querySelector("#sonuc").appendChild(yeniButon);
  tahminiYaz(gunluk);
  saatlikTahminiYaz(saatlik, hava.time);
  sicaklikGrafiginiCiz(saatlik, hava.time);
  gunlukSicaklikGrafiginiCiz(gunluk);
  yagisGrafiginiCiz(saatlik, hava.time);
  ruzgarGrafiginiCiz(saatlik, hava.time);
  arkaPlaniDegistir(hava.weather_code);

  const kod = hava.weather_code;
  const alan = document.querySelector("#hava-efekti");

  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 97, 99].includes(kod)) {
    yagmurEfektiOlustur();
  } else if ([71, 73, 75, 77, 85, 86].includes(kod)) {
    karEfektiOlustur();
  } else if ([2, 3, 45, 48].includes(kod)) {
    bulutEfektiOlustur();
  } else if (alan) {
    alan.innerHTML = "";
  }
  sonuc.classList.remove("gizli");
}


function sicaklikYaz(celsius) {
  if (birimSecici.value === "F") return `${Math.round((celsius * 9) / 5 + 32)}°F`;
  return `${Math.round(celsius)}°C`;
}

function tahminiYaz(gunluk) {
  const tahminKutusu = document.querySelector("#tahmin");
  tahminKutusu.innerHTML = "";

  const tumDusukler = gunluk.temperature_2m_min;
  const tumYuksekler = gunluk.temperature_2m_max;

  const genelMin = Math.min(...tumDusukler);
  const genelMax = Math.max(...tumYuksekler);
  const fark = genelMax - genelMin || 1;

  gunluk.time.forEach((tarih, index) => {
    const gun = new Date(`${tarih}T12:00:00`)
      .toLocaleDateString(t("locale"), { weekday: "short" });

    const havaBilgisi =
      havaKodlari[gunluk.weather_code[index]] || ["", "", "🌡️"];

    const emoji = havaBilgisi[2];
    const kod = gunluk.weather_code[index];

let kartSinifi = "gun-normal";

if (kod === 0 || kod === 1) {
  kartSinifi = "gun-gunesli";
} else if (kod === 2 || kod === 3) {
  kartSinifi = "gun-bulutlu";
} else if ([45, 48].includes(kod)) {
  kartSinifi = "gun-sisli";
} else if (kod >= 51 && kod <= 67 || kod >= 80 && kod <= 82) {
  kartSinifi = "gun-yagmurlu";
} else if (kod >= 71 && kod <= 86) {
  kartSinifi = "gun-karli";
} else if (kod >= 95 && kod <= 99) {
  kartSinifi = "gun-firtinali";
}

    const dusuk = tumDusukler[index];
    const yuksek = tumYuksekler[index];

    const baslangic = ((dusuk - genelMin) / fark) * 100;
    const genislik = ((yuksek - dusuk) / fark) * 100;

    tahminKutusu.innerHTML += `
     <article class="gun ${kartSinifi}">
        <p>${gun}</p>
        <p class="hava-emoji">${emoji}</p>
        <p>${sicaklikYaz(yuksek)} / ${sicaklikYaz(dusuk)}</p>

        <div class="sicaklik-aralik">
          <div class="sicaklik-aralik-cizgi"
               style="left: ${baslangic}%; width: ${genislik}%;">
          </div>
        </div>
      </article>`;
  });
}


konumButonu.addEventListener("click", () => {
  if (!navigator.geolocation) {
    mesaj.textContent = t("noGeolocation");
    return;
  }

  mesaj.textContent = t("gettingLocation");

  navigator.geolocation.getCurrentPosition(
    konumuKullan,
    konumHatasi,
    { enableHighAccuracy: true }
  );
});

async function konumuKullan(pozisyon) {
  const { latitude, longitude } = pozisyon.coords;

  try {
   const havaVerisi = await veriGetir(
  `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m&&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max&forecast_days=7&timezone=auto`
);
    const havaKalitesiVerisi = await veriGetir(
  `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${latitude}&longitude=${longitude}&current=us_aqi,pm2_5,pm10&timezone=auto`
);

if (!havaVerisi.current || !havaVerisi.daily || !havaVerisi.hourly) {
  throw new Error(t("weatherError"));
}
    
   sonArama = {
  konum: {
    name: t("currentLocation"),
    timezone: havaVerisi.timezone
  },
  hava: havaVerisi.current,
  gunluk: havaVerisi.daily,
  saatlik: havaVerisi.hourly,
  havaKalitesi: havaKalitesiVerisi.current
};
    ekranaYaz();
    mesaj.textContent = dil === "tr"
  ? "✓ Hava durumu başarıyla yüklendi."
  : "✓ Weather loaded successfully.";

mesaj.className = "mesaj basarili";

  } catch (hata) {
    mesaj.textContent = hata.message || t("weatherError");
  }
}

function saatlikTahminiYaz(saatlik, simdikiSaat) {
  const kutu = document.querySelector("#saatlik");
  kutu.innerHTML = "";

  if (!saatlik || !saatlik.time) return;

  let baslangic = saatlik.time.findIndex(
    saat => saat >= simdikiSaat
  );

  if (baslangic === -1) baslangic = 0;

  for (
    let i = baslangic;
    i < Math.min(baslangic + 24, saatlik.time.length);
    i++
  ) {
    const saat = saatlik.time[i].slice(11, 16);
    const sicaklik = sicaklikYaz(saatlik.temperature_2m[i]);
    const kod = saatlik.weather_code[i];

    const bilgi = havaKodlari[kod] || [
      "Bilinmiyor",
      "Unknown",
      "🌡️"
    ];

    const aciklama = dil === "tr" ? bilgi[0] : bilgi[1];
    const yagis = saatlik.precipitation_probability[i];

    const kart = document.createElement("article");
    kart.className = "saat-karti";

    kart.innerHTML = `
      <p class="saat">${saat}</p>
      <p class="saat-emoji">${bilgi[2]}</p>
      <p class="saat-sicaklik">${sicaklik}</p>
      <p class="saat-durum">${aciklama}</p>
      <p class="saat-yagis">💧 %${yagis ?? 0}</p>
    `;

    kutu.appendChild(kart);
  }
}


function konumHatasi() {
  mesaj.textContent = t("locationDenied");
}

birimSecici.addEventListener("change", ekranaYaz);

function diliUygula() {
  document.documentElement.lang = dil;
  document.title = t("pageTitle");
  document.querySelectorAll("[data-i18n]").forEach((eleman) => { eleman.textContent = t(eleman.dataset.i18n); });
  sehirInput.placeholder = t("placeholder");
  dilSecici.value = dil;
  if (sonArama?.konum.name === metinler[dil === "tr" ? "en" : "tr"].currentLocation) sonArama.konum.name = t("currentLocation");
  ekranaYaz();
  ayEvreleriniHesapla();
}

dilSecici.addEventListener("change", () => {
  dil = dilSecici.value;

  localStorage.setItem("dil", dil);

  diliUygula();
  favoriUyarilariniKontrolEt();
});

function temayiUygula() {
  const karanlik = document.body.classList.contains("karanlik");
  temaButonu.textContent = karanlik ? "☀️" : "🌙";
  temaButonu.setAttribute("aria-label", karanlik ? t("themeLabelDark") : t("themeLabel"));
}

temaButonu.addEventListener("click", () => { document.body.classList.toggle("karanlik"); localStorage.setItem("tema", document.body.classList.contains("karanlik") ? "karanlik" : "aydinlik"); temayiUygula(); });

function arkaPlaniDegistir(kod) {
  document.body.classList.remove(
    "yagmurlu",
    "karli",
    "bulutlu"
  );

  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 97, 99].includes(kod)) {
    document.body.classList.add("yagmurlu");
  } 
  else if ([71, 73, 75, 77, 85, 86].includes(kod)) {
    document.body.classList.add("karli");
  } 
  else if ([2, 3, 45, 48].includes(kod)) {
    document.body.classList.add("bulutlu");
  }
}

function gecmiseEkle(sehir) {
  const onceki = JSON.parse(localStorage.getItem("arananSehirler")) || [];
  const sehirler = [sehir, ...onceki.filter((ad) => ad.toLocaleLowerCase("tr-TR") !== sehir.toLocaleLowerCase("tr-TR"))].slice(0, 5);
  localStorage.setItem("arananSehirler", JSON.stringify(sehirler));
  gecmisiGoster();
}

function gecmisiGoster() {
  const sehirler = JSON.parse(localStorage.getItem("arananSehirler")) || [];

  gecmisKutusu.innerHTML = "";
  gecmisAlani.classList.toggle("gizli", sehirler.length === 0);

  sehirler.forEach((sehir) => {
    const satir = document.createElement("div");
    satir.className = "gecmis-satiri";

    const buton = document.createElement("button");
    buton.textContent = sehir;

    buton.addEventListener("click", () => {
      sehirInput.value = sehir;
      havaDurumunuGetir(sehir);
    });

    const silButonu = document.createElement("button");
    silButonu.textContent = "✕";
    silButonu.className = "gecmis-sil";

    silButonu.addEventListener("click", () => {
      const yeniListe = sehirler.filter((ad) => ad !== sehir);

      localStorage.setItem("arananSehirler", JSON.stringify(yeniListe));
      gecmisiGoster();
    });

    satir.appendChild(buton);
    satir.appendChild(silButonu);
    gecmisKutusu.appendChild(satir);
  });
}

if (localStorage.getItem("tema") === "karanlik") document.body.classList.add("karanlik");
diliUygula();
temayiUygula();
gecmisiGoster();
favorileriGoster();
favoriUyarilariniKontrolEt();

function sicaklikGrafiginiCiz(saatlik, simdikiSaat) {
  const canvas = document.querySelector("#sicaklik-grafigi");

  if (!canvas || !saatlik || !saatlik.time) return;

  if (typeof Chart === "undefined") {
    console.error("Chart.js yüklenemedi.");
    return;
  }

  let baslangic = saatlik.time.findIndex(
    saat => saat >= simdikiSaat
  );

  if (baslangic === -1) baslangic = 0;

  const bitis = Math.min(baslangic + 24, saatlik.time.length);

  const saatler = saatlik.time.slice(baslangic, bitis);
  const sicakliklar = saatlik.temperature_2m
    .slice(baslangic, bitis)
    .map(deger => birimSecici.value === "F"
      ? Math.round((deger * 9) / 5 + 32)
      : Math.round(deger)
    );

  const etiketler = saatler.map(saat => saat.slice(11, 16));

  if (sicaklikGrafigi) {
    sicaklikGrafigi.destroy();
  }

  const ctx = canvas.getContext("2d");

  sicaklikGrafigi = new Chart(ctx, {
    type: "line",

    data: {
      labels: etiketler,

      datasets: [{
        label: dil === "tr" ? "Sıcaklık" : "Temperature",
        data: sicakliklar,
        borderColor: "#38bdf8",
        backgroundColor: "rgba(56, 189, 248, 0.15)",
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointHoverRadius: 6
      }]
    },

    options: {
  responsive: true,
  maintainAspectRatio: false,
  animation: false,
      onClick: (event, elements) => {
  if (elements.length > 0) {
    const index = elements[0].index;

    alert(
      `${saatler[index]} - ${sicakliklar[index]}°C`
    );
  }
},

      plugins: {
        legend: {
          labels: {
            color: "#ffffff"
          }
        }
      },

      scales: {
        x: {
          ticks: {
            color: "#ffffff",
            maxTicksLimit: 8
          },
          grid: {
            display: false
          }
        },

        y: {
          ticks: {
            color: "#ffffff",
            callback: value => value + "°"
          },
          grid: {
            color: "rgba(255,255,255,0.12)"
          }
        }
      }
    }
  });
}
let gunlukSicaklikGrafigi = null;

function gunlukSicaklikGrafiginiCiz(gunluk) {
  const canvas = document.querySelector("#gunluk-sicaklik-grafigi");

  if (!canvas || !gunluk || !gunluk.time) return;

  if (typeof Chart === "undefined") return;

  if (gunlukSicaklikGrafigi) {
    gunlukSicaklikGrafigi.destroy();
  }

  const enYuksek = gunluk.temperature_2m_max.map(deger =>
    birimSecici.value === "F"
      ? Math.round((deger * 9) / 5 + 32)
      : Math.round(deger)
  );

  const enDusuk = gunluk.temperature_2m_min.map(deger =>
    birimSecici.value === "F"
      ? Math.round((deger * 9) / 5 + 32)
      : Math.round(deger)
  );

  const etiketler = gunluk.time.map(tarih => tarih.slice(5));

  gunlukSicaklikGrafigi = new Chart(canvas.getContext("2d"), {
    type: "line",
    data: {
      labels: etiketler,
      datasets: [
        {
          label: dil === "tr" ? "En yüksek" : "Maximum",
          data: enYuksek,
          borderColor: "#f97316",
          tension: 0.4
        },
        {
          label: dil === "tr" ? "En düşük" : "Minimum",
          data: enDusuk,
          borderColor: "#38bdf8",
          tension: 0.4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: "#ffffff" }
        }
      },
      scales: {
        x: {
          ticks: { color: "#ffffff" }
        },
        y: {
          ticks: {
            color: "#ffffff",
            callback: value => value + "°"
          }
        }
      }
    }
  });
}
let yagisGrafigi = null;
let ruzgarGrafigi = null;

function yagisGrafiginiCiz(saatlik, simdikiSaat) {
  const canvas = document.querySelector("#yagis-grafigi");

  if (!canvas || !saatlik || !saatlik.time) return;

  if (typeof Chart === "undefined") return;

  let baslangic = saatlik.time.findIndex(
    saat => saat >= simdikiSaat
  );

  if (baslangic === -1) baslangic = 0;

  const bitis = Math.min(baslangic + 24, saatlik.time.length);

  const saatler = saatlik.time.slice(baslangic, bitis);
  const yagislar = saatlik.precipitation_probability.slice(
    baslangic,
    bitis
  );

  const etiketler = saatler.map(saat => saat.slice(11, 16));

  if (yagisGrafigi) {
    yagisGrafigi.destroy();
  }

  yagisGrafigi = new Chart(canvas.getContext("2d"), {
    type: "line",
    data: {
      labels: etiketler,
      datasets: [{
        label: dil === "tr" ? "Yağış İhtimali (%)" : "Precipitation Probability (%)",
        data: yagislar,
        borderColor: "#38bdf8",
        backgroundColor: "rgba(56, 189, 248, 0.15)",
        fill: true,
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          ticks: { color: "#ffffff", maxTicksLimit: 8 }
        },
        y: {
          min: 0,
          max: 100,
          ticks: {
            color: "#ffffff",
            callback: value => value + "%"
          }
        }
      },
      plugins: {
        legend: {
          labels: { color: "#ffffff" }
        }
      }
    }
  });
}

function ruzgarGrafiginiCiz(saatlik, simdikiSaat) {
  const canvas = document.querySelector("#ruzgar-grafigi");

  if (!canvas || !saatlik || !saatlik.time) return;
  if (typeof Chart === "undefined") return;

  const ruzgarHizlari = saatlik.wind_speed_10m || [];

  let baslangic = saatlik.time.findIndex(
    saat => saat >= simdikiSaat
  );

  if (baslangic === -1) baslangic = 0;

  const bitis = Math.min(baslangic + 24, saatlik.time.length);

  const saatler = saatlik.time.slice(baslangic, bitis);
  const ruzgar = ruzgarHizlari.slice(baslangic, bitis);

  const etiketler = saatler.map(
    saat => saat.slice(11, 16)
  );

  if (ruzgarGrafigi) ruzgarGrafigi.destroy();

  ruzgarGrafigi = new Chart(canvas.getContext("2d"), {
    type: "line",
    data: {
      labels: etiketler,
      datasets: [{
        label: dil === "tr" ? "Rüzgâr Hızı (km/sa)" : "Wind Speed (km/h)",
        data: ruzgar,
        borderColor: "#f59e0b",
        backgroundColor: "rgba(245, 158, 11, 0.15)",
        fill: true,
        tension: 0.4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: {
          ticks: {
            color: "#ffffff",
            maxTicksLimit: 8
          }
        },
        y: {
          beginAtZero: true,
          ticks: {
            color: "#ffffff"
          }
        }
      },
      plugins: {
        legend: {
          labels: {
            color: "#ffffff"
          }
        }
      }
    }
  });
}

function yagmurEfektiOlustur() {
  const alan = document.querySelector("#hava-efekti");

  if (!alan) return;

  alan.innerHTML = "";

  for (let i = 0; i < 35; i++) {
    const damla = document.createElement("span");

    damla.className = "yagmur-damlası";
    damla.style.left = Math.random() * 100 + "%";
    damla.style.animationDelay = Math.random() * 2 + "s";
    damla.style.animationDuration = (0.6 + Math.random()) + "s";

    alan.appendChild(damla);
  }

}
function bulutEfektiOlustur() {
  const alan = document.querySelector("#hava-efekti");

  if (!alan) return;

  alan.innerHTML = "";

  for (let i = 0; i < 3; i++) {
    const bulut = document.createElement("span");

    bulut.className = "bulut";
    bulut.style.top = (12 + i * 18) + "%";
    bulut.style.animationDelay = (i * 5) + "s";

    alan.appendChild(bulut);
  }
}
function karEfektiOlustur() {
  const alan = document.querySelector("#hava-efekti");
  if (!alan) return;

  alan.innerHTML = "";

  for (let i = 0; i < 50; i++) {
    const kar = document.createElement("span");

    kar.className = "kar-tanesi";
    kar.textContent = "❄";
    kar.style.left = Math.random() * 100 + "%";
    kar.style.animationDelay = Math.random() * 5 + "s";
    kar.style.animationDuration = (3 + Math.random() * 5) + "s";

    alan.appendChild(kar);
  }
}
function favoriyeEkle(sehir) {
  const onceki = JSON.parse(localStorage.getItem("favoriSehirler")) || [];

  if (onceki.includes(sehir)) {
    alert("Bu şehir zaten favorilerinde.");
    return;
  }

  onceki.push(sehir);
  localStorage.setItem("favoriSehirler", JSON.stringify(onceki));

  favorileriGoster();
  favoriUyarilariniKontrolEt();
}
function favorileriGoster() {
  const sehirler = JSON.parse(localStorage.getItem("favoriSehirler")) || [];

  favorilerKutusu.innerHTML = "";
  favoriAlani.classList.toggle("gizli", sehirler.length === 0);

  sehirler.forEach((sehir) => {
    const satir = document.createElement("div");

    const buton = document.createElement("button");
    buton.textContent = "⭐ " + sehir;

    buton.addEventListener("click", () => {
      havaDurumunuGetir(sehir);
    });

    const sil = document.createElement("button");
    sil.textContent = "✖";

    sil.addEventListener("click", () => {
      const yeniListe = sehirler.filter((ad) => ad !== sehir);
      localStorage.setItem("favoriSehirler", JSON.stringify(yeniListe));
      favorileriGoster();
    });

    satir.appendChild(buton);
    satir.appendChild(sil);
    favorilerKutusu.appendChild(satir);
  });
}
function havaUyarisiGoster(sehir, saatlik) {
  const kodlar = saatlik.weather_code || [];
  const ruzgarHizlari = saatlik.wind_speed_10m || [];
  const saatler = saatlik.time || [];
  const uyarilar = [];

  const simdi = new Date();
  let grup = null;
  let ruzgarGrubu = null;

  function grubuBitir() {
    if (!grup) return;

    const zaman = grup.baslangic === grup.bitis
      ? `${dil === "tr" ? "Saat" : "At"} ${grup.baslangic}`
      : `${grup.baslangic}–${grup.bitis}`;

    uyarilar.push(
      `${grup.emoji} ${sehir}: ${zaman} ${grup.seviye} ${grup.metin} ${t("expected")}.`
    );

    grup = null;
  }

  for (let i = 0; i < kodlar.length; i++) {
    const ruzgar = ruzgarHizlari[i] ?? 0;
    const tahminSaati = saatler[i];

    if (!tahminSaati) continue;
    // Kuvvetli rüzgâr kontrolü
if (ruzgar >= 40) {
  if (!ruzgarGrubu) {
    ruzgarGrubu = {
      baslangic: tahminSaati.split("T")[1].slice(0, 5),
      bitis: tahminSaati.split("T")[1].slice(0, 5),
      sonZaman: tahminSaati
    };
  } else {
    ruzgarGrubu.bitis = tahminSaati.split("T")[1].slice(0, 5);
    ruzgarGrubu.sonZaman = tahminSaati;
  }
}

    const fark = new Date(tahminSaati).getTime() - simdi.getTime();

    if (fark < 0) continue;
    if (fark >= 24 * 60 * 60 * 1000) break;

    const kod = kodlar[i];
    const saat = tahminSaati.split("T")[1].slice(0, 5);

    let yeniTip = null;

    // Yağmur
    if ([51, 56, 61, 66, 80].includes(kod)) {
      yeniTip = { emoji: "🌧️", metin: t("rain"), seviye: t("light") };
    } else if ([53, 63, 81].includes(kod)) {
      yeniTip = { emoji: "🌧️", metin: t("rain"), seviye: t("moderate") };
    } else if ([55, 57, 65, 67, 82].includes(kod)) {
      yeniTip = { emoji: "🌧️", metin: t("rain"), seviye: t("heavy") };
    }

    // Kar
    else if ([71, 77, 85].includes(kod)) {
      yeniTip = { emoji: "❄️", metin: t("snow"), seviye: t("light") };
    } else if (kod === 73) {
      yeniTip = { emoji: "❄️", metin: t("snow"), seviye: t("moderate") };
    } else if ([75, 86].includes(kod)) {
      yeniTip = { emoji: "❄️", metin: t("snow"), seviye: t("heavy") };
    }

    // Gök gürültülü fırtına
else if ([95, 96, 97, 99].includes(kod)) {
  yeniTip = {
    emoji: "⛈️",
    metin: t("storm"),
    seviye: [97, 99].includes(kod) ? t("heavy") : t("moderate")
  };
}
    if (!yeniTip) {
      grubuBitir();
      continue;
    }

    const simdikiZaman = new Date(tahminSaati).getTime();

    const ardArda = grup &&
      grup.metin === yeniTip.metin &&
      grup.seviye === yeniTip.seviye &&
      simdikiZaman - new Date(grup.sonZaman).getTime() ===
        60 * 60 * 1000;

    if (ardArda) {
      grup.bitis = saat;
      grup.sonZaman = tahminSaati;
    } else {
      grubuBitir();

      grup = {
        ...yeniTip,
        baslangic: saat,
        bitis: saat,
        sonZaman: tahminSaati
      };
    }
  }
grubuBitir();

if (ruzgarGrubu) {
  const zaman = ruzgarGrubu.baslangic === ruzgarGrubu.bitis
    ? `${dil === "tr" ? "Saat" : "At"} ${ruzgarGrubu.baslangic}`
    : `${ruzgarGrubu.baslangic}–${ruzgarGrubu.bitis}`;

  uyarilar.push(
    `💨 ${sehir}: ${zaman} ${dil === "tr" ? "kuvvetli rüzgâr (40 km/sa ve üzeri)" : "strong wind (40 km/h or higher)"} ${t("expected")}.`
  );
}

return uyarilar;
}




async function favoriUyarilariniKontrolEt() {
  const sehirler =
    JSON.parse(localStorage.getItem("favoriSehirler")) || [];

  uyariListesi.innerHTML = "";

  if (sehirler.length === 0) {
    havaUyarilari.classList.add("gizli");
    return;
  }

  havaUyarilari.classList.remove("gizli");

  for (const sehir of sehirler) {
    try {
      const konumVerisi = await veriGetir(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(sehir)}&count=1&language=${dil}&format=json`
      );

      const konum = konumVerisi.results?.[0];
      if (!konum) continue;

      const veri = await veriGetir(
        `https://api.open-meteo.com/v1/forecast?latitude=${konum.latitude}&longitude=${konum.longitude}&hourly=weather_code&forecast_days=2&timezone=auto`
      );

      const uyarilar = havaUyarisiGoster(sehir, veri.hourly);

      if (uyarilar.length > 0) {
        uyarilar.forEach((uyari) => {
          const p = document.createElement("p");
          p.textContent = uyari;
          uyariListesi.appendChild(p);
        });
      }
    } catch (hata) {
      console.error(sehir, hata);
    }
  }

  if (!uyariListesi.children.length) {
    const p = document.createElement("p");
   p.textContent = t("favoriteNoAlerts");
    uyariListesi.appendChild(p);
  }
}
function ayEvreleriniHesapla() {
  const simdi = new Date();

  // Referans yeni ay tarihi
  const referansYeniAy = new Date("2000-01-06T18:14:00Z");

  // Ortalama ay döngüsü (gün)
  const ayDongusu = 29.530588853;

  const gecenGun =
    (simdi.getTime() - referansYeniAy.getTime()) /
    (1000 * 60 * 60 * 24);

  const yas = ((gecenGun % ayDongusu) + ayDongusu) % ayDongusu;

  const oran = yas / ayDongusu;

  const aydinlanma =
    (1 - Math.cos(2 * Math.PI * oran)) / 2 * 100;

  let evre = "";
  let emoji = "";

  if (yas < 1.85 || yas >= 27.68) {
    evre = dil === "tr" ? "Yeni Ay" : "New Moon";
    emoji = "🌑";
  } else if (yas < 7.38) {
    evre = dil === "tr" ? "Hilal" : "Waxing Crescent";
    emoji = "🌒";
  } else if (yas < 9.23) {
    evre = dil === "tr" ? "İlk Dördün" : "First Quarter";
    emoji = "🌓";
  } else if (yas < 14.77) {
    evre = dil === "tr" ? "Şişkin Ay" : "Waxing Gibbous";
    emoji = "🌔";
  } else if (yas < 16.61) {
    evre = dil === "tr" ? "Dolunay" : "Full Moon";
    emoji = "🌕";
  } else if (yas < 22.15) {
    evre = dil === "tr" ? "Küçülen Şişkin Ay" : "Waning Gibbous";
    emoji = "🌖";
  } else if (yas < 24.00) {
    evre = dil === "tr" ? "Son Dördün" : "Last Quarter";
    emoji = "🌗";
  } else {
    evre = dil === "tr" ? "Küçülen Hilal" : "Waning Crescent";
    emoji = "🌘";
  }

  document.querySelector("#ay-evresi").textContent = evre;
  document.querySelector("#ay-gorseli").textContent = emoji;
  document.querySelector("#ay-aydinlanma").textContent =
    `%${aydinlanma.toFixed(1)}`;
  // Sonraki dolunay ve yeni ay tarihleri
const sonrakiDolunayGunu =
  yas < 14.765 ? 14.765 - yas : ayDongusu - yas + 14.765;

const sonrakiYeniAyGunu = ayDongusu - yas;

const dolunayTarihi = new Date(
  simdi.getTime() + sonrakiDolunayGunu * 86400000
);

const yeniAyTarihi = new Date(
  simdi.getTime() + sonrakiYeniAyGunu * 86400000
);

const tarihSecenekleri = {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: sonArama?.konum?.timezone ||
    Intl.DateTimeFormat().resolvedOptions().timeZone
};

document.querySelector("#sonraki-dolunay").textContent =
  dolunayTarihi.toLocaleDateString(dil === "tr" ? "tr-TR" : "en-US", tarihSecenekleri);

document.querySelector("#sonraki-yeni-ay").textContent =
  yeniAyTarihi.toLocaleDateString(dil === "tr" ? "tr-TR" : "en-US", tarihSecenekleri);
}
