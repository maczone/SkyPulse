import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

// In-memory cache for weather data
const weatherCache = new Map<string, { data: WeatherData; timestamp: number }>();
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

interface WeatherData {
  temp: number;
  condition: string;
  wind?: string;
  icon: string;
}

// City-based simulated weather profiles
const cityWeatherProfiles: Record<string, { baseTempRange: [number, number]; conditions: WeatherData[] }> = {
  '北京': { baseTempRange: [5, 32], conditions: [] },
  '上海': { baseTempRange: [8, 35], conditions: [] },
  '广州': { baseTempRange: [15, 35], conditions: [] },
  '深圳': { baseTempRange: [18, 34], conditions: [] },
  '成都': { baseTempRange: [8, 30], conditions: [] },
  '杭州': { baseTempRange: [6, 34], conditions: [] },
  '南京': { baseTempRange: [5, 33], conditions: [] },
  '武汉': { baseTempRange: [7, 35], conditions: [] },
  '重庆': { baseTempRange: [10, 38], conditions: [] },
  '西安': { baseTempRange: [3, 35], conditions: [] },
  '长沙': { baseTempRange: [8, 35], conditions: [] },
  '郑州': { baseTempRange: [5, 34], conditions: [] },
  '厦门': { baseTempRange: [14, 32], conditions: [] },
  '青岛': { baseTempRange: [2, 28], conditions: [] },
  '大连': { baseTempRange: [0, 26], conditions: [] },
  '沈阳': { baseTempRange: [-5, 30], conditions: [] },
  '哈尔滨': { baseTempRange: [-15, 28], conditions: [] },
  '昆明': { baseTempRange: [8, 25], conditions: [] },
  '香港': { baseTempRange: [18, 33], conditions: [] },
  '台北': { baseTempRange: [16, 33], conditions: [] },
  '东京': { baseTempRange: [5, 32], conditions: [] },
  '首尔': { baseTempRange: [-5, 32], conditions: [] },
  '新加坡': { baseTempRange: [26, 32], conditions: [] },
  '曼谷': { baseTempRange: [26, 35], conditions: [] },
  '伦敦': { baseTempRange: [2, 22], conditions: [] },
  '巴黎': { baseTempRange: [3, 25], conditions: [] },
  '法兰克福': { baseTempRange: [1, 24], conditions: [] },
  '纽约': { baseTempRange: [-2, 30], conditions: [] },
  '洛杉矶': { baseTempRange: [12, 32], conditions: [] },
  '旧金山': { baseTempRange: [10, 22], conditions: [] },
  '芝加哥': { baseTempRange: [-5, 30], conditions: [] },
  '迪拜': { baseTempRange: [20, 45], conditions: [] },
};

// Weather conditions with icons
const weatherConditions = [
  { condition: '晴天', icon: '☀️' },
  { condition: '多云', icon: '⛅' },
  { condition: '阴天', icon: '☁️' },
  { condition: '小雨', icon: '🌧️' },
  { condition: '大雪', icon: '❄️' },
  { condition: '晴间多云', icon: '🌤️' },
];

const windDirections = ['北风', '东北风', '东风', '东南风', '南风', '西南风', '西风', '西北风'];
const windSpeeds = ['3级', '4级', '5级', '微风', '2-3级', '4-5级'];

function generateSimulatedWeather(city: string): WeatherData {
  const profile = cityWeatherProfiles[city];
  const month = new Date().getMonth();

  // Determine temperature based on season
  let baseTemp: number;
  if (profile) {
    // Adjust range based on season (Northern Hemisphere)
    const seasonalOffset = Math.sin((month - 1) * Math.PI / 6) * 12;
    const midRange = (profile.baseTempRange[0] + profile.baseTempRange[1]) / 2 + seasonalOffset;
    const amplitude = (profile.baseTempRange[1] - profile.baseTempRange[0]) / 4;
    baseTemp = Math.round(midRange + (Math.random() - 0.5) * amplitude * 2);
  } else {
    // Default: moderate temperature
    const seasonalOffset = Math.sin((month - 1) * Math.PI / 6) * 10;
    baseTemp = Math.round(20 + seasonalOffset + (Math.random() - 0.5) * 10);
  }

  // Pick a random weather condition
  const conditionIdx = Math.floor(Math.random() * weatherConditions.length);
  const selectedCondition = weatherConditions[conditionIdx];

  // Pick wind info
  const hasWind = Math.random() > 0.3;
  const wind = hasWind
    ? `${windDirections[Math.floor(Math.random() * windDirections.length)]} ${windSpeeds[Math.floor(Math.random() * windSpeeds.length)]}`
    : undefined;

  return {
    temp: baseTemp,
    condition: selectedCondition.condition,
    wind,
    icon: selectedCondition.icon,
  };
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');

    if (!code || typeof code !== 'string') {
      return NextResponse.json(
        { success: false, error: '请提供机场代码' },
        { status: 400 }
      );
    }

    const normalizedCode = code.toUpperCase().trim();

    // Check cache
    const cached = weatherCache.get(normalizedCode);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return NextResponse.json({
        success: true,
        weather: cached.data,
        cached: true,
      });
    }

    let weatherData: WeatherData | null = null;
    let usedRealData = false;

    // Try to get real weather via web search
    try {
      const zai = await ZAI.create();
      const searchQuery = `${normalizedCode} 机场 天气 实时温度`;
      const searchResults = await zai.functions.invoke('web_search', {
        query: searchQuery,
        num: 3,
      });

      if (searchResults && Array.isArray(searchResults) && searchResults.length > 0) {
        const contextStr = searchResults
          .slice(0, 3)
          .map((r: any, i: number) => `${i + 1}. ${r.name}\n${r.snippet}`)
          .join('\n\n');

        const completion = await zai.chat.completions.create({
          messages: [
            {
              role: 'assistant',
              content: '你是天气数据解析专家。根据搜索结果提取机场天气信息，返回严格的JSON格式。如果搜索结果中没有有效的天气信息，返回 { "found": false }。不要编造数据。'
            },
            {
              role: 'user',
              content: `机场代码: ${normalizedCode}\n\n搜索结果:\n${contextStr}\n\n请返回以下JSON格式（不要用markdown代码块包裹）:\n{"found": true, "temp": 数字(摄氏度), "condition": "天气描述(中文)", "wind": "风向风速", "icon": "天气图标(从以下选择: ☀️ ⛅ 🌧️ ❄️ 🌤️)"}`
            }
          ],
          thinking: { type: 'disabled' },
        });

        const responseText = completion.choices[0]?.message?.content || '';
        const cleanedText = responseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const parsed = JSON.parse(cleanedText);

        if (parsed.found && typeof parsed.temp === 'number') {
          const validIcons = ['☀️', '⛅', '🌧️', '❄️', '🌤️', '☁️'];
          const icon = validIcons.includes(parsed.icon) ? parsed.icon : '☀️';

          weatherData = {
            temp: parsed.temp,
            condition: parsed.condition || '未知',
            wind: parsed.wind,
            icon,
          };
          usedRealData = true;
        }
      }
    } catch (searchError) {
      console.error('Weather web search failed, using simulated data:', searchError);
    }

    // Fallback to simulated data
    if (!weatherData) {
      weatherData = generateSimulatedWeather(normalizedCode);
    }

    // Cache result
    weatherCache.set(normalizedCode, { data: weatherData, timestamp: Date.now() });

    return NextResponse.json({
      success: true,
      weather: weatherData,
      source: usedRealData ? 'realtime' : 'estimated',
    });
  } catch (error) {
    console.error('Weather API error:', error);
    return NextResponse.json(
      { success: false, error: '获取天气信息时发生错误' },
      { status: 500 }
    );
  }
}
