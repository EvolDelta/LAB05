import "dotenv/config";
import express, { Request, Response } from "express";
import path from "path";
const app = express();
const port = 3000;
app.use(express.static(path.join(__dirname, "../public")));
type WeatherResp = {
coord: { lon: number; lat: number };
main: { temp: number };
weather: { description: string; icon: string }[];
};
type PollutionResp = {
list: { main: { aqi: number }; components: { pm2_5: number; pm10: number }
}[];
};
app.get("/api/weather", async (req: Request, res: Response) => {
  const city = (req.query.city as string) || "London";
  const appKey = process.env.OPENWEATHER_KEY;
  if (!appKey) return res.status(500).json({ message: "Missing OPENWEATHER_KEY" });
  try {
    
    const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(
      city
    )}&appid=${appKey}&units=metric`;
    const wRes = await (globalThis as any).fetch(weatherUrl);
    if (!wRes.ok) return res.status(wRes.status).json({ message: "Error fetching weather" });
    const wJson: WeatherResp & { name?: string } = await wRes.json();

    const { coord, main, weather } = wJson;
    const temp = main.temp;
    const desc = weather[0]?.description || "";
    const icon = weather[0]?.icon || "";
    const iconUrl = `https://openweathermap.org/img/wn/${icon}@2x.png`;


    const pollUrl = `https://api.openweathermap.org/data/2.5/air_pollution?lat=${coord.lat}&lon=${coord.lon}&appid=${appKey}`;
    const pRes = await (globalThis as any).fetch(pollUrl);
    if (!pRes.ok) return res.status(pRes.status).json({ message: "Error fetching pollution" });
    const pJson: PollutionResp = await pRes.json();

    const list = pJson.list && pJson.list[0];
    const aqi = list?.main?.aqi ?? null;
    const pm25 = list?.components?.pm2_5 ?? null;
    const pm10 = list?.components?.pm10 ?? null;

    res.json({ city: (wJson as any).name || city, temp, desc, iconUrl, aqi, pm25, pm10 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error fetching weather data" });
  }
});
app.listen(port, () => console.log(`http://localhost:${port}`));
