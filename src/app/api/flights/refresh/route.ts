import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';
import { db } from '@/lib/db';

export async function POST(request: NextRequest) {
  try {
    const { flightNumber, date } = await request.json();

    if (!flightNumber) {
      return NextResponse.json({ success: false, error: '缺少航班号' }, { status: 400 });
    }

    const normalizedFlight = flightNumber.toUpperCase().replace(/\s/g, '');

    // Get the latest flight info via web search
    let statusUpdate = 'unknown';
    let extraInfo: any = {};

    try {
      const zai = await ZAI.create();
      const searchQuery = `${normalizedFlight} 航班实时状态 ${date || '今天'}`;
      const results = await zai.functions.invoke('web_search', {
        query: searchQuery,
        num: 3,
      });

      if (results && Array.isArray(results) && results.length > 0) {
        const contextStr = results.slice(0, 3).map((r: any, i: number) => `${i + 1}. ${r.name}\n${r.snippet}`).join('\n\n');

        const completion = await zai.chat.completions.create({
          messages: [
            {
              role: 'assistant',
              content: '你是一个航班状态解析器。从文本中提取航班当前状态，返回严格JSON，不要markdown包裹。'
            },
            {
              role: 'user',
              content: `航班号: ${normalizedFlight}\n\n信息:\n${contextStr}\n\n返回格式: {"status": "状态", "estimatedArrival": "预计到达时间(可选)", "delayMinutes": 延误分钟数(可选)}\n状态可选值: scheduled/boarding/departed/in_flight/arrived/landed/delayed/cancelled/diverted`
            }
          ],
          thinking: { type: 'disabled' },
        });

        const responseText = (completion.choices[0]?.message?.content || '').replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        extraInfo = JSON.parse(responseText);
        if (extraInfo.status) {
          statusUpdate = extraInfo.status;
        }
      }
    } catch (e) {
      console.error('Refresh search failed:', e);
    }

    // Update tracked flight in DB
    const trackedFlight = await db.trackedFlight.findFirst({
      where: { flightNumber: normalizedFlight },
    });

    if (trackedFlight) {
      await db.trackedFlight.update({
        where: { id: trackedFlight.id },
        data: {
          status: statusUpdate,
          updatedAt: new Date(),
        },
      });
    }

    return NextResponse.json({
      success: true,
      flightNumber: normalizedFlight,
      status: statusUpdate,
      ...extraInfo,
    });
  } catch (error) {
    console.error('Refresh error:', error);
    return NextResponse.json({ success: false, error: '刷新航班状态失败' }, { status: 500 });
  }
}
